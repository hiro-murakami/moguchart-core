import { svg, type SVGTemplateResult } from 'lit'
import type {
  DependencyLineStyle,
  GanttChartOption,
  GanttRow,
} from '../core/types.js'
import { buildOrthogonalPath } from './gantt-chart-dependency-path.js'
import { computeCriticalPath } from '../core/critical-path.js'
import { dependencyTypeToEndpoints, normalizeDependencyLink } from '../core/auto-schedule.js'
import { DEFAULT_BAR_MARGIN } from '../core/constants.js'
import type { ConnectorDragState } from './controllers/dependency-controller.js'

export interface DependencySvgOptions {
  taskCoords: Map<string, any>
  displayRows: GanttRow[]
  option: GanttChartOption
  effectiveBarHeight: number
  selectedDependency: { sourceTaskId: string; targetTaskId: string } | null
  connectorDrag: ConnectorDragState | null
  scrollContainer: HTMLElement | null
  calendarHeight: number
  totalHeight: number
  labelWidth: number
  colors: {
    dependencyLine: string
    [key: string]: any
  }
  criticalPathTaskIds?: ReadonlySet<string>
  visibleStartX?: number
  visibleEndX?: number
  visibleStartY?: number
  visibleEndY?: number
  isExporting?: boolean
  getDateX(date: Date): number
  onDependencyLineClick(event: MouseEvent, targetTaskId: string, sourceTaskId: string): void
  onDependencyDelete(sourceTaskId: string, targetTaskId: string, originalEvent?: Event): void
  onDependencyEdit?(
    sourceTaskId: string,
    targetTaskId: string,
    anchor: { contentX: number; contentY: number; clientX?: number; clientY?: number },
    originalEvent?: MouseEvent,
  ): void
}

interface ComputedDependencyGeometry {
  depId: string
  taskId: string
  depType: string
  pathD: string
  hitPathD: string
  arrowPathD: string
  btnX: number
  btnY: number
  minX: number
  maxX: number
  minY: number
  maxY: number
}

interface DependencyGeometryCacheEntry {
  lineStyle: DependencyLineStyle
  showArrows: boolean
  arrowSize: number
  cornerRadius: number
  barHeight: number
  barMargin: number
  items: ComputedDependencyGeometry[]
}

const dependencyGeometryCache = new WeakMap<Map<string, any>, DependencyGeometryCacheEntry>()

