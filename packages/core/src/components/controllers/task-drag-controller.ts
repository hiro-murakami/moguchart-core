import type { ReactiveController, ReactiveControllerHost } from 'lit'
import { html, render } from 'lit'
import type {
  GanttChartOption,
  GanttRow,
  GanttTask,
  GanttTaskMoveMode,
  TaskUpdateEventDetail,
} from '../../core/types.js'
import type { GanttCommandType } from '../../core/history.js'
import type { PluginManager } from '../../core/plugin.js'
import {
  calculateTaskLanes,
  getThemeColors,
  formatDuration,
  xToDate,
  isMilestoneTask,
} from '../../core/utils.js'
import {
  addWorkingTimeMs,
  computeWorkingDurationMs,
  createNonWorkingDayChecker,
  propagateAutoSchedule,
  snapToWorkingStartMs,
  type AutoScheduleOptions,
} from '../../core/auto-schedule.js'
import { getHistoryLocale, jaLocale } from '../../core/i18n.js'
import { DEFAULT_BAR_MARGIN } from '../../core/constants.js'
import {
  ConstraintDragGuideManager,
  clampMovedTaskDates,
  clampResizedTaskDates,
  extractTaskConstraint,
  resolveEffectiveSnetDate,
} from './constraint-drag-guide.js'

export interface DragOverlayInfo {
  id: string
  name?: string
  start: Date
  end: Date
  currentStart: Date
  currentEnd: Date
  targetRow?: GanttRow
  visible: boolean
  clientX?: number
  clientY?: number
  barX?: number
  barTop?: number
  barBottom?: number
}

export interface DragPreviewState {
  task: GanttTask
  currentStart: Date
  currentEnd: Date
  rowId: string
}

export interface DraggingTaskState {
  id: string
  name?: string
  start: Date
  end: Date
  currentStart: Date
  currentEnd: Date
  mode?: GanttTaskMoveMode
}

export interface TaskDragControllerHost extends ReactiveControllerHost, HTMLElement {
  rows: GanttRow[]
  displayRows: GanttRow[]
  option: GanttChartOption
  theme: 'light' | 'dark'
  selectedTasks: Set<string>
  effectivePxPerDay: number
  effectivePxPerMonth: number | undefined
  effectiveBarHeight: number
  calendarHeight: number
  currentRowHeaderWidth: number
  calculateLayout(): { layouts: Array<{ top: number; height: number }>; totalHeight: number }
  getDateX(date: Date): number
  applyRowsChangeWithCommand(
    previousRows: GanttRow[],
    newRows: GanttRow[],
    commandInfo: { type: GanttCommandType; description: string },
  ): void
  pluginManager?: PluginManager
  maybeAutoExtendCalendar?(minDate: Date, maxDate: Date, isDragging: boolean): void
  clearTooltip?(): void
}

/**
 * ガントチャートのタスクドラッグ・移動・リサイズ・ドラッグオーバーレイ・外部ドロップを管理するコントローラー
 */
export class TaskDragController implements ReactiveController {
  private host: TaskDragControllerHost

  public draggingTask: DraggingTaskState | null = null
  public draggingTaskIds: string[] = []
  public multiDragDx = 0
  public multiDragDy = 0
  public multiDragSameRow = false
  public dragTargetRowIndex: number | null = null
  public dragOverlayInfo: DragOverlayInfo | null = null
  public dragPreview: DragPreviewState | null = null
  public readonly constraintGuide: ConstraintDragGuideManager

  constructor(host: TaskDragControllerHost) {
    this.host = host
    this.constraintGuide = new ConstraintDragGuideManager(host)
    host.addController(this)
  }

  hostConnected(): void {}
  hostDisconnected(): void {
    this.constraintGuide.destroy()
  }

  public syncConstraintGuideDOM(): void {
    this.constraintGuide.syncDOM()
  }

  private getPreserveWorkingDaysChecker(): ((dayStartMs: number) => boolean) | undefined {
    const preserve = this.host.option?.calendar?.preserveWorkingDaysOnDrag ?? false
    if (!preserve) return undefined
    const opts = this.getAutoScheduleOptions()
    const effectiveMode =
      opts.calendarMode && opts.calendarMode !== 'calendar'
        ? opts.calendarMode
        : opts.isHoliday
          ? 'weekends-holidays'
          : 'weekends'
    return (
      createNonWorkingDayChecker(effectiveMode, opts.isHoliday, opts.nonWorkingDays) ?? undefined
    )
  }

  private getAutoScheduleOptions(): AutoScheduleOptions {
    return {
      mode: this.host.option?.dependency?.scheduleMode,
      respectMovable: this.host.option?.dependency?.respectMovable,
      calendarMode: this.host.option?.calendar?.calendarMode,
      isHoliday: this.host.option?.calendar?.isHoliday,
      nonWorkingDays: this.host.option?.calendar?.nonWorkingDays,
    }
  }

