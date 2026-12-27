import { DEFAULT_BAR_HEIGHT, DEFAULT_BAR_MARGIN, DEFAULT_ROW_HEADER_WIDTH } from '../core/constants.js'
import type {
  GanttChartOption,
  GanttMarker,
  GanttRow,
  GanttTask,
  GanttTaskMoveMode,
  MarkerContextMenuEventDetail,
  MarkerDblClickEventDetail,
  MarkerFontSize,
  MarkerType,
  RowHeaderContextMenuEventDetail,
  RowToggleCollapseEventDetail,
  GanttColumn,
  GridCellNavigationDirection,
  TaskFloatInfo,
} from '../core/types.js'
import {
  calculateTaskLanes,
  getThemeColors,
  dateToX,
  sanitizeCssValue,
  sanitizeInlineStyle,
} from '../core/utils.js'
import { jaLocale } from '../core/i18n.js'
import {
  calculateRowSummaryDates,
  normalizeGridColumns,
  getGridCellValue,
  formatGridCellValue,
  isGridCellEditable,
  isGridColumnPinned,
  partitionGridColumns,
  resolveColumnEditorType,
  formatGridCellEditValue,
  type ResolvedGridCellRange,
} from '../core/grid.js'
import { LitElement, css, html, nothing, render, type PropertyValues } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'
import { repeat } from 'lit/directives/repeat.js'
import './gantt-bar.js'
import './gantt-row-background.js'
import type { CachedGridColumnLayout } from './controllers/grid-controller.js'

export interface PrecomputedRowLanes {
  tasksRef: GanttTask[]
  tasksWithLanes: (GanttTask & { lane: number })[]
  laneCount: number
}

interface MonthGridLine {
  left: number
  isYearBoundary: boolean
}

interface SharedMonthGridCacheEntry {
  startTime: number
  endTime: number
  pxPerDay: number
  pxPerMonth: number | undefined
  lines: MonthGridLine[]
}

const MAX_SHARED_MONTH_GRID_CACHE = 8
const sharedMonthGridCache: SharedMonthGridCacheEntry[] = []

function getOrBuildSharedMonthGridLines(
  calStart: Date,
  calEnd: Date,
  pxPerDay: number,
  pxPerMonth: number | undefined,
): MonthGridLine[] {
  const startTime = calStart.getTime()
  const endTime = calEnd.getTime()

  for (let i = 0; i < sharedMonthGridCache.length; i++) {
    const entry = sharedMonthGridCache[i]
    if (
      entry.startTime === startTime &&
      entry.endTime === endTime &&
      entry.pxPerDay === pxPerDay &&
      entry.pxPerMonth === pxPerMonth
    ) {
      if (i > 0) {
        sharedMonthGridCache.splice(i, 1)
        sharedMonthGridCache.unshift(entry)
      }
      return entry.lines
    }
  }

  const startX = dateToX(calStart, calStart, pxPerDay, pxPerMonth)
  const calEndNextMonth = new Date(calEnd.getFullYear(), calEnd.getMonth() + 1, 1)
  const endX =
    pxPerMonth !== undefined
      ? dateToX(calEndNextMonth, calStart, pxPerDay, pxPerMonth)
      : dateToX(calEnd, calStart, pxPerDay, pxPerMonth)
  const monthBoundaries: MonthGridLine[] = []

  const currentMonthStart = new Date(calStart)
  currentMonthStart.setDate(1)
  currentMonthStart.setHours(0, 0, 0, 0)

  const maxMonthIterations = 12000
  let monthIterations = 0
  if (!Number.isNaN(currentMonthStart.getTime()) && !Number.isNaN(calEndNextMonth.getTime())) {
    while (currentMonthStart <= calEndNextMonth && monthIterations < maxMonthIterations) {
      monthIterations++
      const x = dateToX(currentMonthStart, calStart, pxPerDay, pxPerMonth)
      if (x > startX && x <= endX) {
        monthBoundaries.push({ left: x, isYearBoundary: currentMonthStart.getMonth() === 0 })
      }
      currentMonthStart.setMonth(currentMonthStart.getMonth() + 1)
    }
  }

  const newEntry: SharedMonthGridCacheEntry = {
    startTime,
    endTime,
    pxPerDay,
    pxPerMonth,
    lines: monthBoundaries,
  }
  sharedMonthGridCache.unshift(newEntry)
  if (sharedMonthGridCache.length > MAX_SHARED_MONTH_GRID_CACHE) {
    sharedMonthGridCache.pop()
  }
  return monthBoundaries
}

function sliceMonthGridLines(lines: MonthGridLine[], minX: number, maxX: number): MonthGridLine[] {
  const n = lines.length
  if (n === 0) return lines
  let lo = 0
  let hi = n
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (lines[mid].left < minX) {
      lo = mid + 1
    } else {
      hi = mid
    }
  }
  const firstIdx = lo
  if (firstIdx >= n || lines[firstIdx].left > maxX) return []
  lo = firstIdx
  hi = n - 1
  let lastIdx = firstIdx
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1
    if (lines[mid].left <= maxX) {
      lastIdx = mid
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }
  return lines.slice(firstIdx, lastIdx + 1)
}

interface RowThemeStyleCacheEntry {
  theme: 'light' | 'dark'
  customTheme: unknown
  isHidden: boolean
  cssText: string
}

const rowThemeStyleCache: RowThemeStyleCacheEntry[] = []

function getRowThemeStyleText(
  theme: 'light' | 'dark',
  customTheme: GanttChartOption['customTheme'],
  isHidden: boolean,
): string {
  for (let i = 0; i < rowThemeStyleCache.length; i++) {
    const entry = rowThemeStyleCache[i]
    if (entry.theme === theme && entry.customTheme === customTheme && entry.isHidden === isHidden) {
      return entry.cssText
    }
  }
  const colors = getThemeColors(theme, customTheme)
  const isDark = theme === 'dark'
  const editorBg = isDark ? colors.bg : '#ffffff'
  const cssText = `:host{color:${colors.text};background-color:${isHidden ? colors.rowHiddenBg : 'transparent'};--moguchart-row-border:${colors.border};--moguchart-row-selected:${colors.rowSelected};--moguchart-row-editor-bg:${editorBg};--moguchart-row-editor-text:${colors.text};--moguchart-row-editor-border:${colors.minimapViewportBorder};color-scheme: ${isDark ? 'dark' : 'light'};}`
  rowThemeStyleCache.unshift({ theme, customTheme, isHidden, cssText })
  if (rowThemeStyleCache.length > 16) {
    rowThemeStyleCache.pop()
  }
  return cssText
}

@customElement('gantt-row')
export class GanttRowElement extends LitElement {
  @property({ type: Object }) row!: GanttRow
  @property({ type: Number }) rowIndex = 1
  @property({ type: Object }) option!: GanttChartOption
  @property({ type: Number }) level = 0
  @property({ type: Boolean }) hasChildren = false
  @property({ type: String }) wbsCode = ''
  @property({ type: Boolean }) isDragTarget = false
  @property({ type: Object }) draggingTask: {
    id: string
    start: Date
    end: Date
    name?: string
    currentStart?: Date
    currentEnd?: Date
    mode?: GanttTaskMoveMode
  } | null = null
  @property({ type: Array }) draggingTaskIds: string[] = []
  @property({ type: Number }) multiDragDx = 0
  @property({ type: Number }) multiDragDy = 0
  @property({ type: Boolean }) multiDragSameRow = false
  @property({ type: Object }) externalDragTask: {
    task: GanttTask
    currentStart: Date
    currentEnd: Date
  } | null = null
  @property({ type: String, reflect: true })
  theme: 'light' | 'dark' = 'light'

  @property({ type: Boolean, reflect: true })
  isSelected = false

  @property({ type: String })
  dropPosition: 'top' | 'bottom' | null = null

  @property({ type: Array })
  selectedTaskIds: string[] = []

  @property({ type: String })
  focusedTaskId: string | null = null

  @property({ type: Boolean, reflect: true })
  isExporting = false

  @property({ type: Array })
  criticalPathTaskIds: string[] = []

  private _gridScrollLeft = 0
  @property({ type: Number })
  get gridScrollLeft(): number {
    return this._gridScrollLeft
  }
  set gridScrollLeft(val: number) {
    const oldVal = this._gridScrollLeft
    if (oldVal === val) return
    this._gridScrollLeft = val
    this.requestUpdate('gridScrollLeft', oldVal)
  }

  /**
   * 親チャートのグリッド横スクロール時に Lit 再描画を起こさず DOM の transform とシャドウだけを同期する
   */
  public syncGridScrollLeft(scrollLeft: number): void {
    this._gridScrollLeft = scrollLeft
    const root = this.shadowRoot
    if (!root) return
    const track =
      (root.querySelector('.grid-scrollable-track') as HTMLElement | null) ??
      (root.querySelector('.grid-row-container:not(.has-pinned-columns)') as HTMLElement | null)
    if (track) {
      track.style.transform = `translateX(-${scrollLeft}px)`
    }
    const pinned = root.querySelector('.grid-pinned-left') as HTMLElement | null
    if (pinned) {
      pinned.classList.toggle('has-scroll-shadow', scrollLeft > 0)
    }
  }
  @property({ type: Array }) gridColumns?: GanttColumn[]
  @property({ attribute: false }) gridColumnLayout?: CachedGridColumnLayout | null
  @property({ attribute: false }) selectedTaskIdSet?: ReadonlySet<string>
  @property({ attribute: false }) criticalPathTaskIdSet?: ReadonlySet<string>
  @property({ attribute: false }) taskFloatMap?: ReadonlyMap<string, TaskFloatInfo> | null
  @property({ attribute: false }) draggingTaskIdSet?: ReadonlySet<string>
  @property({ attribute: false }) precomputedLaneResult?: PrecomputedRowLanes | null
  @property({ type: Object }) columnDropTarget: { columnId: string; position: 'left' | 'right' } | null = null
  @property({ type: Object }) resolvedCellRange: ResolvedGridCellRange | null = null
  @property({ type: Number }) visibleStartX = 0
  @property({ type: Number }) visibleEndX = Number.POSITIVE_INFINITY