function getOrComputeDependencyGeometries(
  taskCoords: Map<string, any>,
  lineStyle: DependencyLineStyle,
  showArrows: boolean,
  arrowSize: number,
  cornerRadius: number,
  barHeight: number,
  barMargin: number,
): ComputedDependencyGeometry[] {
  const cached = dependencyGeometryCache.get(taskCoords)
  if (
    cached &&
    cached.lineStyle === lineStyle &&
    cached.showArrows === showArrows &&
    cached.arrowSize === arrowSize &&
    cached.cornerRadius === cornerRadius &&
    cached.barHeight === barHeight &&
    cached.barMargin === barMargin
  ) {
    return cached.items
  }

  const items: ComputedDependencyGeometry[] = []
  const gap = Math.max(12, cornerRadius + 4)

  for (const [taskId, task] of taskCoords) {
    if (!task.dependencies) continue
    for (const rawDep of task.dependencies) {
      const depLink = normalizeDependencyLink(rawDep)
      const depId = depLink.taskId
      const depType = depLink.type
      const { sourceEndpoint, targetEndpoint } = dependencyTypeToEndpoints(depType)

      const depTask = taskCoords.get(depId)
      if (!depTask) continue

      const startX = sourceEndpoint === 'start' ? depTask.x : depTask.x + depTask.width
      const startY = depTask.y + depTask.height / 2
      const endX = targetEndpoint === 'end' ? task.x + task.width : task.x
      const endY = task.y + task.height / 2

      // 前進方向か（ターゲットタスクが開始タスクより右側にあるか）
      const isForward = startX < endX
      // 矢印表示時は線の終端を矢印分だけ手前にする（targetEndpoint === 'start' は左から右へ、'end' は右から左へ入る）
      let adjustedEndX: number
      if (targetEndpoint === 'end') {
        const rawAdjustedEndX = showArrows ? endX + arrowSize : endX
        adjustedEndX =
          sourceEndpoint === 'start' && startX > endX
            ? Math.min(startX, rawAdjustedEndX)
            : rawAdjustedEndX
      } else {
        const rawAdjustedEndX = showArrows ? endX - arrowSize : endX
        adjustedEndX =
          sourceEndpoint === 'end' && isForward
            ? Math.max(startX, rawAdjustedEndX)
            : rawAdjustedEndX
      }

      let pathD: string
      let hitPathD: string

      const isSameRow = Math.abs(startY - endY) < 1

      if (depType === 'FS' && isSameRow && isForward) {
        // 同じ行で前進方向（距離が近い場合も含む）、ループさせずに直線を引く
        pathD = adjustedEndX > startX ? `M ${startX} ${startY} L ${adjustedEndX} ${endY}` : ''
        hitPathD = endX > startX ? `M ${startX} ${startY} L ${endX} ${endY}` : ''
      } else if (lineStyle === 'orthogonal') {
        // 直角折れ線（角丸付き）
        const paths = buildOrthogonalPath(
          startX,
          startY,
          endX,
          endY,
          adjustedEndX,
          barHeight,
          barMargin,
          cornerRadius,
          sourceEndpoint,
          targetEndpoint,
        )
        pathD = paths.pathD
        hitPathD = paths.hitPathD
      } else {
        // ベジェ曲線
        if (depType === 'SS') {
          const offset = Math.max(20, Math.abs(startX - adjustedEndX) * 0.25 + 16)
          const ctrlX = Math.min(startX, adjustedEndX) - offset
          pathD = `M ${startX} ${startY} C ${ctrlX} ${startY}, ${ctrlX} ${endY}, ${adjustedEndX} ${endY}`
          hitPathD = `M ${startX} ${startY} C ${ctrlX} ${startY}, ${ctrlX} ${endY}, ${endX} ${endY}`
        } else if (depType === 'FF') {
          const offset = Math.max(20, Math.abs(startX - adjustedEndX) * 0.25 + 16)
          const ctrlX = Math.max(startX, adjustedEndX) + offset
          pathD = `M ${startX} ${startY} C ${ctrlX} ${startY}, ${ctrlX} ${endY}, ${adjustedEndX} ${endY}`
          hitPathD = `M ${startX} ${startY} C ${ctrlX} ${startY}, ${ctrlX} ${endY}, ${endX} ${endY}`
        } else if (depType === 'SF') {
          const offset = Math.max(16, Math.abs(startX - endX) * 0.2)
          pathD = `M ${startX} ${startY} C ${startX - offset} ${startY}, ${adjustedEndX + offset} ${endY}, ${adjustedEndX} ${endY}`
          hitPathD = `M ${startX} ${startY} C ${startX - offset} ${startY}, ${endX + offset} ${endY}, ${endX} ${endY}`
        } else if (isForward) {
          // 前進方向: シンプルなベジェ曲線
          const midX = (startX + adjustedEndX) / 2
          pathD = `M ${startX} ${startY} C ${midX} ${startY} ${midX} ${endY} ${adjustedEndX} ${endY}`
          hitPathD = `M ${startX} ${startY} C ${(startX + endX) / 2} ${startY} ${(startX + endX) / 2} ${endY} ${endX} ${endY}`
        } else {
          // 後退方向: S字カーブ
          const offset = Math.max(12, (startX - endX) * 0.15)
          const midY = (startY + endY) / 2
          const effectiveMidY =
            Math.abs(startY - endY) < barHeight ? midY + barHeight + barMargin : midY

          pathD = `M ${startX} ${startY} C ${startX + offset} ${startY}, ${startX + offset} ${effectiveMidY}, ${(startX + adjustedEndX) / 2} ${effectiveMidY} S ${adjustedEndX - offset} ${endY}, ${adjustedEndX} ${endY}`
          hitPathD = `M ${startX} ${startY} C ${startX + offset} ${startY}, ${startX + offset} ${effectiveMidY}, ${(startX + endX) / 2} ${effectiveMidY} S ${endX - offset} ${endY}, ${endX} ${endY}`
        }
      }

      // 矢印用の直線パス（マーカーが正しい方向を向くように）
      const arrowPathD = showArrows ? `M ${adjustedEndX} ${endY} L ${endX} ${endY}` : ''

      // 削除ボタンの表示位置（パスの中央付近）
      let btnX = (startX + adjustedEndX) / 2
      let btnY = (startY + endY) / 2
      if (depType === 'SS') {
        btnX = Math.min(startX, adjustedEndX) - gap
      } else if (depType === 'FF') {
        btnX = Math.max(startX, adjustedEndX) + gap
      } else if (depType === 'FS' && isSameRow && isForward) {
        btnY = startY
      } else if (depType === 'FS' && !isForward) {
        const midY = (startY + endY) / 2
        btnY = Math.abs(startY - endY) < barHeight ? midY + barHeight + barMargin : midY
      }

      const minX = Math.min(startX, endX, adjustedEndX, btnX)
      const maxX = Math.max(startX, endX, adjustedEndX, btnX)
      const minY = Math.min(startY, endY, btnY)
      const maxY = Math.max(startY, endY, btnY)

      items.push({
        depId,
        taskId,
        depType,
        pathD,
        hitPathD,
        arrowPathD,
        btnX,
        btnY,
        minX,
        maxX,
        minY,
        maxY,
      })
    }
  }

  dependencyGeometryCache.set(taskCoords, {
    lineStyle,
    showArrows,
    arrowSize,
    cornerRadius,
    barHeight,
    barMargin,
    items,
  })
  return items
}