  private applyPreserveWorkingDaysOnMove(
    origStart: Date,
    origEnd: Date,
    movedStart: Date,
    movedEnd: Date,
    task?: GanttTask,
  ): { start: Date; end: Date } {
    if (isMilestoneTask(task) || origEnd.getTime() <= origStart.getTime()) {
      return { start: movedStart, end: movedEnd }
    }
    const preserve = this.host.option?.calendar?.preserveWorkingDaysOnDrag ?? false
    if (!preserve) {
      return { start: movedStart, end: movedEnd }
    }

    const opts = this.getAutoScheduleOptions()
    const effectiveMode =
      opts.calendarMode && opts.calendarMode !== 'calendar'
        ? opts.calendarMode
        : opts.isHoliday
          ? 'weekends-holidays'
          : 'weekends'
    const checker = createNonWorkingDayChecker(
      effectiveMode,
      opts.isHoliday,
      opts.nonWorkingDays,
    )
    if (!checker) {
      return { start: movedStart, end: movedEnd }
    }

    const workingDurationMs = computeWorkingDurationMs(
      origStart.getTime(),
      origEnd.getTime(),
      checker,
    )
    const snappedStartMs = snapToWorkingStartMs(movedStart.getTime(), checker)
    const adjustedEndMs =
      workingDurationMs > 0
        ? addWorkingTimeMs(snappedStartMs, workingDurationMs, checker)
        : snappedStartMs

    return {
      start: new Date(snappedStartMs),
      end: new Date(adjustedEndMs),
    }
  }

  public isMultiDrag(taskId: string): boolean {
    return this.host.selectedTasks.size >= 2 && this.host.selectedTasks.has(taskId)
  }

  /**
   * 選択中の全タスクが同じ行に属しているかを判定する。
   * 同じ行なら縦方向（行間）の移動を許可する。
   */
  public isMultiDragSameRow(): boolean {
    if (this.host.selectedTasks.size < 2) return false
    let commonRowId: string | null = null
    for (const row of this.host.rows) {
      for (const task of row.tasks) {
        if (this.host.selectedTasks.has(task.id)) {
          if (commonRowId === null) {
            commonRowId = row.id
          } else if (commonRowId !== row.id) {
            return false
          }
        }
      }
    }
    return commonRowId !== null
  }

  /**
   * ドラッグ状態を初期化・クリーンアップする
   */
  public cleanupDragState(): void {
    this.draggingTask = null
    this.draggingTaskIds = []
    this.multiDragDx = 0
    this.multiDragDy = 0
    this.multiDragSameRow = false
    this.dragTargetRowIndex = null
    this.constraintGuide.clear()
    if (this.dragOverlayInfo) {
      this.dragOverlayInfo = { ...this.dragOverlayInfo, visible: false }
      this.hideDragOverlay()
    }
    this.host.requestUpdate()
  }