  @state() private _editingColumnId: string | null = null
  @state() private _editingValue = ''
  private _isCommittingEdit = false

  private getDateX(date: Date): number {
    return dateToX(date, this.option.calendar.start, this.option.calendar.pxPerDay, this.option.calendar.pxPerMonth)
  }

  /**
   * マーカーのSVGパスを生成する
   */
  private getMarkerPath(type: MarkerType, size: number): string {
    const half = size / 2
    switch (type) {
      case 'triangle-up':
        return `M 0 ${size} L ${half} 0 L ${size} ${size} Z`
      case 'triangle-down':
        return `M 0 0 L ${size} 0 L ${half} ${size} Z`
      case 'triangle-left':
        return `M ${size} 0 L 0 ${half} L ${size} ${size} Z`
      case 'triangle-right':
        return `M 0 0 L ${size} ${half} L 0 ${size} Z`
      case 'diamond':
        return `M ${half} 0 L ${size} ${half} L ${half} ${size} L 0 ${half} Z`
      case 'square':
        return `M 0 0 L ${size} 0 L ${size} ${size} L 0 ${size} Z`
      default:
        return `M 0 ${size} L ${half} 0 L ${size} ${size} Z`
    }
  }

  /**
   * マーカーのフォントサイズ名をpx値に変換する
   */
  private resolveMarkerFontSize(size?: MarkerFontSize): number {
    switch (size) {
      case 'xs':
        return 8
      case 'sm':
        return 10
      case 'md':
        return 12
      case 'lg':
        return 14
      case 'xl':
        return 18
      default:
        return 10
    }
  }

  /**
   * マーカーの表示幅を推定する（アイコン＋ラベル）
   */
  private estimateMarkerWidth(
    marker: { name?: string; anchor?: string; fontSize?: MarkerFontSize },
    markerSize: number,
  ): number {
    const fontSize = this.resolveMarkerFontSize(marker.fontSize)
    const charWidth = fontSize * 0.7 // フォントサイズに応じた文字幅推定
    const labelWidth = marker.name ? marker.name.length * charWidth + 4 : 0
    const isCenter = marker.anchor === 'center'
    if (isCenter) {
      // center配置: ラベルは下に出るのでアイコン幅のみ考慮
      return markerSize
    }
    return markerSize + labelWidth
  }

  /**
   * マーカーのX方向の占有範囲を計算する
   */
  private getMarkerXRange(
    marker: { date: Date; name?: string; anchor?: string },
    markerSize: number,
  ): { left: number; right: number } {
    const x = this.getDateX(marker.date)
    const totalWidth = this.estimateMarkerWidth(marker, markerSize)
    const isCenter = marker.anchor === 'center'

    let left: number
    if (marker.anchor === 'start') {
      left = x
    } else if (marker.anchor === 'end') {
      // 全体（アイコン＋ラベル）の右端が x に来るようにする
      left = x - totalWidth
    } else {
      left = x - markerSize / 2
    }

    if (isCenter) {
      return { left, right: left + markerSize }
    }
    return { left, right: left + totalWidth }
  }

  /**
   * マーカー群のレーン（段）を計算して重なりを回避する
   */
  private calculateMarkerLanes(markers: GanttMarker[], markerSize: number): { marker: GanttMarker; lane: number }[] {
    if (!markers.length) return []

    // X座標でソート
    const sorted = markers
      .map((m) => ({
        marker: m,
        range: this.getMarkerXRange(m, markerSize),
      }))
      .sort((a, b) => a.range.left - b.range.left)

    // 各レーンの右端を記録
    const laneEnds: number[] = []
    const result: { marker: GanttMarker; lane: number }[] = []

    for (const item of sorted) {
      let assignedLane = -1
      const GAP = 2 // マーカー間の最低間隔（px）
      for (let i = 0; i < laneEnds.length; i++) {
        if (item.range.left >= laneEnds[i] + GAP) {
          laneEnds[i] = item.range.right
          assignedLane = i
          break
        }
      }
      if (assignedLane === -1) {
        laneEnds.push(item.range.right)
        assignedLane = laneEnds.length - 1
      }
      result.push({ marker: item.marker, lane: assignedLane })
    }

    return result
  }

  static styles = css`
    :host {
      display: block;
      width: fit-content;
      min-width: 100%;
      box-sizing: border-box;
      background-color: transparent;
    }
    :host([isexporting]) * {
      box-shadow: none !important;
    }
    .row-container {
      display: flex;
      height: 100%;
      box-sizing: border-box;
      background: inherit;
      position: relative;
    }
    .row-container.drop-top::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 2px;
      background-color: #3b82f6;
      z-index: 110;
      pointer-events: none;
    }
    .row-container.drop-bottom::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 2px;
      background-color: #3b82f6;
      z-index: 110;
      pointer-events: none;
    }
    .row-header {
      font-size: calc(13px * var(--moguchart-font-scale, 1));
      display: flex;
      align-items: center;
      gap: 0;
      flex-shrink: 0;
      box-sizing: border-box;
      position: sticky;
      left: 0;
      z-index: 100;
      overflow: hidden;
      user-select: none;
      -webkit-user-select: none;
    }
    .tree-indent-spacer {
      display: inline-block;
      flex-shrink: 0;
    }
    .tree-toggle-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: calc(16px * var(--moguchart-font-scale, 1));
      height: calc(16px * var(--moguchart-font-scale, 1));
      margin-left: calc(6px * var(--moguchart-font-scale, 1));
      margin-right: calc(2px * var(--moguchart-font-scale, 1));
      cursor: pointer;
      user-select: none;
      font-size: calc(11px * var(--moguchart-font-scale, 1));
      line-height: 1;
      color: inherit;
      opacity: 0.7;
      transition:
        transform 0.15s ease,
        opacity 0.15s ease;
      flex-shrink: 0;
      border-radius: calc(3px * var(--moguchart-font-scale, 1));
    }
    .tree-toggle-btn:hover {
      opacity: 1;
      background-color: rgba(128, 128, 128, 0.18);
    }
    .tree-toggle-spacer {
      display: inline-block;
      width: calc(16px * var(--moguchart-font-scale, 1));
      height: calc(16px * var(--moguchart-font-scale, 1));
      margin-left: calc(6px * var(--moguchart-font-scale, 1));
      margin-right: calc(2px * var(--moguchart-font-scale, 1));
      flex-shrink: 0;
    }
    .wbs-code-badge {
      font-family: monospace;
      font-size: calc(11px * var(--moguchart-font-scale, 1));
      opacity: 0.65;
      margin-right: 6px;
      margin-left: 4px;
      flex-shrink: 0;
      user-select: none;
    }
    .row-header-content {
      flex-grow: 1;
      padding: 6px 12px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    :host([isexporting]) .row-header-content,
    :host([isexporting]) .row-header-content * {
      text-overflow: clip !important;
    }
    .bars-container {
      flex: none;
      position: relative;
      user-select: none;
      -webkit-user-select: none;
    }
    .marker-wrapper {
      transition:
        transform 0.15s ease,
        filter 0.15s ease;
      user-select: none;
      -webkit-user-select: none;
    }
    .marker-wrapper.marker-anchor-end {
      transform: translateX(-100%);
    }
    .marker-wrapper:hover {
      transform: scale(1.3);
      filter: brightness(1.15) drop-shadow(0 2px 6px rgba(0, 0, 0, 0.4)) drop-shadow(0 0 8px rgba(255, 255, 255, 0.5));
      z-index: 10 !important;
    }
    .marker-wrapper.marker-anchor-end:hover {
      transform: translateX(-100%) scale(1.3);
    }
    .marker-wrapper.marker-selected {
      filter: brightness(1.2) drop-shadow(0 0 6px rgba(59, 130, 246, 0.7)) drop-shadow(0 0 10px rgba(59, 130, 246, 0.4));
      z-index: 10 !important;
    }
    .marker-wrapper.marker-selected .marker-icon {
      animation: marker-pulse 1.2s ease-in-out infinite;
    }
    @keyframes marker-pulse {
      0%,
      100% {
        opacity: 1;
      }
      50% {
        opacity: 0.65;
      }
    }
    .grid-background {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    .grid-cell-editable {
      cursor: text;
      position: relative;
      background-color: rgba(255, 255, 255, 0.45);
    }
    :host([theme='dark']) .grid-cell-editable {
      background-color: rgba(255, 255, 255, 0.04);
    }
    .grid-cell-editable:hover {
      background-color: rgba(59, 130, 246, 0.08);
    }
    :host([theme='dark']) .grid-cell-editable:hover {
      background-color: rgba(96, 165, 250, 0.14);
    }
    .grid-cell-readonly {
      background-color: rgba(15, 23, 42, 0.07);
      cursor: default;
    }
    :host([theme='dark']) .grid-cell-readonly {
      background-color: rgba(0, 0, 0, 0.35);
    }
    .grid-cell-readonly .grid-cell-content {
      opacity: 0.55;
    }
    :host([isexporting]) .grid-cell-editable,
    :host([isexporting]) .grid-cell-readonly {
      background-color: transparent !important;
    }
    :host([isexporting]) .grid-cell-readonly .grid-cell-content {
      opacity: 1 !important;
    }
    .grid-cell-editing {
      padding: 0 2px !important;
      background-color: rgba(59, 130, 246, 0.08);
    }
    :host([theme='dark']) .grid-cell-editing {
      background-color: rgba(96, 165, 250, 0.16);
    }
    .grid-cell-editor {
      width: 100%;
      min-width: 0;
      height: calc(100% - 4px);
      max-height: 26px;
      box-sizing: border-box;
      font-family: inherit;
      font-size: calc(12px * var(--moguchart-font-scale, 1));
      color: var(--moguchart-editor-text, #0f172a);
      background-color: var(--moguchart-editor-bg, #ffffff);
      border: 1.5px solid var(--moguchart-editor-border, #3b82f6);
      border-radius: 4px;
      padding: 0 4px;
      outline: none;
      margin: 0;
      color-scheme: light;
      user-select: text;
      -webkit-user-select: text;
    }
    :host([theme='dark']) .grid-cell-editor {
      background-color: var(--moguchart-editor-bg, #1e293b);
      color: var(--moguchart-editor-text, #f8fafc);
      border-color: var(--moguchart-editor-border, #60a5fa);
      color-scheme: dark;
    }
    :host([theme='dark']) .grid-cell-editor option {
      background-color: var(--moguchart-editor-bg, #1e293b);
      color: var(--moguchart-editor-text, #f8fafc);
    }
    .grid-custom-editor-host {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      min-width: 0;
      user-select: text;
      -webkit-user-select: text;
    }
    .grid-cell-selected {
      background-color: rgba(59, 130, 246, 0.14) !important;
    }
    :host([theme='dark']) .grid-cell-selected {
      background-color: rgba(96, 165, 250, 0.22) !important;
    }
    .grid-cell-anchor {
      box-shadow: inset 0 0 0 2px #2563eb;
      z-index: 4;
    }
    :host([theme='dark']) .grid-cell-anchor {
      box-shadow: inset 0 0 0 2px #60a5fa;
    }
    .grid-pinned-left {
      position: relative;
      z-index: 3;
      transition: box-shadow 0.15s ease;
    }
    .grid-pinned-left.has-scroll-shadow {
      box-shadow: 4px 0 8px -2px rgba(15, 23, 42, 0.18);
    }
    :host([theme='dark']) .grid-pinned-left.has-scroll-shadow {
      box-shadow: 4px 0 10px -2px rgba(0, 0, 0, 0.45);
    }
    :host([isexporting]) .grid-cell-selected {
      background-color: transparent !important;
    }
    :host([isexporting]) .grid-cell-anchor {
      box-shadow: none !important;
    }
    .row-header.row-filtered-out {
      opacity: 0.38;
      transition: opacity 0.15s ease;
    }
    .row-header {
      border-right: 1px solid var(--moguchart-row-border, #e2e8f0);
      border-bottom: 1px solid var(--moguchart-row-border, #e2e8f0);
    }
    .row-container:not(.is-grid) .row-header {
      cursor: pointer;
    }
    .row-container:not(.is-grid).can-reorder .row-header {
      cursor: grab;
    }
    .row-container:not(.is-grid).can-reorder .row-header:active {
      cursor: grabbing;
    }
    .row-container.is-grid .row-header {
      cursor: default;
    }
    .row-container .grid-cell-name,
    .row-container .grid-tree-cell {
      cursor: pointer;
    }
    .row-container.can-reorder .grid-cell-name,
    .row-container.can-reorder .grid-tree-cell {
      cursor: grab;
    }
    .row-container.can-reorder .grid-cell-name:active,
    .row-container.can-reorder .grid-tree-cell:active {
      cursor: grabbing;
    }
    .bars-container {
      border-bottom: 1px solid var(--moguchart-row-border, #e2e8f0);
      box-sizing: border-box;
    }
    .hidden-row-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 5;
      pointer-events: none;
      opacity: 0.5;
    }
    .selected-row-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 1;
      pointer-events: none;
      background-color: var(--moguchart-row-selected, #eff6ff);
      opacity: 0.5;
    }
    .grid-cell-editor {
      background-color: var(--moguchart-editor-bg, var(--moguchart-row-editor-bg, #ffffff));
      color: var(--moguchart-editor-text, var(--moguchart-row-editor-text, #0f172a));
      border-color: var(--moguchart-editor-border, var(--moguchart-row-editor-border, #3b82f6));
    }
    .grid-cell-editor option {
      background-color: var(--moguchart-editor-bg, var(--moguchart-row-editor-bg, #ffffff));
      color: var(--moguchart-editor-text, var(--moguchart-row-editor-text, #0f172a));
    }
    .grid-cell.drop-target-left::after,
    .grid-cell.drop-target-right::after {
      content: '';
      position: absolute;
      top: -1px;
      bottom: -1px;
      width: 3px;
      background-color: #3b82f6;
      z-index: 20;
      pointer-events: none;
    }
    .grid-cell.drop-target-left::after {
      left: 0;
    }
    .grid-cell.drop-target-right::after {
      right: 0;
    }
  `