/**
 * ガントチャートのタスク間依存関係線（矢印、削除ボタン、プレビュー線含む）のSVGを描画する
 */
export function renderDependencySvg(params: DependencySvgOptions): SVGTemplateResult {
  const {
    taskCoords,
    displayRows,
    option,
    effectiveBarHeight,
    selectedDependency,
    connectorDrag,
    scrollContainer,
    calendarHeight,
    totalHeight,
    labelWidth,
    colors,
    criticalPathTaskIds: providedCriticalPathTaskIds,
    visibleStartX,
    visibleEndX,
    visibleStartY,
    visibleEndY,
    isExporting,
    getDateX,
    onDependencyLineClick,
    onDependencyDelete,
    onDependencyEdit,
  } = params

  const isReadOnly = option.readOnly === true
  const canEditPopover = !isReadOnly && option.dependency?.enableEditPopover !== false
  const showEditBtnOption = option.dependency?.showEditButton ?? (option.dependency?.enableEditPopover !== false)
  const canTriggerEdit = !isReadOnly && (canEditPopover || showEditBtnOption) && Boolean(onDependencyEdit)
  const editTrigger = option.dependency?.editPopoverTrigger ?? 'dblclick'
  const editBtnTitle = option.locale?.dependencyPopover?.editButtonTitle ?? '依存関係を編集'
  const deleteBtnTitle = option.locale?.dependencyPopover?.deleteButtonTitle ?? '依存関係を削除'
  const showArrows = option.dependency?.showArrows !== false
  const arrowSize = option.dependency?.arrowSize ?? 8
  const lineStyle: DependencyLineStyle = option.dependency?.lineStyle ?? 'orthogonal'
  const cornerRadius = option.dependency?.cornerRadius ?? 8
  const showCriticalPath = option.dependency?.showCriticalPath === true
  const criticalPathTaskIds: ReadonlySet<string> = showCriticalPath
    ? (providedCriticalPathTaskIds ?? computeCriticalPath(displayRows))
    : new Set<string>()

  const barHeight = effectiveBarHeight
  const barMargin = option.bar?.margin ?? DEFAULT_BAR_MARGIN
  const geometries = getOrComputeDependencyGeometries(
    taskCoords,
    lineStyle,
    showArrows,
    arrowSize,
    cornerRadius,
    barHeight,
    barMargin,
  )

  const canDelete = !isReadOnly && option.dependency?.deletable !== false
  const showDeleteBtn = canDelete && option.dependency?.showDeleteButton !== false
  const showEditBtn = !isReadOnly && showEditBtnOption && Boolean(onDependencyEdit)

  // ビューポート範囲による仮想化カリング（エクスポート時や範囲未指定時は全件描画）
  const cullY = !isExporting && visibleStartY !== undefined && visibleEndY !== undefined
  const cullMinY = cullY ? visibleStartY - 200 : -Infinity
  const cullMaxY = cullY ? visibleEndY + 200 : Infinity
  const cullX =
    !isExporting &&
    visibleStartX !== undefined &&
    visibleEndX !== undefined &&
    Number.isFinite(visibleEndX)
  const cullMinX = cullX ? labelWidth + visibleStartX - 300 : -Infinity
  const cullMaxX = cullX ? labelWidth + visibleEndX + 300 : Infinity

  const lines: SVGTemplateResult[] = []

  for (let i = 0; i < geometries.length; i++) {
    const g = geometries[i]
    const isSelected =
      selectedDependency?.sourceTaskId === g.depId &&
      selectedDependency?.targetTaskId === g.taskId

    if (!isSelected) {
      if (cullY && (g.maxY < cullMinY || g.minY > cullMaxY)) continue
      if (cullX && (g.maxX < cullMinX || g.minX > cullMaxX)) continue
    }

    const editBtnX = showEditBtn && showDeleteBtn ? g.btnX - 11 : g.btnX
    const deleteBtnX = showEditBtn && showDeleteBtn ? g.btnX + 11 : g.btnX
    const isCritical =
      showCriticalPath && criticalPathTaskIds.has(g.taskId) && criticalPathTaskIds.has(g.depId)

    lines.push(
      svg`<g
        class="dependency-group ${isSelected ? 'selected' : ''}"
        data-dependency-type="${g.depType}"
        data-source-task-id="${g.depId}"
        data-target-task-id="${g.taskId}"
        data-btn-x="${g.btnX}"
        data-btn-y="${g.btnY}"
      >
        ${!isReadOnly ? svg`<path class="dependency-hit-area" d="${g.hitPathD}" />` : ''}
        <path class="dependency-line ${isCritical ? 'critical-path' : ''}" d="${g.pathD}" />
        ${showArrows
          ? svg`<path class="dependency-line dependency-arrow-line ${isCritical ? 'critical-path' : ''}" d="${g.arrowPathD}" marker-end="url(#dependency-arrowhead)" />`
          : ''}
        ${showEditBtn
          ? svg`<g class="dependency-edit-btn" transform="translate(${editBtnX}, ${g.btnY})">
              <title>${editBtnTitle}</title>
              <circle class="dependency-edit-btn-hit-area" r="10" cx="0" cy="0" />
              <circle class="dependency-edit-btn-circle" r="8" cx="0" cy="0" />
              <path class="dependency-edit-btn-icon" d="M -3 3 L -2.3 0.7 L 1.7 -3.3 L 3.3 -1.7 L -0.7 2.3 Z" />
            </g>`
          : ''}
        ${showDeleteBtn
          ? svg`<g class="dependency-delete-btn" transform="translate(${deleteBtnX}, ${g.btnY})">
              <title>${deleteBtnTitle}</title>
              <circle class="dependency-delete-btn-hit-area" r="10" cx="0" cy="0" />
              <circle class="dependency-delete-btn-circle" r="8" cx="0" cy="0" />
              <line class="dependency-delete-btn-icon" x1="-3" y1="-3" x2="3" y2="3" />
              <line class="dependency-delete-btn-icon" x1="3" y1="-3" x2="-3" y2="3" />
            </g>`
          : ''}
      </g>`,
    )
  }

  // イベント委譲（全依存線グループをSVGルート1箇所で処理）
  const resolveGroupMeta = (e: Event) => {
    const target = e.target as Element | null
    if (!target || typeof target.closest !== 'function') return null
    const group = target.closest('.dependency-group') as SVGElement | null
    if (!group) return null
    const depId = group.getAttribute('data-source-task-id')
    const taskId = group.getAttribute('data-target-task-id')
    if (!depId || !taskId) return null
    const btnX = Number(group.getAttribute('data-btn-x') ?? 0)
    const btnY = Number(group.getAttribute('data-btn-y') ?? 0)
    return { target, depId, taskId, btnX, btnY }
  }

  const handleSvgPointerDown = (e: PointerEvent) => {
    const target = e.target as Element | null
    if (!target || typeof target.closest !== 'function') return
    if (target.closest('.dependency-edit-btn') || target.closest('.dependency-delete-btn')) {
      e.stopPropagation()
    }
  }

  const handleSvgClick = (e: MouseEvent) => {
    const meta = resolveGroupMeta(e)
    if (!meta) return
    const { target, depId, taskId, btnX, btnY } = meta
    if (target.closest('.dependency-delete-btn')) {
      e.stopPropagation()
      e.preventDefault()
      onDependencyDelete(depId, taskId, e)
      return
    }
    if (target.closest('.dependency-edit-btn')) {
      e.stopPropagation()
      e.preventDefault()
      onDependencyLineClick(e, taskId, depId)
      onDependencyEdit?.(
        depId,
        taskId,
        { contentX: btnX, contentY: btnY, clientX: e.clientX, clientY: e.clientY },
        e,
      )
      return
    }
    if (target.closest('.dependency-hit-area')) {
      e.stopPropagation()
      onDependencyLineClick(e, taskId, depId)
      if (canTriggerEdit && editTrigger === 'click') {
        onDependencyEdit?.(
          depId,
          taskId,
          { contentX: btnX, contentY: btnY, clientX: e.clientX, clientY: e.clientY },
          e,
        )
      }
    }
  }

  const handleSvgDblClick = (e: MouseEvent) => {
    const meta = resolveGroupMeta(e)
    if (!meta) return
    const { target, depId, taskId, btnX, btnY } = meta
    if (target.closest('.dependency-edit-btn')) {
      e.stopPropagation()
      e.preventDefault()
      return
    }
    if (target.closest('.dependency-hit-area')) {
      e.stopPropagation()
      onDependencyLineClick(e, taskId, depId)
      if (canTriggerEdit) {
        onDependencyEdit?.(
          depId,
          taskId,
          { contentX: btnX, contentY: btnY, clientX: e.clientX, clientY: e.clientY },
          e,
        )
      }
    }
  }

  const handleSvgContextMenu = (e: MouseEvent) => {
    const meta = resolveGroupMeta(e)
    if (!meta) return
    const { target, depId, taskId } = meta
    if (
      target.closest('.dependency-hit-area') ||
      target.closest('.dependency-edit-btn') ||
      target.closest('.dependency-delete-btn')
    ) {
      e.preventDefault()
      e.stopPropagation()
      onDependencyLineClick(e, taskId, depId)
    }
  }

  // コネクタードラッグ中のプレビュー線
  let connectorPreviewLine: SVGTemplateResult | null = null
  if (connectorDrag && scrollContainer) {
    const rect = scrollContainer.getBoundingClientRect()
    const srcStartX = connectorDrag.startX
    const srcStartY = connectorDrag.startY

    let endContentX: number
    let endContentY: number

    if (connectorDrag.targetTaskId && connectorDrag.targetEndpoint) {
      // ターゲットにスナップ
      const targetCoord = taskCoords.get(connectorDrag.targetTaskId)
      if (targetCoord) {
        endContentX =
          connectorDrag.targetEndpoint === 'start'
            ? targetCoord.x
            : targetCoord.x + targetCoord.width
        endContentY = targetCoord.y + targetCoord.height / 2
      } else {
        endContentX = connectorDrag.currentClientX - rect.left + scrollContainer.scrollLeft
        endContentY =
          connectorDrag.currentClientY - rect.top + scrollContainer.scrollTop - calendarHeight
      }
    } else {
      // フリー
      endContentX = connectorDrag.currentClientX - rect.left + scrollContainer.scrollLeft
      endContentY =
        connectorDrag.currentClientY - rect.top + scrollContainer.scrollTop - calendarHeight
    }

    const midPX = (srcStartX + endContentX) / 2
    connectorPreviewLine = svg`<path class="connector-preview-line" d="M ${srcStartX} ${srcStartY} C ${midPX} ${srcStartY} ${midPX} ${endContentY} ${endContentX} ${endContentY}" />`
  }

  return svg`
    <svg
      class="dependency-lines"
      part="dependency-svg"
      style="top: 0;"
      width="${getDateX(option.calendar.end) + labelWidth}"
      height="${totalHeight + calendarHeight}"
      @pointerdown="${handleSvgPointerDown}"
      @click="${handleSvgClick}"
      @dblclick="${handleSvgDblClick}"
      @contextmenu="${handleSvgContextMenu}"
    >
      ${showArrows
        ? svg`<defs>
            <marker
              id="dependency-arrowhead"
              markerWidth="${arrowSize}"
              markerHeight="${arrowSize}"
              refX="${arrowSize}"
              refY="${arrowSize / 2}"
              orient="auto"
              markerUnits="userSpaceOnUse"
            >
              <polygon
                points="0 0, ${arrowSize} ${arrowSize / 2}, 0 ${arrowSize}"
                fill="${colors.dependencyLine}"
                class="dependency-arrowhead-fill"
              />
            </marker>
          </defs>`
        : ''}
      <g transform="translate(0, ${calendarHeight})">
        ${lines}
        ${connectorPreviewLine}
      </g>
    </svg>
  `
}