  /**
   * ドラッグオーバーレイを直接DOM操作で更新する。
   * Litの再レンダリングサイクルを回避し、高速描画する。
   */
  public updateDragOverlay(): void {
    if (!this.dragOverlayInfo || this.host.option.showDragInfoOverlay === false) return
    const colors = getThemeColors(this.host.theme, this.host.option.customTheme)
    const dragInfoEl = this.host.shadowRoot?.querySelector('.drag-info-overlay') as HTMLElement
    if (!dragInfoEl) return

    dragInfoEl.classList.toggle('visible', this.dragOverlayInfo.visible)
    const { targetRow } = this.dragOverlayInfo
    const content = this.host.option.customRendering?.dragInfo
      ? this.host.option.customRendering.dragInfo(
          {
            id: this.dragOverlayInfo.id,
            name: this.dragOverlayInfo.name,
            start: this.dragOverlayInfo.start,
            end: this.dragOverlayInfo.end,
          } as GanttTask,
          this.dragOverlayInfo.currentStart,
          this.dragOverlayInfo.currentEnd,
          targetRow,
        )
      : undefined

    if (content) {
      render(content, dragInfoEl)
    } else {
      const locale = this.host.option.locale ?? jaLocale
      const isMonthlyMode = !!this.host.effectivePxPerMonth
      let startLabel: string
      let endLabel: string
      if (isMonthlyMode) {
        const endForDisplay = new Date(this.dragOverlayInfo.currentEnd)
        endForDisplay.setMonth(endForDisplay.getMonth() - 1)
        startLabel = locale.yearMonthFormat(this.dragOverlayInfo.currentStart)
        endLabel = locale.yearMonthFormat(endForDisplay)
      } else {
        startLabel = locale.dateTimeFormat(this.dragOverlayInfo.currentStart)
        endLabel = locale.dateTimeFormat(this.dragOverlayInfo.currentEnd)
      }
      render(
        html`
          <div style="font-weight: bold;">
            ${this.dragOverlayInfo.name || locale.dragOverlay.noTitle}
          </div>
          <div class="drag-info-sub">
            ${this.dragOverlayInfo.currentStart.getTime() === this.dragOverlayInfo.currentEnd.getTime()
              ? startLabel
              : html`${startLabel} - ${endLabel} (${formatDuration(this.dragOverlayInfo.currentStart, this.dragOverlayInfo.currentEnd, this.host.option.locale)})`}
          </div>
          ${targetRow
            ? html`<div class="drag-info-sub" style="margin-top: 4px; border-top: 1px solid ${colors.dragOverlayDivider}; padding-top: 4px; width: 100%;">${(this.host.option.locale ?? jaLocale).dragOverlay.moveTo(targetRow.name)}</div>`
            : ''}
        `,
        dragInfoEl,
      )
    }

    // --- タスクバーに追従するポジショニング ---
    if (this.dragOverlayInfo.barTop !== undefined || this.dragOverlayInfo.clientY !== undefined) {
      const mouseX = this.dragOverlayInfo.clientX ?? 0
      const mouseY = this.dragOverlayInfo.clientY ?? 0
      const hostRect = this.host.getBoundingClientRect()

      // マウスがガントチャートの外にある場合はオーバーレイを非表示
      if (
        this.dragOverlayInfo.clientY !== undefined &&
        (mouseX < hostRect.left || mouseX > hostRect.right ||
        mouseY < hostRect.top || mouseY > hostRect.bottom)
      ) {
        dragInfoEl.classList.remove('visible')
        return
      }

      const overlayWidth = dragInfoEl.offsetWidth || 200
      const overlayHeight = dragInfoEl.offsetHeight || 60
      const gap = 10 // バーとオーバーレイの間隔(px)
      const margin = 8 // ビューポート端からの最小マージン(px)
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight

      const targetX = this.dragOverlayInfo.barX ?? mouseX
      const targetTop = this.dragOverlayInfo.barTop ?? mouseY
      const targetBottom = this.dragOverlayInfo.barBottom ?? mouseY

      // X方向: バーの中心に配置し、画面端でクランプ
      let left = targetX - overlayWidth / 2
      left = Math.max(margin, Math.min(left, viewportWidth - overlayWidth - margin))

      // Y方向: デフォルトはバーの上に表示
      let top = targetTop - overlayHeight - gap

      // 上にはみ出す場合はバーの下に表示
      if (top < margin) {
        top = targetBottom + gap
      }

      // 下にはみ出す場合はクランプ
      if (top + overlayHeight > viewportHeight - margin) {
        top = viewportHeight - overlayHeight - margin
      }

      dragInfoEl.style.left = `${left}px`
      dragInfoEl.style.transform = 'none'
      dragInfoEl.style.top = `${top}px`
      dragInfoEl.style.bottom = 'auto'
    }
  }

  public hideDragOverlay(): void {
    const dragInfoEl = this.host.shadowRoot?.querySelector('.drag-info-overlay') as HTMLElement
    if (dragInfoEl) {
      dragInfoEl.classList.remove('visible')
    }
  }

  private restoreBarDOMPosition(taskId: string, origStart: Date, origEnd: Date): void {
    const rows = this.host.shadowRoot?.querySelectorAll('gantt-row')
    if (!rows) return
    for (const row of rows) {
      const bars = (row as any).shadowRoot?.querySelectorAll('gantt-bar')
      if (!bars) continue
      for (const bar of bars) {
        if ((bar as any).task?.id === taskId) {
          const tg = (bar as any).shadowRoot?.querySelector('.task-group') as HTMLElement | null
          if (tg) {
            const origX = this.host.getDateX(origStart)
            const origW = Math.max(0, this.host.getDateX(origEnd) - origX)
            tg.style.transform = ''
            if (!isMilestoneTask((bar as any).task)) {
              tg.style.left = `${origX}px`
              tg.style.width = `${origW}px`
            }
          }
          ;(bar as any).requestUpdate?.()
          return
        }
      }
    }
  }