  private handleDragStart(e: DragEvent) {
    const isGridEnabled = Boolean(
      this.option.grid?.enabled ?? (this.option.grid?.columns && this.option.grid.columns.length > 0),
    )
    if (isGridEnabled) {
      const target = e.target as HTMLElement | null
      if (!target?.closest?.('.grid-cell-name, .grid-tree-cell')) {
        e.preventDefault()
        return
      }
    }

    // ドラッグ開始時にツールチップをクリア
    this.handleHeaderMouseLeave()

    if (typeof window !== 'undefined') {
      ;(window as any).__moguchart_dragging_row_id = this.row.id
    }

    this.dispatchEvent(
      new CustomEvent<{ rowId: string }>('row-dragstart', {
        detail: { rowId: this.row.id },
        bubbles: true,
        composed: true,
      }),
    )

    // If dragging an unselected row, trigger selection
    if (!this.isSelected) {
      this.dispatchEvent(
        new CustomEvent('row-clicked', {
          detail: {
            rowId: this.row.id,
            event: e,
          },
          bubbles: true,
          composed: true,
        }),
      )
    }

    if (e.dataTransfer) {
      e.dataTransfer.setData('text/plain', this.row.id)
      e.dataTransfer.effectAllowed = 'move'

      // Use a consistent drag image for both single and multi-row dragging
      // The image will be a stack of row headers
      const colors = getThemeColors(this.theme, this.option.customTheme)
      const container = document.createElement('div')
      container.style.position = 'absolute'
      container.style.top = '-1000px'
      container.style.left = '-1000px'
      container.style.display = 'flex'
      container.style.flexDirection = 'column'
      container.style.zIndex = '9999'
      container.style.width = 'fit-content'
      // Add a small shadow and border to the container for better visibility
      container.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
      container.style.border = `1px solid ${colors.border}`
      container.style.borderRadius = '4px'
      container.style.overflow = 'hidden'

      let rowsToClone: GanttRowElement[] = []

      if (this.isSelected) {
        // Find all selected rows
        const root = this.getRootNode() as ShadowRoot | Document
        const selectedRowElements = Array.from(root.querySelectorAll('gantt-row[isselected]')) as GanttRowElement[]
        if (selectedRowElements.length > 0) {
          rowsToClone = selectedRowElements
        } else {
          rowsToClone = [this]
        }
      } else {
        rowsToClone = [this]
      }

      // Limit max rows to avoid huge drag image
      const displayRows = rowsToClone.slice(0, 10)

      displayRows.forEach((el, index) => {
        const originalHeader = el.shadowRoot?.querySelector('.row-header') as HTMLElement
        if (originalHeader) {
          const clone = originalHeader.cloneNode(true) as HTMLElement
          const compStyle = window.getComputedStyle(originalHeader)

          clone.style.width = compStyle.width
          clone.style.minWidth = compStyle.minWidth
          clone.style.height = `${el.offsetHeight}px`
          clone.style.boxSizing = compStyle.boxSizing
          clone.style.background = compStyle.backgroundColor
          clone.style.color = compStyle.color
          clone.style.fontSize = compStyle.fontSize
          clone.style.display = compStyle.display
          clone.style.alignItems = compStyle.alignItems
          clone.style.padding = compStyle.padding
          // Remove border from individual clones except maybe bottom, handled by container or loop
          clone.style.border = 'none'
          clone.style.borderBottom = index < displayRows.length - 1 ? `1px solid ${colors.border}` : 'none'
          clone.style.cursor = 'grabbing'

          container.appendChild(clone)
        }
      })

      // Add a badge if there are more rows than displayed
      if (rowsToClone.length > 10) {
        const badge = document.createElement('div')
        badge.style.padding = '4px 8px'
        badge.style.background = colors.bg
        badge.style.color = colors.text
        badge.style.fontSize = '11px'
        badge.style.textAlign = 'center'
        badge.textContent = `+ ${rowsToClone.length - 10} more`
        container.appendChild(badge)
      }

      document.body.appendChild(container)
      // オフセットを (20, 14) に設定し、マウスカーソル（矢印 / 禁止マーク🚫）がゴースト画像で隠れず常に見えるようにする
      e.dataTransfer.setDragImage(container, 20, 14)

      setTimeout(() => {
        document.body.removeChild(container)
      }, 0)
    }
  }

  private handleDragEnd() {
    if (typeof window !== 'undefined') {
      delete (window as any).__moguchart_dragging_row_id
    }
    this.dispatchEvent(
      new CustomEvent('row-dragend', {
        bubbles: true,
        composed: true,
      }),
    )
  }

  private handleHeaderClick(e: MouseEvent) {
    this.dispatchEvent(
      new CustomEvent('row-clicked', {
        detail: {
          rowId: this.row.id,
          event: e,
        },
        bubbles: true,
        composed: true,
      }),
    )

    // Stop propagation to prevent other potential parent handlers from firing,
    // as we are now handling selection logic centrally in gantt-chart.
    e.stopPropagation()
  }