  public handleTaskUpdate(e: CustomEvent<TaskUpdateEventDetail & { mode?: GanttTaskMoveMode }>): void {
    e.stopPropagation()
    const { id, start, end, dx, isDragging, mode } = e.detail
    let { dy } = e.detail

    const isMulti = this.isMultiDrag(id)
    const sameRow = isMulti && this.isMultiDragSameRow()

    // 複数選択移動時：異なる行のバーが含まれる場合はdy=0に固定（行移動を無効化）
    // 同じ行のバーのみ選択されている場合は縦移動を許可
    if (isMulti && !sameRow) {
      dy = 0
    }

    let newStart = start
    let newEnd = end

    if (dx !== undefined) {
      const pxPerDay = this.host.effectivePxPerDay
      const pxPerMonth = this.host.effectivePxPerMonth
      const startX = this.host.getDateX(start)
      const endX = this.host.getDateX(end)
      newStart = xToDate(startX + dx, this.host.option.calendar.start, pxPerDay, pxPerMonth)
      newEnd = xToDate(endX + dx, this.host.option.calendar.start, pxPerDay, pxPerMonth)
    }

    // 月単位モードではsnapDurationに関わらず1ヶ月単位でスナップ
    if (this.host.option.calendar.pxPerMonth) {
      if (newStart.getDate() > 15) newStart.setMonth(newStart.getMonth() + 1)
      newStart.setDate(1)
      newStart.setHours(0, 0, 0, 0)
      if (newEnd.getDate() > 15) newEnd.setMonth(newEnd.getMonth() + 1)
      newEnd.setDate(1)
      newEnd.setHours(0, 0, 0, 0)
    } else if (this.host.option.snapDuration && this.host.option.snapDuration >= 43200) {
      if (newStart.getDate() > 15) newStart.setMonth(newStart.getMonth() + 1)
      newStart.setDate(1)
      newStart.setHours(0, 0, 0, 0)
      if (newEnd.getDate() > 15) newEnd.setMonth(newEnd.getMonth() + 1)
      newEnd.setDate(1)
      newEnd.setHours(0, 0, 0, 0)
    }

    let sourceRowIndex = -1
    let taskToMove: GanttTask | undefined
    let taskIndexInSource = -1

    this.host.rows.find((r, index) => {
      const taskI = r.tasks.findIndex((t) => t.id === id)
      if (taskI !== -1) {
        sourceRowIndex = index
        taskToMove = r.tasks[taskI]
        taskIndexInSource = taskI
        return true
      }
      return false
    })

    if (sourceRowIndex === -1 || !taskToMove) return

    if (dx !== undefined) {
      const preserved = this.applyPreserveWorkingDaysOnMove(
        start,
        end,
        newStart,
        newEnd,
        taskToMove,
      )
      newStart = preserved.start
      newEnd = preserved.end
    }

    const { layouts: rowLayouts } = this.host.calculateLayout()
    const sourceRowIndexInDisplay = this.host.displayRows.findIndex((r) => r.id === this.host.rows[sourceRowIndex].id)
    if (sourceRowIndexInDisplay === -1) return

    const dragStartRowTop = rowLayouts[sourceRowIndexInDisplay].top

    const displayRow = this.host.displayRows[sourceRowIndexInDisplay]
    const precomputedTasks = (rowLayouts[sourceRowIndexInDisplay] as any)?.laneResult?.tasksWithLanes
    const tasksWithLanes =
      precomputedTasks &&
      (rowLayouts[sourceRowIndexInDisplay] as any)?.laneResult?.tasksRef === displayRow.tasks
        ? precomputedTasks
        : calculateTaskLanes(displayRow.tasks).tasksWithLanes
    const taskWithLane = tasksWithLanes.find((t: any) => t.id === id)
    const lane = taskWithLane ? taskWithLane.lane : 0
    const barHeight = this.host.effectiveBarHeight
    const barMargin = this.host.option.bar?.margin ?? DEFAULT_BAR_MARGIN

    const taskInitialY = lane * (barHeight + barMargin) + barMargin
    const currentY = dragStartRowTop + taskInitialY + dy + barHeight / 2

    const allowCrossRowMove = this.host.option.enableCrossRowMove !== false
    let targetRowIndex = -1
    if (allowCrossRowMove) {
      let lo = 0
      let hi = rowLayouts.length - 1
      while (lo <= hi) {
        const mid = (lo + hi) >>> 1
        const rowLayout = rowLayouts[mid]
        if (currentY < rowLayout.top) {
          hi = mid - 1
        } else if (currentY >= rowLayout.top + rowLayout.height) {
          lo = mid + 1
        } else {
          targetRowIndex = mid
          break
        }
      }
    } else {
      targetRowIndex = sourceRowIndexInDisplay
    }

    const targetRowId = targetRowIndex !== -1 ? this.host.displayRows[targetRowIndex].id : undefined

    // 外部に通知するイベントに複数選択情報を含める
    const selectedIds = isMulti ? [...this.host.selectedTasks] : undefined

    const eventDetail: TaskUpdateEventDetail = {
      ...e.detail,
      dy,
      start: newStart,
      end: newEnd,
      targetRowId,
      selectedTaskIds: selectedIds,
    }

    if (isDragging) {
      this.host.dispatchEvent(
        new CustomEvent('task-update', {
          detail: eventDetail,
          bubbles: true,
          composed: true,
        }),
      )

      this.host.clearTooltip?.()

      if (e.detail.isOutside || (allowCrossRowMove && targetRowIndex === -1)) {
        // ガントチャート外または行外にあるときは、ドラッグ状態の表示を初期状態（移動なし）に戻す
        const stateChanged =
          this.multiDragDx !== 0 || this.multiDragDy !== 0 || this.dragTargetRowIndex !== null
        this.multiDragDx = 0
        this.multiDragDy = 0
        this.dragTargetRowIndex = null
        this.constraintGuide.clear()
        if (this.dragOverlayInfo?.visible) {
          this.dragOverlayInfo = { ...this.dragOverlayInfo, visible: false }
          this.hideDragOverlay()
        }
        if (stateChanged) {
          this.host.requestUpdate()
        }
        return
      }

      this.constraintGuide.updateFromTaskUpdate(eventDetail)

      // 未来方向へのドラッグ中にカレンダー終端へ近づいた場合の自動期間拡張
      this.host.maybeAutoExtendCalendar?.(newStart, newEnd, true)

      let needsHostUpdate = false

      // draggingTaskの更新は、IDが変わった時やドラッグ開始時のみ行う
      // 座標が変わるたびに更新すると全行の再レンダリングが走ってしまうため
      if (!this.draggingTask || this.draggingTask.id !== id) {
        this.draggingTask = {
          id,
          name: e.detail.name,
          start,
          end,
          currentStart: newStart,
          currentEnd: newEnd,
          mode,
        }

        // 複数選択時はドラッグ中のタスクIDリストを設定
        if (isMulti) {
          this.draggingTaskIds = [...this.host.selectedTasks]
        } else {
          this.draggingTaskIds = []
        }
        needsHostUpdate = true
      }

      // 複数ドラッグ中のdx/dy値は変化時のみ更新（ゴースト表示位置の追従のため）
      if (isMulti) {
        const nextDx = dx ?? 0
        const nextDy = sameRow ? dy : 0
        if (
          this.multiDragDx !== nextDx ||
          this.multiDragDy !== nextDy ||
          this.multiDragSameRow !== sameRow
        ) {
          this.multiDragDx = nextDx
          this.multiDragSameRow = sameRow
          this.multiDragDy = nextDy
          needsHostUpdate = true
        }
      } else if (this.multiDragDx !== 0 || this.multiDragDy !== 0) {
        this.multiDragDx = 0
        this.multiDragDy = 0
        needsHostUpdate = true
      }

      // 複数選択移動時：異なる行のバーが含まれる場合はtargetRowIndexを更新しない
      // 同じ行のバーのみの場合はtargetRowIndexを更新（行移動を有効化）
      if (!isMulti || sameRow) {
        const newDragTargetRowIndex = targetRowIndex >= 0 ? targetRowIndex : null
        if (this.dragTargetRowIndex !== newDragTargetRowIndex) {
          this.dragTargetRowIndex = newDragTargetRowIndex
          needsHostUpdate = true
        }
      }

      // ドラッグオーバーレイ: 複数選択時は件数を表示
      if (isMulti) {
        this.dragOverlayInfo = {
          id,
          name: (this.host.option.locale ?? jaLocale).dragOverlay.movingTasks(this.host.selectedTasks.size),
          start,
          end,
          currentStart: newStart,
          currentEnd: newEnd,
          visible: true,
          clientX: e.detail.x,
          clientY: e.detail.y,
          barX: e.detail.barX,
          barTop: e.detail.barTop,
          barBottom: e.detail.barBottom,
        }
      } else {
        this.dragOverlayInfo = {
          id,
          name: e.detail.name,
          start,
          end,
          currentStart: newStart,
          currentEnd: newEnd,
          targetRow:
            targetRowIndex >= 0 && this.host.displayRows[targetRowIndex]?.id !== this.host.rows[sourceRowIndex]?.id
              ? this.host.displayRows[targetRowIndex]
              : undefined,
          visible: true,
          clientX: e.detail.x,
          clientY: e.detail.y,
          barX: e.detail.barX,
          barTop: e.detail.barTop,
          barBottom: e.detail.barBottom,
        }
      }
      this.updateDragOverlay()
      if (needsHostUpdate) {
        this.host.requestUpdate()
      }
      return
    }

    // ドロップ時の処理
    const droppedMulti = this.draggingTaskIds.length >= 2 || isMulti
    const droppedSameRow = this.draggingTaskIds.length >= 2 ? this.multiDragSameRow : sameRow
    const capturedTaskToMove = taskToMove
    this.cleanupDragState()

    // キャンセル、チャート外、または行が存在しない場所でドロップされた場合は、タスク移動を適用しない
    if (e.detail.isCancel || e.detail.isOutside || (allowCrossRowMove && targetRowIndex === -1)) {
      this.host.dispatchEvent(
        new CustomEvent('task-update', {
          detail: eventDetail,
          bubbles: true,
          composed: true,
        }),
      )
      return
    }

    const isConstraintClampEnabled = this.constraintGuide.isClampEnabled() && mode !== 'copy'
    const isMonthlyMode = Boolean(this.host.option.calendar.pxPerMonth)
    const workingDaysChecker = dx !== undefined ? this.getPreserveWorkingDaysChecker() : undefined
    let effectiveDx = dx
    let wasMultiClamped = false

    const computeShiftedDatesForTask = (
      t: GanttTask,
      deltaPx: number,
    ): { start: Date; end: Date } => {
      const pxPerDay = this.host.effectivePxPerDay
      const pxPerMonth = this.host.effectivePxPerMonth
      const tStartX = this.host.getDateX(t.start)
      const tEndX = this.host.getDateX(t.end)
      const ns = xToDate(tStartX + deltaPx, this.host.option.calendar.start, pxPerDay, pxPerMonth)
      const ne = isMilestoneTask(t)
        ? new Date(ns.getTime())
        : xToDate(tEndX + deltaPx, this.host.option.calendar.start, pxPerDay, pxPerMonth)
      if (this.host.option.calendar.pxPerMonth) {
        if (ns.getDate() > 15) ns.setMonth(ns.getMonth() + 1)
        ns.setDate(1)
        ns.setHours(0, 0, 0, 0)
        if (isMilestoneTask(t)) {
          ne.setTime(ns.getTime())
        } else {
          if (ne.getDate() > 15) ne.setMonth(ne.getMonth() + 1)
          ne.setDate(1)
          ne.setHours(0, 0, 0, 0)
        }
      } else if (this.host.option.snapDuration && this.host.option.snapDuration >= 43200) {
        if (ns.getDate() > 15) ns.setMonth(ns.getMonth() + 1)
        ns.setDate(1)
        ns.setHours(0, 0, 0, 0)
        if (isMilestoneTask(t)) {
          ne.setTime(ns.getTime())
        } else {
          if (ne.getDate() > 15) ne.setMonth(ne.getMonth() + 1)
          ne.setDate(1)
          ne.setHours(0, 0, 0, 0)
        }
      }
      const preserved = this.applyPreserveWorkingDaysOnMove(t.start, t.end, ns, ne, t)
      if (!isConstraintClampEnabled) {
        return preserved
      }
      const clamped = clampMovedTaskDates(t, preserved.start, preserved.end, {
        isMonthly: isMonthlyMode,
        checker: workingDaysChecker,
      })
      return { start: clamped.start, end: clamped.end }
    }

    if (isConstraintClampEnabled) {
      if (droppedMulti && dx !== undefined) {
        let clampedDx = dx
        for (const row of this.host.rows) {
          for (const t of row.tasks) {
            if (!this.host.selectedTasks.has(t.id)) continue
            const constraint = extractTaskConstraint(t)
            if (!constraint) continue
            const origStart = new Date(t.start)
            const origEnd = new Date(t.end)
            if (constraint.type === 'SNET' && dx < 0) {
              const effectiveDate = resolveEffectiveSnetDate(constraint, true, workingDaysChecker)
              const minAllowedDx = Math.min(
                0,
                this.host.getDateX(effectiveDate) - this.host.getDateX(origStart),
              )
              if (clampedDx < minAllowedDx - 0.5) {
                clampedDx = minAllowedDx
                wasMultiClamped = true
              }
            } else if (constraint.type === 'FNLT' && dx > 0) {
              const refEdge = constraint.isMilestone ? origStart : origEnd
              const maxAllowedDx = Math.max(
                0,
                this.host.getDateX(constraint.date) - this.host.getDateX(refEdge),
              )
              if (clampedDx > maxAllowedDx + 0.5) {
                clampedDx = maxAllowedDx
                wasMultiClamped = true
              }
            }
          }
        }
        effectiveDx = clampedDx
        if (wasMultiClamped) {
          const mainShifted = computeShiftedDatesForTask(capturedTaskToMove, effectiveDx)
          newStart = mainShifted.start
          newEnd = mainShifted.end
          eventDetail.dx = effectiveDx
          eventDetail.start = newStart
          eventDetail.end = newEnd

          const targetRow = targetRowIndex !== -1 ? this.host.displayRows[targetRowIndex] : undefined
          const targetRowIdxInRows = targetRow
            ? this.host.rows.findIndex((r) => r.id === targetRow.id)
            : -1
          const multiNeedsRowMove =
            droppedSameRow && targetRowIdxInRows !== -1 && sourceRowIndex !== targetRowIdxInRows
          if (Math.abs(effectiveDx) < 0.5 && !multiNeedsRowMove) {
            this.restoreBarDOMPosition(id, capturedTaskToMove.start, capturedTaskToMove.end)
            this.host.requestUpdate()
            return
          }
        }
      } else {
        const clampResult =
          dx !== undefined
            ? clampMovedTaskDates(capturedTaskToMove, newStart, newEnd, {
                isMonthly: isMonthlyMode,
                checker: workingDaysChecker,
              })
            : clampResizedTaskDates(capturedTaskToMove, newStart, newEnd, {
                isMonthly: isMonthlyMode,
                snapMinutes:
                  this.host.option.snapDuration ??
                  (this.host.option.calendar.showTime ? 60 : 1440),
              })
        if (clampResult.clamped) {
          newStart = clampResult.start
          newEnd = clampResult.end
          eventDetail.start = newStart
          eventDetail.end = newEnd
          const origStartMs = new Date(capturedTaskToMove.start).getTime()
          const origEndMs = new Date(capturedTaskToMove.end).getTime()
          const isSameTargetRow =
            targetRowIndex === -1 ||
            this.host.displayRows[targetRowIndex]?.id === this.host.rows[sourceRowIndex]?.id
          if (
            isSameTargetRow &&
            newStart.getTime() === origStartMs &&
            newEnd.getTime() === origEndMs
          ) {
            this.restoreBarDOMPosition(id, capturedTaskToMove.start, capturedTaskToMove.end)
            this.host.requestUpdate()
            return
          }
        }
      }
    }

    const commitDrop = () => {
      this.host.dispatchEvent(
        new CustomEvent('task-update', {
          detail: eventDetail,
          bubbles: true,
          composed: true,
        }),
      )

      // targetRowIndex は displayRows のインデックスなので、this.host.rows のインデックスに変換
      let targetRowIndexInRows = -1
      if (targetRowIndex !== -1) {
        const targetRow = this.host.displayRows[targetRowIndex]
        targetRowIndexInRows = this.host.rows.findIndex((r) => r.id === targetRow.id)
      }

      const previousRows = this.host.rows

      // 複数バー移動のドロップ処理
      if (droppedMulti && effectiveDx !== undefined) {
        let minDroppedStart = newStart
        let maxDroppedEnd = newEnd

        // 同一行の複数バーが別の行にドロップされた場合の行移動処理
        const needsRowMove = droppedSameRow && targetRowIndexInRows !== -1 && sourceRowIndex !== targetRowIndexInRows

        if (needsRowMove) {
          // 全選択タスクをソース行から取り出してターゲット行に移動
          const newRows = [...this.host.rows]
          const sourceRow = { ...newRows[sourceRowIndex] }
          const targetRow = { ...newRows[targetRowIndexInRows] }
          sourceRow.tasks = [...sourceRow.tasks]
          targetRow.tasks = [...targetRow.tasks]

          const movedTasks: GanttTask[] = []
          sourceRow.tasks = sourceRow.tasks.filter((t) => {
            if (this.host.selectedTasks.has(t.id)) {
              const shifted = computeShiftedDatesForTask(t, effectiveDx)
              if (shifted.start < minDroppedStart) minDroppedStart = shifted.start
              if (shifted.end > maxDroppedEnd) maxDroppedEnd = shifted.end
              movedTasks.push({ ...t, start: shifted.start, end: shifted.end })
              return false
            }
            return true
          })
          targetRow.tasks.push(...movedTasks)
          newRows[sourceRowIndex] = sourceRow
          newRows[targetRowIndexInRows] = targetRow

          if (this.host.option.dependency?.autoSchedule) {
            const scheduleResult = propagateAutoSchedule(
              newRows,
              this.host.selectedTasks,
              this.getAutoScheduleOptions(),
            )
            if (scheduleResult.hasChanges) {
              newRows.splice(0, newRows.length, ...scheduleResult.rows)
            }
          }

          this.host.maybeAutoExtendCalendar?.(minDroppedStart, maxDroppedEnd, false)

          requestAnimationFrame(() => {
            const historyLocale = getHistoryLocale(this.host.option.locale)
            this.host.applyRowsChangeWithCommand(previousRows, newRows, {
              type: 'task-move',
              description: historyLocale.taskMoveMultiple(this.host.selectedTasks.size),
            })
            this.host.pluginManager?.executeAfterTaskUpdate(eventDetail)
          })
        } else {
          // 同じ行内での水平移動のみ
          let hasAnyActualDiff = false
          let newRows = this.host.rows.map((row) => {
            const hasSelectedTask = row.tasks.some((t) => this.host.selectedTasks.has(t.id))
            if (!hasSelectedTask) return row

            return {
              ...row,
              tasks: row.tasks.map((t) => {
                if (!this.host.selectedTasks.has(t.id)) return t
                const shifted = computeShiftedDatesForTask(t, effectiveDx)
                if (
                  shifted.start.getTime() !== new Date(t.start).getTime() ||
                  shifted.end.getTime() !== new Date(t.end).getTime()
                ) {
                  hasAnyActualDiff = true
                }
                if (shifted.start < minDroppedStart) minDroppedStart = shifted.start
                if (shifted.end > maxDroppedEnd) maxDroppedEnd = shifted.end
                return {
                  ...t,
                  start: shifted.start,
                  end: shifted.end,
                }
              }),
            }
          })

          if (wasMultiClamped && !hasAnyActualDiff) {
            this.restoreBarDOMPosition(id, capturedTaskToMove.start, capturedTaskToMove.end)
            this.host.requestUpdate()
            return
          }

          if (this.host.option.dependency?.autoSchedule) {
            const scheduleResult = propagateAutoSchedule(
              newRows,
              this.host.selectedTasks,
              this.getAutoScheduleOptions(),
            )
            if (scheduleResult.hasChanges) {
              newRows = scheduleResult.rows
            }
          }

          this.host.maybeAutoExtendCalendar?.(minDroppedStart, maxDroppedEnd, false)

          // 月単位モードは重いので rAF で rows 更新を次フレームに遅延させる
          requestAnimationFrame(() => {
            const historyLocale = getHistoryLocale(this.host.option.locale)
            this.host.applyRowsChangeWithCommand(previousRows, newRows, {
              type: 'task-move',
              description: historyLocale.taskMoveMultiple(this.host.selectedTasks.size),
            })
            this.host.pluginManager?.executeAfterTaskUpdate(eventDetail)
          })
        }
        return
      }

      this.host.maybeAutoExtendCalendar?.(newStart, newEnd, false)

      if (mode === 'copy') {
        if (targetRowIndexInRows !== -1) {
          const newRows = [...this.host.rows]
          const targetRow = { ...newRows[targetRowIndexInRows] }
          targetRow.tasks = [...targetRow.tasks]

          // 新しいIDを生成
          const newId = `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

          const newTask = {
            ...capturedTaskToMove,
            id: newId,
            start: newStart,
            end: newEnd,
            dependencies: [],
          }

          targetRow.tasks.push(newTask)
          newRows[targetRowIndexInRows] = targetRow

          requestAnimationFrame(() => {
            const historyLocale = getHistoryLocale(this.host.option.locale)
            this.host.applyRowsChangeWithCommand(previousRows, newRows, {
              type: 'custom',
              description: historyLocale.taskCopy,
            })
            this.host.pluginManager?.executeAfterTaskUpdate(eventDetail)
          })
        }
      } else {
        let newRows = [...this.host.rows]
        const sourceRow = { ...newRows[sourceRowIndex] }
        sourceRow.tasks = [...sourceRow.tasks]
        newRows[sourceRowIndex] = sourceRow

        if (targetRowIndexInRows !== -1 && sourceRowIndex !== targetRowIndexInRows) {
          const targetRow = { ...newRows[targetRowIndexInRows] }
          targetRow.tasks = [...targetRow.tasks]
          newRows[targetRowIndexInRows] = targetRow

          const [movedTask] = sourceRow.tasks.splice(taskIndexInSource, 1)
          targetRow.tasks.push({ ...movedTask, start: newStart, end: newEnd })
        } else {
          sourceRow.tasks[taskIndexInSource] = {
            ...capturedTaskToMove,
            start: newStart,
            end: newEnd,
          }
        }

        if (this.host.option.dependency?.autoSchedule) {
          const scheduleResult = propagateAutoSchedule(
            newRows,
            [id],
            this.getAutoScheduleOptions(),
          )
          if (scheduleResult.hasChanges) {
            newRows = scheduleResult.rows
          }
        }

        const isResize = dx === undefined
        requestAnimationFrame(() => {
          const historyLocale = getHistoryLocale(this.host.option.locale)
          this.host.applyRowsChangeWithCommand(previousRows, newRows, {
            type: isResize ? 'task-resize' : 'task-move',
            description: isResize ? historyLocale.taskResize : historyLocale.taskMove,
          })
          this.host.pluginManager?.executeAfterTaskUpdate(eventDetail)
        })
      }
    }

    if (this.host.pluginManager) {
      this.host.pluginManager.runBeforeHook(
        'beforeTaskUpdate',
        eventDetail,
        commitDrop,
        () => {
          this.restoreBarDOMPosition(id, capturedTaskToMove.start, capturedTaskToMove.end)
          this.host.requestUpdate()
        },
      )
    } else {
      commitDrop()
    }
  }


  public handleExternalTaskDrop(e: DragEvent, taskJson: string): void {
    try {
      const parsed = JSON.parse(taskJson)

      if (
        !parsed ||
        typeof parsed !== 'object' ||
        typeof parsed.id !== 'string' ||
        typeof parsed.name !== 'string' ||
        !parsed.start ||
        !parsed.end
      ) {
        console.warn('Invalid dropped task data: missing required fields (id, name, start, end)')
        return
      }

      const start = new Date(parsed.start)
      const end = new Date(parsed.end)
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        console.warn('Invalid dropped task data: start or end is not a valid date')
        return
      }

      const task: GanttTask = { ...parsed, start, end }
      const container = this.host.shadowRoot?.querySelector('.scroll-container') as HTMLElement
      if (!container) return

      const rect = container.getBoundingClientRect()
      const scrollLeft = container.scrollLeft
      const scrollTop = container.scrollTop
      const labelWidth = this.host.currentRowHeaderWidth

      // X座標 -> 日時
      const x = e.clientX - rect.left + scrollLeft - labelWidth
      const pxPerDay = this.host.effectivePxPerDay
      const pxPerMonth = this.host.effectivePxPerMonth
      const dropDate = xToDate(x, this.host.option.calendar.start, pxPerDay, pxPerMonth)

      // Y座標 -> 行
      const yInRows = e.clientY - rect.top + scrollTop - this.host.calendarHeight

      const { layouts } = this.host.calculateLayout()
      let targetRowId: string | undefined

      for (let i = 0; i < layouts.length; i++) {
        const layout = layouts[i]
        if (yInRows >= layout.top && yInRows < layout.top + layout.height) {
          targetRowId = this.host.displayRows[i].id
          break
        }
      }

      if (targetRowId) {
        this.host.dispatchEvent(
          new CustomEvent('task-drop', {
            detail: { task, dropDate, targetRowId },
            bubbles: true,
            composed: true,
          }),
        )
      }
    } catch {
      console.warn('Failed to parse dropped task JSON')
    }
  }

}