  private handleHeaderContextMenu(e: MouseEvent) {
    e.preventDefault()
    this.dispatchEvent(
      new CustomEvent<RowHeaderContextMenuEventDetail>('row-header-contextmenu', {
        detail: {
          rowId: this.row.id,
          row: this.row,
          event: e,
          target: e.currentTarget as HTMLElement,
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  private handleHeaderDblClick(e: MouseEvent) {
    // 展開・折りたたみアイコン上のダブルクリックは無視する
    const target = e.target as HTMLElement | null
    if (target?.closest?.('.tree-toggle-btn')) {
      return
    }

    const currentHeader = e.currentTarget as HTMLElement
    const contentTarget = (this.shadowRoot?.querySelector('.row-header-content') as HTMLElement) ?? currentHeader

    this.dispatchEvent(
      new CustomEvent('row-header-dblclick', {
        detail: {
          rowId: this.row.id,
          row: this.row,
          event: e,
          target: currentHeader,
          contentTarget,
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  // --- 行ヘッダーツールチップ ---
  private _rowHeaderTooltipEl: HTMLElement | null = null
  private _rowHeaderTooltipTimer: number | undefined

  private handleHeaderMouseEnter(e: MouseEvent) {
    const tooltipFn = this.option.customRendering?.rowHeaderTooltip
    if (!tooltipFn) return

    // 展開・折りたたみアイコン上へのホバー時はツールチップを表示しない
    const eventTarget = e.target as HTMLElement | null
    if (eventTarget?.closest?.('.tree-toggle-btn')) {
      return
    }

    const delay = this.option.tooltipDelay ?? 500
    const anchor = (e.currentTarget as HTMLElement) ?? (this.shadowRoot?.querySelector('.row-header') as HTMLElement)

    const show = () => {
      const content = tooltipFn(this.row)
      if (!content) return

      const el = document.createElement('div')
      el.style.position = 'fixed'
      el.style.zIndex = '9999'
      el.style.pointerEvents = 'none'
      el.style.opacity = '0'
      el.style.transition = 'opacity 0.15s ease'
      el.style.maxWidth = '360px'
      el.style.borderRadius = '8px'
      el.style.padding = '8px 12px'
      el.style.fontSize = '12px'
      el.style.lineHeight = '1.5'
      el.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)'

      // テーマに応じた配色
      const colors = getThemeColors(this.theme, this.option.customTheme)
      el.style.backgroundColor = colors.tooltipBg
      el.style.color = colors.tooltipText

      if (typeof content === 'string') {
        el.textContent = content
      } else if (content instanceof HTMLElement) {
        el.appendChild(content)
      } else {
        // Lit TemplateResult 等
        render(content, el)
      }

      document.body.appendChild(el)
      this._rowHeaderTooltipEl = el

      // 位置計算: ヘッダーの右側に表示
      const rect = anchor.getBoundingClientRect()
      const elRect = el.getBoundingClientRect()
      const margin = 6

      let left = rect.right + margin
      let top = rect.top

      // 右にはみ出す場合は左側に表示
      if (left + elRect.width > window.innerWidth - margin) {
        left = rect.left - elRect.width - margin
      }

      // 下にはみ出す場合は上方向にずらす
      if (top + elRect.height > window.innerHeight - margin) {
        top = window.innerHeight - elRect.height - margin
      }

      // 上にはみ出す場合
      if (top < margin) {
        top = margin
      }

      el.style.left = `${left}px`
      el.style.top = `${top}px`

      // フェードイン
      requestAnimationFrame(() => {
        el.style.opacity = '1'
      })
    }

    if (delay > 0) {
      this._rowHeaderTooltipTimer = window.setTimeout(show, delay)
    } else {
      show()
    }
  }

  private handleHeaderMouseLeave() {
    if (this._rowHeaderTooltipTimer !== undefined) {
      window.clearTimeout(this._rowHeaderTooltipTimer)
      this._rowHeaderTooltipTimer = undefined
    }
    if (this._rowHeaderTooltipEl) {
      this._rowHeaderTooltipEl.remove()
      this._rowHeaderTooltipEl = null
    }
  }

  private handleToggleMouseEnter() {
    // 展開・折りたたみアイコン上では行ヘッダーツールチップを表示しない
    this.handleHeaderMouseLeave()
  }

  private handleToggleMouseLeave(e: MouseEvent) {
    // アイコンから離れて行ヘッダー（またはグリッドのタスク名セル）内に留まっている場合はツールチップタイマーを再開
    const relatedTarget = e.relatedTarget as HTMLElement | null
    const targetContainer = (this.shadowRoot?.querySelector('.grid-cell-name, .grid-tree-cell') ??
      this.shadowRoot?.querySelector('.row-header')) as HTMLElement | null
    if (targetContainer && relatedTarget && targetContainer.contains(relatedTarget)) {
      this.handleHeaderMouseEnter({
        currentTarget: targetContainer,
        target: relatedTarget,
      } as unknown as MouseEvent)
    }
  }

  private handleToggleCollapse(e: MouseEvent) {
    e.stopPropagation()
    const newCollapsed = !this.row.collapsed
    this.dispatchEvent(
      new CustomEvent<RowToggleCollapseEventDetail>('row-toggle-collapse', {
        detail: {
          rowId: this.row.id,
          collapsed: newCollapsed,
          row: this.row,
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  private handleToggleDblClick(e: MouseEvent) {
    e.stopPropagation()
    e.preventDefault()
  }

  private renderTreeToggleIcon(collapsed?: boolean) {
    const d = collapsed ? 'M 1.8 0.8 L 9.0 5 L 1.8 9.2 Z' : 'M 0.8 1.8 L 9.2 1.8 L 5 9.0 Z'
    return html`<svg
      class="tree-toggle-icon"
      width="11"
      height="11"
      viewBox="0 0 10 10"
      aria-hidden="true"
      style="width: 1em; height: 1em; display: block; pointer-events: none; flex-shrink: 0;"
    >
      <path d="${d}" fill="currentColor" />
    </svg>`
  }

  // --- インラインセル編集 ---
  public get editingColumnId(): string | null {
    return this._editingColumnId
  }

  public startCellEdit(columnId: string): boolean {
    if (this.option?.readOnly) return false
    const isMonthMode = this.option.calendar.pxPerMonth !== undefined
    const isTimeMode = !!this.option.calendar.showTime
    const columns = normalizeGridColumns(
      this.gridColumns ?? this.option.grid?.columns,
      this.option.locale,
      isMonthMode,
      isTimeMode,
    )
    const col = columns.find((c) => c.id === columnId && c.visible !== false)
    if (!col) return false

    const gridEditable = this.option.grid?.editable === true
    if (!isGridCellEditable(col, this.row, this.row.tasks, this.hasChildren, gridEditable)) {
      return false
    }

    if (this._editingColumnId && this._editingColumnId !== columnId) {
      this.commitCellEdit()
    }

    // 同一シャドウツリー内の他行で編集中のセルがあれば確定する
    const rootNode = this.getRootNode() as ShadowRoot | Document | null
    if (rootNode && 'querySelectorAll' in rootNode) {
      const otherRows = Array.from(rootNode.querySelectorAll('gantt-row')) as Array<
        HTMLElement & { editingColumnId?: string | null; commitCellEdit?: () => boolean }
      >
      for (const other of otherRows) {
        if (other !== this && other.editingColumnId) {
          other.commitCellEdit?.()
        }
      }
    }

    const cellValue = getGridCellValue(
      col,
      this.row,
      this.row.tasks,
      this.wbsCode,
      this.gridCalendarOptions,
      undefined,
      this.taskFloatMap,
    )
    this._editingValue = formatGridCellEditValue(col, cellValue, this.row, this.row.tasks, isMonthMode, isTimeMode)
    this._editingColumnId = columnId
    this.handleHeaderMouseLeave()

    this.updateComplete.then(() => {
      if (this._editingColumnId !== columnId) return
      const editorEl = this.shadowRoot?.querySelector('.grid-cell-editor') as
        HTMLInputElement | HTMLSelectElement | null
      if (editorEl) {
        editorEl.focus({ preventScroll: true })
        if (
          editorEl instanceof HTMLInputElement &&
          (editorEl.type === 'text' || editorEl.type === 'number')
        ) {
          try {
            editorEl.select()
          } catch {
            // number input 等で select() が未対応の環境では無視
          }
        }
      }
    })

    return true
  }

  public commitCellEdit(overrideValue?: any, navigationDirection?: GridCellNavigationDirection): boolean {
    if (!this._editingColumnId || this._isCommittingEdit) return false
    this._isCommittingEdit = true
    const columnId = this._editingColumnId
    const rawValue = overrideValue !== undefined ? overrideValue : this._editingValue
    this._editingColumnId = null
    this._editingValue = ''

    this.dispatchEvent(
      new CustomEvent('row-cell-edit', {
        detail: {
          rowId: this.row.id,
          columnId,
          rawValue,
          navigationDirection,
        },
        bubbles: true,
        composed: true,
      }),
    )

    this._isCommittingEdit = false
    this.updateComplete.then(() => {
      if (!this._editingColumnId) {
        this._restoreChartFocus()
      }
    })
    return true
  }

  private get gridCalendarOptions() {
    return {
      calendarMode: this.option?.calendar?.calendarMode,
      isHoliday: this.option?.calendar?.isHoliday,
      nonWorkingDays: this.option?.calendar?.nonWorkingDays,
    }
  }

  public cancelCellEdit(): void {
    if (!this._editingColumnId) return
    this._editingColumnId = null
    this._editingValue = ''
    this._restoreChartFocus()
    this.updateComplete.then(() => {
      if (!this._editingColumnId) {
        this._restoreChartFocus()
      }
    })
  }

  private _restoreChartFocus(): void {
    const root = this.getRootNode() as ShadowRoot | null
    if (!root) return
    const anyEditing = Array.from(root.querySelectorAll('gantt-row')).some((el: any) =>
      Boolean(el.editingColumnId),
    )
    if (anyEditing) return
    const chartHost = root.host as HTMLElement | undefined
    if (chartHost && typeof chartHost.focus === 'function') {
      chartHost.focus({ preventScroll: true })
    }
  }

  private _handleEditorKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation()
    if (e.isComposing || e.keyCode === 229) return
    if (e.key === 'Tab') {
      e.preventDefault()
      this.commitCellEdit(undefined, e.shiftKey ? 'prev' : 'next')
    } else if (e.key === 'Enter') {
      e.preventDefault()
      this.commitCellEdit(undefined, e.shiftKey ? 'up' : 'down')
    } else if (e.key === 'Escape') {
      e.preventDefault()
      this.cancelCellEdit()
    }
  }

  private _renderCellEditor(col: GanttColumn, isMonthMode: boolean, isTimeMode: boolean) {
    if (typeof col.editor === 'function') {
      return html`<div
        class="grid-custom-editor-host"
        data-editor-col-id="${col.id}"
        @click="${(e: Event) => e.stopPropagation()}"
        @dblclick="${(e: Event) => e.stopPropagation()}"
        @mousedown="${(e: Event) => e.stopPropagation()}"
        @keydown="${this._handleEditorKeyDown}"
      ></div>`
    }

    const editorType = resolveColumnEditorType(col, isMonthMode, isTimeMode)

    if (editorType === 'select') {
      const options =
        typeof col.editorOptions === 'function'
          ? col.editorOptions(this.row, this.row.tasks)
          : (col.editorOptions ?? [])
      return html`
        <select
          class="grid-cell-editor grid-cell-select"
          .value="${this._editingValue}"
          @change="${(e: Event) => {
            const val = (e.target as HTMLSelectElement).value
            this._editingValue = val
            this.commitCellEdit(val)
          }}"
          @blur="${() => {
            if (this._editingColumnId === col.id) {
              this.commitCellEdit()
            }
          }}"
          @keydown="${this._handleEditorKeyDown}"
          @click="${(e: Event) => e.stopPropagation()}"
          @dblclick="${(e: Event) => e.stopPropagation()}"
          @mousedown="${(e: Event) => e.stopPropagation()}"
        >
          ${options.map(
            (opt) => html`
              <option value="${String(opt.value)}" ?selected="${String(opt.value) === this._editingValue}">
                ${opt.label}
              </option>
            `,
          )}
        </select>
      `
    }

    const inputType = editorType === 'datetime' ? 'datetime-local' : editorType
    const minVal =
      col.editorMin !== undefined
        ? col.editorMin
        : col.id === 'duration'
          ? isTimeMode
            ? 0.5
            : 1
          : col.id === 'workingDays'
            ? 1
            : col.id === 'progress'
              ? 0
              : undefined
    const maxVal = col.editorMax !== undefined ? col.editorMax : col.id === 'progress' ? 100 : undefined
    const stepVal =
      col.editorStep !== undefined
        ? col.editorStep
        : col.id === 'duration'
          ? isTimeMode
            ? 0.5
            : 1
          : col.id === 'workingDays'
            ? 1
            : col.id === 'progress'
              ? 1
              : undefined

    return html`
      <input
        class="grid-cell-editor grid-cell-input"
        type="${inputType}"
        .value="${this._editingValue}"
        min="${minVal !== undefined ? String(minVal) : nothing}"
        max="${maxVal !== undefined ? String(maxVal) : nothing}"
        step="${stepVal !== undefined ? String(stepVal) : nothing}"
        style="text-align: ${col.align ?? 'left'};"
        @input="${(e: Event) => {
          this._editingValue = (e.target as HTMLInputElement).value
        }}"
        @blur="${() => {
          if (this._editingColumnId === col.id) {
            this.commitCellEdit()
          }
        }}"
        @keydown="${this._handleEditorKeyDown}"
        @click="${(e: Event) => e.stopPropagation()}"
        @dblclick="${(e: Event) => e.stopPropagation()}"
        @mousedown="${(e: Event) => e.stopPropagation()}"
      />
    `
  }

  protected updated(changedProperties: PropertyValues): void {
    super.updated(changedProperties)

    if (this._editingColumnId) {
      const host = this.shadowRoot?.querySelector(
        `.grid-custom-editor-host[data-editor-col-id="${this._editingColumnId}"]`,
      ) as HTMLElement | null
      if (host && host.childElementCount === 0) {
        const isMonthMode = this.option.calendar.pxPerMonth !== undefined
        const isTimeMode = !!this.option.calendar.showTime
        const columns = normalizeGridColumns(
          this.gridColumns ?? this.option.grid?.columns,
          this.option.locale,
          isMonthMode,
          isTimeMode,
        )
        const col = columns.find((c) => c.id === this._editingColumnId)
        if (col && typeof col.editor === 'function') {
          const cellValue = getGridCellValue(
            col,
            this.row,
            this.row.tasks,
            this.wbsCode,
            this.gridCalendarOptions,
            undefined,
            this.taskFloatMap,
          )
          const customEl = col.editor({
            column: col,
            row: this.row,
            tasks: this.row.tasks,
            value: cellValue,
            commit: (newVal: any, navDir?: GridCellNavigationDirection) =>
              this.commitCellEdit(newVal, navDir),
            cancel: () => this.cancelCellEdit(),
          })
          if (customEl instanceof HTMLElement) {
            host.appendChild(customEl)
            customEl.focus({ preventScroll: true })
          }
        }
      }
    }

    // ドラッグ関連プロパティのみ変更された場合はヘッダー再描画をスキップ
    // ヘッダーの再描画は row / option が変わった時のみ必要
    const needsHeaderUpdate =
      changedProperties.has('row') ||
      changedProperties.has('option') ||
      changedProperties.has('isSelected') ||
      changedProperties.has('theme') ||
      changedProperties.has('level') ||
      changedProperties.has('hasChildren') ||
      changedProperties.has('wbsCode')

    if (!needsHeaderUpdate) return

    const rowHeaderContentEl = this.shadowRoot?.querySelector('.row-header-content') as HTMLElement
    if (rowHeaderContentEl) {
      const content = this.option.customRendering?.rowHeaderContent
        ? this.option.customRendering.rowHeaderContent(this.row)
        : this.row.name

      render(content, rowHeaderContentEl)
    }
  }

  render() {
    const colors = getThemeColors(this.theme, this.option.customTheme)
    const treeEnabled = this.option.tree?.enabled !== false
    const indentWidth = this.option.tree?.indentWidth ?? 16
    const showToggleIcon = this.option.tree?.showToggleIcon !== false
    const showWbsCode = this.option.tree?.showWbsCode === true
    const isGridEnabled =
      (this.option.grid?.enabled === true || (this.option.grid?.columns && this.option.grid?.enabled !== false)) &&
      (!!this.gridColumns || !!this.option.grid?.columns)

    let tasksWithLanes: (GanttTask & { lane: number })[]
    let laneCount: number

    const originalTaskInRow = this.draggingTask
      ? this.row.tasks.find((t) => t.id === this.draggingTask!.id)
      : undefined

    if (
      !this.externalDragTask &&
      !(this.draggingTask?.mode === 'copy' && originalTaskInRow) &&
      this.precomputedLaneResult &&
      this.precomputedLaneResult.tasksRef === this.row.tasks
    ) {
      tasksWithLanes = this.precomputedLaneResult.tasksWithLanes
      laneCount = this.precomputedLaneResult.laneCount
    } else {
      let displayTasks = this.row.tasks
      if (this.externalDragTask) {
        const ghostTask: GanttTask = {
          ...this.externalDragTask.task,
          start: this.externalDragTask.currentStart,
          end: this.externalDragTask.currentEnd,
          style: `${this.externalDragTask.task.style || ''}; opacity: 0.6; pointer-events: none;`,
        }
        displayTasks = [...displayTasks, ghostTask]
      }

      if (this.draggingTask?.mode === 'copy' && originalTaskInRow) {
        const tasksForLaneCalc = displayTasks.filter((t) => t.id !== this.draggingTask!.id)
        tasksForLaneCalc.push({
          ...originalTaskInRow,
          id: `${originalTaskInRow.id}-static`,
          movable: 'none',
          resizable: false,
          style: `${originalTaskInRow.style || ''}; opacity: 0.5;`,
        })

        const result = calculateTaskLanes(tasksForLaneCalc)
        tasksWithLanes = result.tasksWithLanes
        laneCount = result.laneCount

        const staticTask = tasksWithLanes.find((t) => t.id === `${originalTaskInRow.id}-static`)
        if (staticTask) {
          tasksWithLanes.push({ ...originalTaskInRow, lane: staticTask.lane })
        }
      } else {
        const result = calculateTaskLanes(displayTasks)
        tasksWithLanes = result.tasksWithLanes
        laneCount = result.laneCount
      }
    }

    const barHeight = this.option.bar?.height ?? DEFAULT_BAR_HEIGHT
    const barMargin = this.option.bar?.margin ?? DEFAULT_BAR_MARGIN

    // マーカーのレーン計算
    const markers = this.row.markers ?? []
    const defaultMarkerSize = Math.min(barHeight, 12)
    const markerItemHeight = defaultMarkerSize + 2 // マーカー1段あたりの高さ（余白含む）
    const markersWithLanes = this.calculateMarkerLanes(markers, defaultMarkerSize)
    const markerLaneCount = markersWithLanes.length > 0 ? Math.max(...markersWithLanes.map((m) => m.lane)) + 1 : 0

    // タスクエリアの高さ
    const taskAreaHeight = laneCount * (barHeight + barMargin) + barMargin
    // マーカーエリアの高さ（複数段ある場合のみ追加スペース）
    const markerAreaHeight = markerLaneCount > 1 ? (markerLaneCount - 1) * markerItemHeight : 0
    const rowHeight = taskAreaHeight + markerAreaHeight

    this.style.height = `${rowHeight}px`

    let backgroundStyle = ''
    const monthGridLines = getOrBuildSharedMonthGridLines(
      this.option.calendar.start,
      this.option.calendar.end,
      this.option.calendar.pxPerDay,
      this.option.calendar.pxPerMonth,
    )

    if (this.option.calendar.showMonthsRow) {
      // no background pattern needed, just use monthGridLines
      backgroundStyle = ''
    } else if (this.option.calendar.showTime) {
      const hourWidth = this.option.calendar.pxPerDay / 24
      const snapMinutes = this.option.snapDuration ?? 60
      const snapWidth = (this.option.calendar.pxPerDay / (24 * 60)) * snapMinutes
      const dayWidth = this.option.calendar.pxPerDay
      const dayLineColor = colors.showTimeDateLine ?? colors.monthGridLine ?? colors.gridLine

      // 開始時刻が0時でない場合、背景グリッドをオフセットして日区切り線位置を合わせる
      const startDate = this.option.calendar.start
      const startOffsetMs =
        startDate.getHours() * 60 * 60 * 1000 + startDate.getMinutes() * 60 * 1000 + startDate.getSeconds() * 1000
      const startOffsetPx = (startOffsetMs / (24 * 60 * 60 * 1000)) * dayWidth
      const hourOffsetPx = startOffsetPx % hourWidth
      const snapOffsetPx = startOffsetPx % snapWidth
      const dayBgPos = startOffsetPx === 0 ? '0px 0' : `${-startOffsetPx}px 0`
      const hourBgPos = hourOffsetPx === 0 ? '0px 0' : `${-hourOffsetPx}px 0`
      const snapBgPos = snapOffsetPx === 0 ? '0px 0' : `${-snapOffsetPx}px 0`

      const gradients = [
        `linear-gradient(90deg, transparent ${dayWidth - 1}px, ${dayLineColor} ${dayWidth - 1}px)`,
        `linear-gradient(90deg, transparent ${hourWidth - 1}px, ${colors.gridLine} ${hourWidth - 1}px)`,
        `linear-gradient(90deg, transparent ${snapWidth - 1}px, ${colors.subGridLine} ${snapWidth - 1}px)`,
      ]
      const sizes = [`${dayWidth}px 100%`, `${hourWidth}px 100%`, `${snapWidth}px 100%`]
      const positions = [dayBgPos, hourBgPos, snapBgPos]

      backgroundStyle = `
        background-image: ${gradients.join(', ')};
        background-size: ${sizes.join(', ')};
        background-position: ${positions.join(', ')};
      `
    } else {
      const gridWidth = this.option.calendar.pxPerDay
      // 開始時刻が0時でない場合（時間単位モードで日付単位グリッドを描画する際）のオフセット補正
      const startDate = this.option.calendar.start
      const startOffsetMs =
        startDate.getHours() * 60 * 60 * 1000 + startDate.getMinutes() * 60 * 1000 + startDate.getSeconds() * 1000
      const startOffsetPx = (startOffsetMs / (24 * 60 * 60 * 1000)) * gridWidth
      const dayBgPos = startOffsetPx === 0 ? '0px 0' : `${-startOffsetPx}px 0`
      backgroundStyle = `
        background-image: linear-gradient(90deg, transparent ${gridWidth - 1}px, ${colors.gridLine} ${gridWidth - 1}px);
        background-size: ${gridWidth}px 100%;
        background-position: ${dayBgPos};
      `
    }

    const canReorder = this.option.enableRowReordering && !this.option.readOnly && !this._editingColumnId

    const isHidden = this.row.visible === false

    const headerBg = this.isSelected ? colors.rowSelectedHeader : isHidden ? colors.rowHiddenBg : colors.rowHeaderBg

    // Check if it's a gradient/image or simple color
    const isHeaderGradient = headerBg.includes('gradient')
    const headerStyle = isHeaderGradient ? `background: ${headerBg};` : `background-color: ${headerBg};`

    const rowThemeStyleText = getRowThemeStyleText(this.theme, this.option.customTheme, isHidden)

    return html`
      <style>${rowThemeStyleText}</style>
      <div
        class="row-container ${isGridEnabled ? 'is-grid' : ''} ${canReorder ? 'can-reorder' : ''} ${this.dropPosition ? `drop-${this.dropPosition}` : ''}"
        role="row"
        aria-rowindex="${this.rowIndex + 1}"
        aria-selected="${this.isSelected ? 'true' : 'false'}"
        aria-level="${treeEnabled ? this.level + 1 : nothing}"
        aria-expanded="${treeEnabled && this.hasChildren ? (this.row.collapsed ? 'false' : 'true') : nothing}"
      >
        <div
          class="row-header ${(this.row as any)._isFilteredOut === true ? 'row-filtered-out' : ''}"
          role="${isGridEnabled ? 'presentation' : 'rowheader'}"
          aria-colindex="${isGridEnabled ? nothing : '1'}"
          style="width: ${this.option.rowHeader?.width ?? DEFAULT_ROW_HEADER_WIDTH}px; ${headerStyle}"
          draggable="${!isGridEnabled && canReorder ? 'true' : 'false'}"
          @dragstart="${canReorder ? this.handleDragStart : undefined}"
          @dragend="${canReorder ? this.handleDragEnd : undefined}"
          @click="${this.handleHeaderClick}"
          @dblclick="${this.handleHeaderDblClick}"
          @contextmenu="${this.handleHeaderContextMenu}"
          @mouseenter="${!isGridEnabled ? this.handleHeaderMouseEnter : undefined}"
          @mouseleave="${!isGridEnabled ? this.handleHeaderMouseLeave : undefined}"
          @row-header-mouseleave="${this.handleHeaderMouseLeave}"
        >
          ${
            isGridEnabled
              ? (() => {
                  const isMonthMode = this.option.calendar.pxPerMonth !== undefined
                  const isTimeMode = !!this.option.calendar.showTime
                  const cachedLayout =
                    this.gridColumnLayout && this.gridColumnLayout.columns === this.gridColumns
                      ? this.gridColumnLayout
                      : null
                  let visibleColumns: GanttColumn[]
                  let pinnedColumns: GanttColumn[]
                  let scrollableColumns: GanttColumn[]
                  let scrollableWidth: number
                  let totalWidth: number
                  let colIndexMap: Map<string, number> | null = null
                  let hasVisibleWbsColumn: boolean
                  let hasExplicitEditableColumn: boolean

                  if (cachedLayout) {
                    visibleColumns = cachedLayout.visibleColumns
                    pinnedColumns = cachedLayout.pinnedColumns
                    scrollableColumns = cachedLayout.scrollableColumns
                    scrollableWidth = cachedLayout.scrollableWidth
                    totalWidth = cachedLayout.totalWidth
                    colIndexMap = cachedLayout.colIndexMap
                    hasVisibleWbsColumn = cachedLayout.hasVisibleWbsColumn
                    hasExplicitEditableColumn = cachedLayout.hasExplicitEditableColumn
                  } else {
                    const columns = normalizeGridColumns(
                      this.gridColumns ?? this.option.grid?.columns,
                      this.option.locale,
                      isMonthMode,
                      isTimeMode,
                    )
                    visibleColumns = columns.filter((c) => c.visible !== false)
                    const partitioned = partitionGridColumns(visibleColumns)
                    pinnedColumns = partitioned.pinnedColumns
                    scrollableColumns = partitioned.scrollableColumns
                    scrollableWidth = partitioned.scrollableWidth
                    totalWidth = visibleColumns.reduce((sum, c) => sum + (c.width ?? 100), 0)
                    hasVisibleWbsColumn = visibleColumns.some((c) => c.id === 'wbs')
                    hasExplicitEditableColumn = visibleColumns.some(
                      (c) => c.editable !== undefined && c.editable !== false,
                    )
                  }
                  const gridEditable = this.option.grid?.editable === true
                  const editTrigger = this.option.grid?.editTrigger ?? 'dblclick'
                  const isInlineEditEnabled =
                    !this.option.readOnly && (gridEditable || hasExplicitEditableColumn)
                  const rowSummaryDates = calculateRowSummaryDates(this.row.tasks)

                  const renderGridCell = (col: GanttColumn) => {
                    const colIndex = colIndexMap
                      ? (colIndexMap.get(col.id) ?? 1)
                      : visibleColumns.findIndex((c) => c.id === col.id) + 1
                    const isPinned = isGridColumnPinned(col)
                    const cellValue = getGridCellValue(
                      col,
                      this.row,
                      this.row.tasks,
                      this.wbsCode,
                      this.gridCalendarOptions,
                      rowSummaryDates,
                      this.taskFloatMap,
                    )
                    const formatted = formatGridCellValue(
                      col,
                      cellValue,
                      this.row,
                      this.row.tasks,
                      this.option.locale,
                      isMonthMode,
                      isTimeMode,
                    )
                    const customContent = col.renderCell
                      ? col.renderCell(cellValue, this.row, this.row.tasks, this.option.locale)
                      : null
                    const showBorder = this.option.grid?.showBorders !== false
                    const isEditable =
                      !this.option.readOnly &&
                      isGridCellEditable(col, this.row, this.row.tasks, this.hasChildren, gridEditable)
                    const isReadOnlyCell = isInlineEditEnabled && !isEditable
                    const isEditing = this._editingColumnId === col.id
                    const isNameOrTreeCell = col.id === 'name' || Boolean(col.isTreeColumn)
                    const cellPadding = this.option.grid?.cellPadding ?? 6
                    const hasTreePrefix =
                      Boolean(col.isTreeColumn) && treeEnabled && (this.level > 0 || this.hasChildren)
                    const cellPaddingStyle = col.isTreeColumn
                      ? isEditing
                        ? `0 ${cellPadding}px 0 ${hasTreePrefix ? 0 : cellPadding}px`
                        : '0'
                      : `0 ${cellPadding}px`

                    const isDropLeft =
                      this.columnDropTarget != null &&
                      this.columnDropTarget.columnId === col.id &&
                      this.columnDropTarget.position === 'left'
                    const isDropRight =
                      this.columnDropTarget != null &&
                      this.columnDropTarget.columnId === col.id &&
                      this.columnDropTarget.position === 'right'

                    const isCellSelected = Boolean(
                      this.resolvedCellRange &&
                        this.resolvedCellRange.rowIdSet.has(this.row.id) &&
                        this.resolvedCellRange.columnIdSet.has(col.id),
                    )
                    const isCellAnchor = Boolean(
                      isCellSelected &&
                        this.resolvedCellRange?.anchorRowId === this.row.id &&
                        this.resolvedCellRange?.anchorColumnId === col.id,
                    )

                    return html`
                      <div
                        class="grid-cell grid-cell-${col.id} ${isPinned ? 'is-pinned-left' : ''} ${col.isTreeColumn ? 'grid-tree-cell' : ''} ${isEditable ? 'grid-cell-editable' : ''} ${isReadOnlyCell ? 'grid-cell-readonly' : ''} ${isEditing ? 'grid-cell-editing' : ''} ${isCellSelected ? 'grid-cell-selected' : ''} ${isCellAnchor ? 'grid-cell-anchor' : ''} ${isDropLeft ? 'drop-target-left' : ''} ${isDropRight ? 'drop-target-right' : ''}"
                        role="${isNameOrTreeCell ? 'rowheader' : 'gridcell'}"
                        aria-colindex="${colIndex}"
                        aria-selected="${isCellSelected ? 'true' : 'false'}"
                        aria-readonly="${isReadOnlyCell ? 'true' : nothing}"
                        data-column-id="${col.id}"
                        data-pinned="${isPinned ? 'left' : ''}"
                        draggable="${isNameOrTreeCell && canReorder ? 'true' : 'false'}"
                        style="
                        width: ${col.width}px;
                        min-width: ${col.minWidth ?? 40}px;
                        max-width: ${col.maxWidth ? `${col.maxWidth}px` : 'none'};
                        box-sizing: border-box;
                        display: flex;
                        align-items: center;
                        justify-content: ${
                          col.align === 'center' ? 'center' : col.align === 'right' ? 'flex-end' : 'flex-start'
                        };
                        padding: ${cellPaddingStyle};
                        ${showBorder ? `border-right: 1px solid ${colors.border};` : ''}
                        position: relative;
                        overflow: hidden;
                        white-space: nowrap;
                        text-overflow: ellipsis;
                        flex-shrink: 0;
                      "
                        @mouseenter="${isNameOrTreeCell ? this.handleHeaderMouseEnter : undefined}"
                        @mouseleave="${isNameOrTreeCell ? this.handleHeaderMouseLeave : undefined}"
                        @pointerdown="${(e: PointerEvent) => {
                          if (e.button !== undefined && e.button !== 0) return
                          const target = e.target as HTMLElement | null
                          if (target?.closest?.('.tree-toggle-btn')) return
                          if (this._editingColumnId === col.id) return
                          this.dispatchEvent(
                            new CustomEvent('row-cell-pointerdown', {
                              detail: {
                                rowId: this.row.id,
                                columnId: col.id,
                                isNameOrTreeCell,
                                event: e,
                              },
                              bubbles: true,
                              composed: true,
                            }),
                          )
                        }}"
                        @pointerenter="${(e: PointerEvent) => {
                          this.dispatchEvent(
                            new CustomEvent('row-cell-pointerenter', {
                              detail: {
                                rowId: this.row.id,
                                columnId: col.id,
                                event: e,
                              },
                              bubbles: true,
                              composed: true,
                            }),
                          )
                        }}"
                        @click="${(e: MouseEvent) => {
                          if (!isEditable || editTrigger !== 'click') return
                          const target = e.target as HTMLElement | null
                          if (target?.closest?.('.tree-toggle-btn')) return
                          this.startCellEdit(col.id)
                        }}"
                        @dblclick="${(e: MouseEvent) => {
                          if (!isEditable) return
                          const target = e.target as HTMLElement | null
                          if (target?.closest?.('.tree-toggle-btn')) return
                          e.stopPropagation()
                          this.startCellEdit(col.id)
                        }}"
                      >
                        ${
                          col.isTreeColumn
                            ? html`
                                ${
                                  treeEnabled && this.level > 0
                                    ? html`<span
                                        class="tree-indent-spacer"
                                        style="width: ${this.level * indentWidth}px;"
                                      ></span>`
                                    : ''
                                }
                                ${
                                  treeEnabled && this.hasChildren && showToggleIcon
                                    ? html`<span
                                        class="tree-toggle-btn"
                                        role="button"
                                        aria-expanded="${this.row.collapsed ? 'false' : 'true'}"
                                        aria-label="${this.row.collapsed
                                          ? ((this.option.locale ?? jaLocale).aria?.toggleExpand ?? 'Expand row')
                                          : ((this.option.locale ?? jaLocale).aria?.toggleCollapse ?? 'Collapse row')}"
                                        @click="${this.handleToggleCollapse}"
                                        @dblclick="${this.handleToggleDblClick}"
                                        @mouseenter="${this.handleToggleMouseEnter}"
                                        @mouseleave="${this.handleToggleMouseLeave}"
                                        >${this.renderTreeToggleIcon(this.row.collapsed)}</span
                                      >`
                                    : treeEnabled && (this.level > 0 || this.hasChildren)
                                      ? html`<span class="tree-toggle-spacer"></span>`
                                      : ''
                                }
                                ${
                                  treeEnabled &&
                                  showWbsCode &&
                                  this.wbsCode &&
                                  !hasVisibleWbsColumn
                                    ? html`<span class="wbs-code-badge">${this.wbsCode}</span>`
                                    : ''
                                }
                              `
                            : ''
                        }
                        ${
                          isEditing
                            ? this._renderCellEditor(col, isMonthMode, isTimeMode)
                            : html`
                                <div
                                  class="grid-cell-content"
                                  style="${
                                    customContent !== null
                                      ? 'flex: 1; min-width: 0; height: 100%;'
                                      : col.isTreeColumn
                                        ? `padding: 0 ${cellPadding}px;`
                                        : ''
                                  } overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
                                >
                                  ${customContent !== null ? customContent : formatted}
                                </div>
                              `
                        }
                      </div>
                    `
                  }

                  if (pinnedColumns.length > 0 && !this.isExporting) {
                    return html`
                      <div
                        class="grid-row-container has-pinned-columns"
                        style="
                          display: flex;
                          height: 100%;
                          width: 100%;
                          overflow: hidden;
                          box-sizing: border-box;
                        "
                      >
                        <div
                          class="grid-pinned-left ${this.gridScrollLeft > 0 ? 'has-scroll-shadow' : ''}"
                          style="display: flex; height: 100%; flex-shrink: 0;"
                        >
                          ${pinnedColumns.map(renderGridCell)}
                        </div>
                        <div
                          class="grid-scrollable-viewport"
                          style="flex: 1; min-width: 0; height: 100%; overflow: hidden;"
                        >
                          <div
                            class="grid-scrollable-track"
                            style="
                              display: flex;
                              height: 100%;
                              width: ${scrollableWidth}px;
                              min-width: 100%;
                              transform: translateX(-${this.gridScrollLeft}px);
                              box-sizing: border-box;
                            "
                          >
                            ${scrollableColumns.map(renderGridCell)}
                          </div>
                        </div>
                      </div>
                    `
                  }

                  return html`
                    <div
                      class="grid-row-container"
                      style="
                      display: flex;
                      height: 100%;
                      width: ${totalWidth}px;
                      min-width: 100%;
                      transform: translateX(-${this.gridScrollLeft}px);
                      box-sizing: border-box;
                    "
                    >
                      ${visibleColumns.map(renderGridCell)}
                    </div>
                  `
                })()
              : html`
                  ${
                    treeEnabled && this.level > 0
                      ? html`<span class="tree-indent-spacer" style="width: ${this.level * indentWidth}px;"></span>`
                      : ''
                  }
                  ${
                    treeEnabled && this.hasChildren && showToggleIcon
                      ? html`<span
                          class="tree-toggle-btn"
                          role="button"
                          aria-expanded="${this.row.collapsed ? 'false' : 'true'}"
                          aria-label="${this.row.collapsed
                            ? ((this.option.locale ?? jaLocale).aria?.toggleExpand ?? 'Expand row')
                            : ((this.option.locale ?? jaLocale).aria?.toggleCollapse ?? 'Collapse row')}"
                          @click="${this.handleToggleCollapse}"
                          @dblclick="${this.handleToggleDblClick}"
                          @mouseenter="${this.handleToggleMouseEnter}"
                          @mouseleave="${this.handleToggleMouseLeave}"
                          >${this.renderTreeToggleIcon(this.row.collapsed)}</span
                        >`
                      : treeEnabled && (this.level > 0 || this.hasChildren)
                        ? html`<span class="tree-toggle-spacer"></span>`
                        : ''
                  }
                  ${
                    treeEnabled && showWbsCode && this.wbsCode
                      ? html`<span class="wbs-code-badge">${this.wbsCode}</span>`
                      : ''
                  }
                  <div
                    class="row-header-content"
                    style="${this.option.customRendering?.rowHeaderContent ? 'padding: 0; height: 100%;' : ''}"
                  ></div>
                `
          }
        </div>
        <div
          class="bars-container"
          role="gridcell"
          @dragstart="${(e: DragEvent) => e.preventDefault()}"
          style="width: ${(() => {
            if (this.option.calendar.pxPerMonth !== undefined) {
              const e = this.option.calendar.end
              return this.getDateX(new Date(e.getFullYear(), e.getMonth() + 1, 1))
            }
            return this.getDateX(this.option.calendar.end)
          })()}px"
        >
          ${
            this.option.calendar.showRowBackground !== false && !this.option.calendar.showMonthsRow
              ? html`<gantt-row-background
                  .option="${this.option}"
                  .theme="${this.theme}"
                  .rowId="${this.row.id}"
                  .visibleStartX="${this.visibleStartX}"
                  .visibleEndX="${this.visibleEndX}"
                  .isExporting="${this.isExporting}"
                /> `
              : ''
          }
          ${this.isSelected ? html`<div class="selected-row-overlay"></div>` : ''}
          ${backgroundStyle ? html`<div class="grid-background" style="${backgroundStyle}"></div>` : ''}
          ${
            monthGridLines
              ? (() => {
                  const useVirtualX =
                    !this.isExporting &&
                    this.option.calendar.virtualScrollX !== false &&
                    Number.isFinite(this.visibleEndX)
                  const visibleMonthLines = useVirtualX
                    ? sliceMonthGridLines(monthGridLines, this.visibleStartX - 2, this.visibleEndX + 2)
                    : monthGridLines
                  return visibleMonthLines.map((line) => {
                    let lineColor
                    if (line.isYearBoundary) {
                      lineColor = colors.yearGridLine || colors.monthGridLine || colors.gridLine
                    } else {
                      const isMonthMode =
                        this.option.calendar.showMonthsRow ||
                        (this.option.calendar.showDays === false && !this.option.calendar.showWeeks)
                      lineColor = isMonthMode ? colors.gridLine : colors.monthGridLine || colors.gridLine
                    }
                    return html`<div
                      style="position: absolute; top: 0; left: ${line.left - 1}px; width: 1px; height: 100%; background-color: ${lineColor}; pointer-events: none; z-index: 1;"
                    ></div>`
                  })
                })()
              : ''
          }
          ${isHidden ? html`<div class="hidden-row-overlay" style="background: ${colors.rowHiddenBg};"></div>` : ''}
          ${(() => {
            const useVirtualX =
              !this.isExporting &&
              this.option.calendar.virtualScrollX !== false &&
              Number.isFinite(this.visibleEndX)
            const cullMargin = 600
            const cullStartX = this.visibleStartX - cullMargin
            const cullEndX = this.visibleEndX + cullMargin
            const selectedSet = this.selectedTaskIdSet
            const draggingSet = this.draggingTaskIdSet
            const criticalSet = this.criticalPathTaskIdSet
            const selectedCount = selectedSet ? selectedSet.size : this.selectedTaskIds.length
            const draggingCount = draggingSet ? draggingSet.size : this.draggingTaskIds.length
            const isTaskInSelected = (id: string) =>
              selectedSet ? selectedSet.has(id) : this.selectedTaskIds.includes(id)
            const isTaskInDragging = (id: string) =>
              draggingSet ? draggingSet.has(id) : this.draggingTaskIds.includes(id)
            const isTaskInCritical = (id: string) =>
              criticalSet ? criticalSet.has(id) : this.criticalPathTaskIds.includes(id)

            const visibleTasksWithLanes = useVirtualX
              ? tasksWithLanes.filter((task) => {
                  if (
                    this.draggingTask?.id === task.id ||
                    isTaskInDragging(task.id) ||
                    isTaskInSelected(task.id) ||
                    this.focusedTaskId === task.id
                  ) {
                    return true
                  }
                  let minX = this.getDateX(task.start)
                  let maxX = this.getDateX(task.end)
                  if (this.option.baseline?.enabled && task.baseline?.start && task.baseline?.end) {
                    minX = Math.min(minX, this.getDateX(task.baseline.start))
                    maxX = Math.max(maxX, this.getDateX(task.baseline.end))
                  }
                  if (this.option.float?.enabled && this.taskFloatMap) {
                    const fInfo = this.taskFloatMap.get(task.id)
                    if (fInfo && fInfo.totalFloatMs > 0) {
                      maxX = Math.max(maxX, this.getDateX(fInfo.totalFloatEndDate))
                    }
                  }
                  return maxX >= cullStartX && minX <= cullEndX
                })
              : tasksWithLanes

            return repeat(
              visibleTasksWithLanes,
              (task) => task.id,
              (task) => {
                const isDragging = this.draggingTask?.id === task.id
                const isMultiDragging = !isDragging && draggingCount >= 2 && isTaskInDragging(task.id)
                const displayTask = isDragging
                  ? {
                      ...task,
                      start: this.draggingTask!.start,
                      end: this.draggingTask!.end,
                    }
                  : task
                const isTaskSelected = isTaskInSelected(task.id)
                const barMultiDragDx = isMultiDragging ? this.multiDragDx : 0
                const barMultiDragDy = isMultiDragging ? this.multiDragDy : 0
                const isPrimaryDrag =
                  (isDragging && draggingCount >= 2) || (isTaskSelected && selectedCount >= 2)

                return html`
                  <gantt-bar
                    .task="${displayTask}"
                    .option="${this.option}"
                    .lane="${task.lane}"
                    .selected="${isTaskSelected}"
                    .focused="${this.focusedTaskId === task.id}"
                    .multiDragDx="${barMultiDragDx}"
                    .multiDragDy="${barMultiDragDy}"
                    .multiDragActive="${isPrimaryDrag}"
                    .multiDragSameRow="${this.multiDragSameRow}"
                    .isExporting="${this.isExporting}"
                    .isCriticalPath="${isTaskInCritical(task.id)}"
                    .floatInfo="${this.taskFloatMap ? (this.taskFloatMap.get(task.id) ?? null) : null}"
                  />
                `
              },
            )
          })()}
          ${markersWithLanes.map(({ marker, lane: markerLane }) => {
            const x = this.getDateX(marker.date)
            const isSelected = this.row.selectedMarkerId === marker.id
            const useVirtualX =
              !this.isExporting &&
              this.option.calendar.virtualScrollX !== false &&
              Number.isFinite(this.visibleEndX)
            if (useVirtualX && !isSelected && (x < this.visibleStartX - 400 || x > this.visibleEndX + 400)) {
              return ''
            }
            const markerColor = sanitizeCssValue(marker.color, '#ef4444')
            const safeMarkerStyle = sanitizeInlineStyle(marker.style)
            // フォントサイズからシンボルサイズを算出（フォントサイズに連動）
            const fontSize = this.resolveMarkerFontSize(marker.fontSize)
            const individualMarkerSize = Math.min(barHeight, Math.max(8, Math.round(fontSize * 1.2)))
            // ラベル表示モード: 'center'の場合は下部表示、'end'は左側、それ以外は右側
            const isCenter = marker.anchor === 'center'
            // マーカーのY位置: タスクエリアの中心を基準に、レーンに応じてオフセット
            const baseY = isCenter
              ? taskAreaHeight / 2 - individualMarkerSize
              : (taskAreaHeight - individualMarkerSize) / 2
            const markerY = baseY + markerLane * markerItemHeight
            // anchor: 'start' → dateが全体の左端, 'end' → dateが全体（ラベル含む）の右端, 'center'/未指定 → 中央
            // 'end' は left:x + translateX(-100%) で実際のレンダリング幅に基づき右端をxに揃える
            const markerLeft =
              marker.anchor === 'start' ? x : marker.anchor === 'end' ? x : x - individualMarkerSize / 2
            const isAnchorEnd = marker.anchor === 'end'
            const labelOnLeft = isAnchorEnd
            return html`
              <div
                class="marker-wrapper${isSelected ? ' marker-selected' : ''}${isAnchorEnd ? ' marker-anchor-end' : ''}"
                style="
                  position: absolute;
                  left: ${markerLeft}px;
                  top: ${markerY}px;
                  z-index: 2;
                  display: flex;
                  ${isCenter ? `flex-direction: column; align-items: center; width: ${individualMarkerSize}px; overflow: visible;` : `align-items: center; ${labelOnLeft ? 'flex-direction: row-reverse;' : ''}`}
                  pointer-events: auto;
                  cursor: pointer;
                  white-space: nowrap;
                "
                title="${marker.name ?? ''}"
                @dblclick="${(e: MouseEvent) => {
                  e.preventDefault()
                  e.stopPropagation()
                  window.getSelection()?.removeAllRanges()
                  this.dispatchEvent(
                    new CustomEvent<MarkerDblClickEventDetail>('marker-dblclick', {
                      detail: {
                        marker,
                        rowId: this.row.id,
                        event: e,
                      },
                      bubbles: true,
                      composed: true,
                    }),
                  )
                }}"
                @contextmenu="${(e: MouseEvent) => {
                  e.preventDefault()
                  e.stopPropagation()
                  this.dispatchEvent(
                    new CustomEvent<MarkerContextMenuEventDetail>('marker-contextmenu', {
                      detail: {
                        marker,
                        rowId: this.row.id,
                        event: e,
                      },
                      bubbles: true,
                      composed: true,
                    }),
                  )
                }}"
              >
                <svg
                  class="marker-icon"
                  width="${individualMarkerSize}"
                  height="${individualMarkerSize}"
                  viewBox="0 0 ${individualMarkerSize} ${individualMarkerSize}"
                  style="
                    flex-shrink: 0;
                    filter: drop-shadow(0 1px 2px rgba(0,0,0,0.3));
                    ${safeMarkerStyle ? `${safeMarkerStyle};` : ''}
                  "
                >
                  <path d="${this.getMarkerPath(marker.type, individualMarkerSize)}" fill="${markerColor}" />
                </svg>
                ${
                  marker.name
                    ? html`<span
                        style="
                      font-size: calc(${fontSize}px * var(--moguchart-font-scale, 1));
                      color: ${markerColor};
                      line-height: 1;
                      ${isCenter ? 'padding: 1px 0 0 0;' : 'padding: 0 2px;'}
                    "
                        >${marker.name}</span
                      >`
                    : ''
                }
              </div>
            `
          })}
        </div>
      </div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gantt-row': GanttRowElement
  }
}
