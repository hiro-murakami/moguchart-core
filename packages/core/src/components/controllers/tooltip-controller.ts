import type { ReactiveController, ReactiveControllerHost } from 'lit'
import { html, render } from 'lit'
import { countWorkingDays } from '../../core/auto-schedule.js'
import { jaLocale } from '../../core/i18n.js'
import type {
  BarHoverEventDetail,
  GanttChartOption,
  ProgressLinePoint,
  TaskFloatInfo,
} from '../../core/types.js'
import { calculateTaskDelay, calculateTaskDeadline, isMilestoneTask } from '../../core/utils.js'
import { extractTaskConstraint, formatConstraintDateLabel } from './constraint-drag-guide.js'

export type TooltipState = BarHoverEventDetail & {
  visible: boolean
  below?: boolean
  interactive?: boolean
  progressLinePoint?: {
    lineLabel?: string
    baseDate: Date
    point: ProgressLinePoint
  }
  holiday?: {
    name: string
    date: Date
  }
}

export interface TooltipControllerHost extends ReactiveControllerHost, HTMLElement {
  option: GanttChartOption
  theme?: 'light' | 'dark'
  isExporting?: boolean
  draggingTask: any
  getTaskFloat?: (taskId: string) => TaskFloatInfo | null
}

export class TooltipController implements ReactiveController {
  private host: TooltipControllerHost

  public tooltip: TooltipState | null = null
  private hoverTimer: number | undefined
  private hideTimer: number | undefined
  private _pendingHoverDetail: (BarHoverEventDetail & { clientX?: number }) | null = null
  private _isPointerOverBar = false
  private _isPointerOverTooltip = false
  private _resizeObserver: ResizeObserver | null = null
  private _observedTooltipEl: HTMLElement | null = null
  private _lastRenderedTooltipRef: TooltipState | null = null
  private _lastRenderedOptionRef: GanttChartOption | null = null
  private _lastRenderedTheme: 'light' | 'dark' | undefined = undefined

  constructor(host: TooltipControllerHost) {
    this.host = host
    host.addController(this)
  }

  hostConnected(): void {}

  hostDisconnected(): void {
    this.cleanup()
  }

  private clearHideTimer(): void {
    if (this.hideTimer !== undefined) {
      window.clearTimeout(this.hideTimer)
      this.hideTimer = undefined
    }
  }

  private disconnectResizeObserver(): void {
    if (this._resizeObserver) {
      this._resizeObserver.disconnect()
      this._resizeObserver = null
      this._observedTooltipEl = null
    }
  }

  public cleanup(): void {
    if (this.hoverTimer !== undefined) {
      window.clearTimeout(this.hoverTimer)
      this.hoverTimer = undefined
    }
    this.clearHideTimer()
    this.disconnectResizeObserver()
    this._pendingHoverDetail = null
    this._isPointerOverBar = false
    this._isPointerOverTooltip = false
  }

  private isTooltipEnabled(): boolean {
    if (this.host.option.tooltip?.enabled !== undefined) {
      return this.host.option.tooltip.enabled
    }
    return this.host.option.showTooltip !== false
  }

  private getTooltipDelay(): number {
    if (typeof this.host.option.tooltip?.delay === 'number') {
      return this.host.option.tooltip.delay
    }
    return this.host.option.tooltipDelay ?? 500
  }

  private getTooltipPositionMode(): 'bar-center' | 'cursor' {
    return this.host.option.tooltip?.position ?? 'bar-center'
  }

  private getViewportMargin(): number {
    return this.host.option.tooltip?.viewportMargin ?? 6
  }

  private getHideDelay(): number {
    return this.host.option.tooltip?.hideDelay ?? 200
  }

  private isTaskInteractive(task: BarHoverEventDetail['task']): boolean {
    const interactive = this.host.option.tooltip?.interactive
    if (typeof interactive === 'function') {
      return Boolean(interactive(task))
    }
    return interactive === true
  }

  private clampCenterX(desiredX: number, tooltipWidth: number): number {
    const margin = this.getViewportMargin()
    if (!Number.isFinite(desiredX) || !Number.isFinite(tooltipWidth) || tooltipWidth <= 0) {
      return desiredX
    }
    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1024
    const minCenterX = margin + tooltipWidth / 2
    const maxCenterX = viewportWidth - margin - tooltipWidth / 2
    if (minCenterX > maxCenterX) {
      return viewportWidth / 2
    }
    return Math.min(Math.max(desiredX, minCenterX), maxCenterX)
  }

  private applyClampedLeft(tooltipEl: HTMLElement, desiredX: number): void {
    const width = tooltipEl.getBoundingClientRect().width
    if (width <= 0) {
      tooltipEl.style.left = `${desiredX}px`
      return
    }
    const clampedX = this.clampCenterX(desiredX, width)
    tooltipEl.style.left = `${clampedX}px`
  }

  private ensureResizeObserver(tooltipEl: HTMLElement): void {
    if (typeof ResizeObserver === 'undefined') return
    if (this._observedTooltipEl === tooltipEl && this._resizeObserver) return
    this.disconnectResizeObserver()
    this._observedTooltipEl = tooltipEl
    this._resizeObserver = new ResizeObserver(() => {
      if (this.tooltip?.visible) {
        this.applyClampedLeft(tooltipEl, this.tooltip.x)
      }
    })
    this._resizeObserver.observe(tooltipEl)
  }

  public handleBarMouseEnter(detail: BarHoverEventDetail & { clientX?: number }): void {
    // ドラッグ中、またはツールチップ無効の場合は表示しない
    if (this.host.draggingTask || !this.isTooltipEnabled()) {
      return
    }
    this.clearHideTimer()
    if (this.hoverTimer !== undefined) {
      window.clearTimeout(this.hoverTimer)
      this.hoverTimer = undefined
    }
    this._isPointerOverBar = true

    const useCursor = this.getTooltipPositionMode() === 'cursor'
    const initialX =
      useCursor && typeof detail.clientX === 'number' && Number.isFinite(detail.clientX)
        ? detail.clientX
        : detail.x
    const resolvedDetail: BarHoverEventDetail & { clientX?: number } = {
      ...detail,
      x: initialX,
    }
    this._pendingHoverDetail = resolvedDetail
    const interactive = this.isTaskInteractive(detail.task)

    const delay = this.getTooltipDelay()
    if (delay > 0) {
      this.hoverTimer = window.setTimeout(() => {
        this.hoverTimer = undefined
        const current = this._pendingHoverDetail ?? resolvedDetail
        this.tooltip = { ...current, visible: true, below: false, interactive }
        this.host.requestUpdate()
      }, delay)
    } else {
      this.tooltip = { ...resolvedDetail, visible: true, below: false, interactive }
      this.host.requestUpdate()
    }
  }

  public handleBarMouseMove(detail: { task: BarHoverEventDetail['task']; clientX: number }): void {
    if (this.getTooltipPositionMode() !== 'cursor') return
    if (!Number.isFinite(detail.clientX)) return

    if (this._pendingHoverDetail && this._pendingHoverDetail.task?.id === detail.task?.id) {
      this._pendingHoverDetail = {
        ...this._pendingHoverDetail,
        x: detail.clientX,
        clientX: detail.clientX,
      }
    }

    // インタラクティブ時は表示後ロックしてクリック操作を安定させる
    if (
      this.tooltip?.visible &&
      !this.tooltip.interactive &&
      !this.tooltip.progressLinePoint &&
      !this.tooltip.holiday &&
      this.tooltip.task?.id === detail.task?.id
    ) {
      this.tooltip.x = detail.clientX
      const tooltipEl = this.host.shadowRoot?.querySelector('.tooltip') as HTMLElement | null
      if (tooltipEl) {
        this.applyClampedLeft(tooltipEl, detail.clientX)
      }
    }
  }

  public handleBarMouseLeave(): void {
    this._isPointerOverBar = false
    this._pendingHoverDetail = null
    if (this.hoverTimer !== undefined) {
      window.clearTimeout(this.hoverTimer)
      this.hoverTimer = undefined
    }
    if (this.tooltip?.visible) {
      if (this.tooltip.interactive) {
        this.scheduleInteractiveHide()
      } else {
        this.tooltip = { ...this.tooltip, visible: false }
        this.host.requestUpdate()
      }
    }
  }

  public handleTooltipMouseEnter = (): void => {
    if (!this.tooltip?.interactive) return
    this._isPointerOverTooltip = true
    this.clearHideTimer()
  }

  public handleTooltipMouseLeave = (): void => {
    this._isPointerOverTooltip = false
    if (!this._isPointerOverBar && this.tooltip?.visible && this.tooltip.interactive) {
      this.scheduleInteractiveHide()
    }
  }

  private scheduleInteractiveHide(): void {
    this.clearHideTimer()
    const hideDelay = this.getHideDelay()
    if (hideDelay <= 0) {
      if (!this._isPointerOverBar && !this._isPointerOverTooltip && this.tooltip?.visible) {
        this.tooltip = { ...this.tooltip, visible: false }
        this.host.requestUpdate()
      }
      return
    }
    this.hideTimer = window.setTimeout(() => {
      this.hideTimer = undefined
      if (!this._isPointerOverBar && !this._isPointerOverTooltip && this.tooltip?.visible) {
        this.tooltip = { ...this.tooltip, visible: false }
        this.host.requestUpdate()
      }
    }, hideDelay)
  }

  public handleHolidayMouseEnter(detail: {
    name: string
    date: Date
    x: number
    y: number
    bottom: number
  }): void {
    if (
      this.host.draggingTask ||
      !this.isTooltipEnabled() ||
      this.host.option.tooltip?.showHolidayTooltip === false
    ) {
      return
    }
    this.clearHideTimer()
    if (this.hoverTimer !== undefined) {
      window.clearTimeout(this.hoverTimer)
      this.hoverTimer = undefined
    }
    this.tooltip = {
      task: {
        id: `holiday-${detail.date.toISOString()}`,
        name: detail.name,
        start: detail.date,
        end: detail.date,
      },
      x: detail.x,
      y: detail.y,
      barBottom: detail.bottom,
      visible: true,
      below: true,
      interactive: false,
      holiday: {
        name: detail.name,
        date: detail.date,
      },
    }
    this.host.requestUpdate()
  }

  public handleHolidayMouseLeave(): void {
    if (this.tooltip?.holiday && this.tooltip.visible) {
      this.tooltip = { ...this.tooltip, visible: false }
      this.host.requestUpdate()
    }
  }

  public handleProgressLinePointEnter(detail: {
    x: number
    y: number
    lineLabel?: string
    baseDate: Date
    point: ProgressLinePoint
  }): void {
    if (
      this.host.draggingTask ||
      !this.isTooltipEnabled() ||
      this.host.option.progressLine?.showTooltip === false
    ) {
      return
    }
    this.clearHideTimer()
    if (this.hoverTimer !== undefined) {
      window.clearTimeout(this.hoverTimer)
      this.hoverTimer = undefined
    }
    this.tooltip = {
      task: {
        id: detail.point.taskId ?? detail.point.rowId,
        name: detail.point.taskName,
        start: detail.point.progressDate,
        end: detail.point.progressDate,
        progress: detail.point.progress,
      },
      x: detail.x,
      y: detail.y - 8,
      barBottom: detail.y + 10,
      visible: true,
      below: false,
      interactive: false,
      progressLinePoint: {
        lineLabel: detail.lineLabel,
        baseDate: detail.baseDate,
        point: detail.point,
      },
    }
    this.host.requestUpdate()
  }

  public handleProgressLinePointLeave(): void {
    this.handleBarMouseLeave()
  }

  public hideTooltip(): void {
    this._isPointerOverBar = false
    this._isPointerOverTooltip = false
    this._pendingHoverDetail = null
    this.clearHideTimer()
    if (this.hoverTimer !== undefined) {
      window.clearTimeout(this.hoverTimer)
      this.hoverTimer = undefined
    }
    if (this.tooltip?.visible) {
      this.tooltip = { ...this.tooltip, visible: false }
      this.host.requestUpdate()
    }
  }

  public clearTooltip(): void {
    this._isPointerOverBar = false
    this._isPointerOverTooltip = false
    this._pendingHoverDetail = null
    this.clearHideTimer()
    this.disconnectResizeObserver()
    if (this.hoverTimer !== undefined) {
      window.clearTimeout(this.hoverTimer)
      this.hoverTimer = undefined
    }
    if (this.tooltip) {
      this.tooltip = null
      this.host.requestUpdate()
    }
  }

  /**
   * updated() ライフサイクルで呼び出されるツールチップDOM描画と位置調整
   */
  public updateTooltipDOM(): void {
    if (!this.tooltip || !this.tooltip.visible) {
      this._lastRenderedTooltipRef = null
      return
    }
    if (
      this._lastRenderedTooltipRef === this.tooltip &&
      this._lastRenderedOptionRef === this.host.option &&
      this._lastRenderedTheme === this.host.theme
    ) {
      return
    }

    const tooltipEl = this.host.shadowRoot?.querySelector('.tooltip') as HTMLElement | null
    if (!tooltipEl) return
    this._lastRenderedTooltipRef = this.tooltip
    this._lastRenderedOptionRef = this.host.option
    this._lastRenderedTheme = this.host.theme

    // ライトテーマは暗いツールチップ背景、ダークテーマは明るいツールチップ背景
    const isLightTooltipBg = this.host.theme === 'dark'
    const secondaryTextColor = isLightTooltipBg ? '#475569' : '#cbd5e1'
    const mutedTextColor = isLightTooltipBg ? '#64748b' : '#94a3b8'
    const constraintTextColor = isLightTooltipBg ? '#2563eb' : '#93c5fd'
    const dividerBorderColor = isLightTooltipBg ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.1)'
    const positiveColor = isLightTooltipBg ? '#059669' : '#10b981'
    const negativeColor = isLightTooltipBg ? '#dc2626' : '#ef4444'
    const criticalFloatColor = isLightTooltipBg ? '#b45309' : '#fbbf24'

    if (this.tooltip.holiday) {
      const locale = this.host.option.locale ?? jaLocale
      render(
        html`
          <div style="font-weight: bold;">${this.tooltip.holiday.name}</div>
          <div class="tooltip-row">${locale.dateFormat(this.tooltip.holiday.date)}</div>
        `,
        tooltipEl,
      )
    } else if (this.tooltip.progressLinePoint) {
      const { lineLabel, point } = this.tooltip.progressLinePoint
      const locale = this.host.option.locale ?? jaLocale
      const effDays = point.varianceWorkingDays ?? point.varianceDays
      const absDays = Math.abs(effDays)
      let statusText = ''
      let statusColor = mutedTextColor
      if (point.status === 'behind') {
        statusText = locale.tooltip.progressLineBehind
          ? locale.tooltip.progressLineBehind(absDays)
          : `基準日比 -${absDays}日遅れ`
        statusColor = this.host.option.progressLine?.behindColor ?? (isLightTooltipBg ? '#dc2626' : '#f87171')
      } else if (point.status === 'ahead') {
        statusText = locale.tooltip.progressLineAhead
          ? locale.tooltip.progressLineAhead(absDays)
          : `基準日比 +${absDays}日先行`
        statusColor = this.host.option.progressLine?.aheadColor ?? (isLightTooltipBg ? '#15803d' : '#4ade80')
      } else {
        statusText = locale.tooltip.progressLineOnTrack ?? '予定通り'
      }
      const progressText = locale.tooltip.progress
        ? locale.tooltip.progress(Math.round(point.progress))
        : `進捗: ${Math.round(point.progress)}%`

      render(
        html`
          <div style="font-weight: bold;">
            ${point.taskName}${lineLabel ? ` (${lineLabel})` : ''}
          </div>
          <div class="tooltip-row">${progressText}</div>
          <div class="tooltip-row" style="color: ${statusColor}; font-weight: 600;">
            ${statusText}
          </div>
        `,
        tooltipEl,
      )
    } else {
    const content = this.host.option.customRendering?.tooltip
      ? this.host.option.customRendering.tooltip(this.tooltip.task, {
          isExporting: Boolean(this.host.isExporting),
          theme: this.host.theme ?? 'light',
          option: this.host.option,
        })
      : undefined

    if (content) {
      if (typeof content === 'string') {
        tooltipEl.textContent = content
      } else {
        render(content, tooltipEl)
      }
    } else {
      const locale = this.host.option.locale ?? jaLocale
      const isMonthlyMode = !!this.host.option.calendar.pxPerMonth
      const isMilestone = isMilestoneTask(this.tooltip.task)
      const duration = isMilestone
        ? 0
        : Math.round(
            (this.tooltip.task.end.getTime() - this.tooltip.task.start.getTime()) / (1000 * 60 * 60 * 24),
          )
      const hasProgress =
        !isMilestone &&
        typeof this.tooltip.task.progress === 'number' &&
        !Number.isNaN(this.tooltip.task.progress)
      const progressRow = hasProgress
        ? html`<div class="tooltip-row">
            ${locale.tooltip.progress
              ? locale.tooltip.progress(Math.round(this.tooltip.task.progress!))
              : `進捗: ${Math.round(this.tooltip.task.progress!)}%`}
          </div>`
        : ''

      const baseline = this.tooltip.task.baseline
      const hasBaseline = !!baseline && !!baseline.start && !!baseline.end && this.host.option.baseline?.showTooltip !== false
      let baselineRow: any = ''

      if (hasBaseline) {
        const { isDelayed, delayDays, isAhead, aheadDays } = calculateTaskDelay(this.tooltip.task)
        const bDuration = Math.round((baseline!.end.getTime() - baseline!.start.getTime()) / (1000 * 60 * 60 * 24))

        let bStartStr = ''
        let bEndStr = ''
        if (isMonthlyMode) {
          const bEndForDisplay = new Date(baseline!.end)
          bEndForDisplay.setMonth(bEndForDisplay.getMonth() - 1)
          bStartStr = locale.yearMonthFormat(baseline!.start)
          bEndStr = locale.yearMonthFormat(bEndForDisplay)
        } else {
          const bEndForDisplay = new Date(baseline!.end)
          const isHourlyMode = !!this.host.option.calendar.showTime
          if (
            !isHourlyMode &&
            baseline!.start.getTime() < baseline!.end.getTime() &&
            bEndForDisplay.getHours() === 0 &&
            bEndForDisplay.getMinutes() === 0
          ) {
            bEndForDisplay.setDate(bEndForDisplay.getDate() - 1)
          }
          bStartStr = locale.dateFormat(baseline!.start)
          bEndStr = locale.dateFormat(bEndForDisplay)
        }

        const baselineText = locale.tooltip.baseline
          ? locale.tooltip.baseline(bStartStr, bEndStr, bDuration)
          : `計画: ${bStartStr} - ${bEndStr} (${bDuration}日)`

        let statusText = ''
        let statusColor = mutedTextColor
        if (isDelayed) {
          statusText = locale.tooltip.delay ? locale.tooltip.delay(delayDays) : `+${delayDays}日遅れ`
          statusColor = this.host.option.baseline?.delayColor ?? negativeColor
        } else if (isAhead) {
          statusText = locale.tooltip.ahead ? locale.tooltip.ahead(aheadDays) : `-${aheadDays}日前倒し`
          statusColor = positiveColor
        } else {
          statusText = locale.tooltip.onSchedule ?? '計画通り'
          statusColor = mutedTextColor
        }

        baselineRow = html`
          <div class="tooltip-row" style="color: ${mutedTextColor}; font-size: 11px; margin-top: 3px; border-top: 1px solid ${dividerBorderColor}; padding-top: 3px;">
            ${baselineText}
            <span style="color: ${statusColor}; font-weight: 600; margin-left: 4px;">(${statusText})</span>
          </div>
        `
      }

      const deadline = this.tooltip.task.deadline
      const hasDeadline =
        this.tooltip.task.type !== 'summary' &&
        !!deadline &&
        !isNaN(new Date(deadline).getTime()) &&
        this.host.option.deadline?.enabled !== false &&
        this.host.option.deadline?.showTooltip !== false
      let deadlineRow: any = ''

      if (hasDeadline) {
        const { isOverdue, overdueDays, remainingDays } = calculateTaskDeadline(this.tooltip.task)
        const dForDisplay = new Date(deadline!)
        let dStr = ''
        if (isMonthlyMode) {
          if (!isMilestone) {
            dForDisplay.setMonth(dForDisplay.getMonth() - 1)
          }
          dStr = locale.yearMonthFormat(dForDisplay)
        } else {
          const isHourlyMode = !!this.host.option.calendar.showTime
          if (
            !isHourlyMode &&
            !isMilestone &&
            dForDisplay.getHours() === 0 &&
            dForDisplay.getMinutes() === 0
          ) {
            dForDisplay.setDate(dForDisplay.getDate() - 1)
          }
          dStr = isHourlyMode ? locale.dateTimeFormat(dForDisplay) : locale.dateFormat(dForDisplay)
        }

        const deadlineText = locale.tooltip.deadline
          ? locale.tooltip.deadline(dStr)
          : `期限: ${dStr}`

        let statusText = ''
        let statusColor = '#f59e0b'
        if (isOverdue) {
          statusText = locale.tooltip.overdue
            ? locale.tooltip.overdue(overdueDays)
            : `期限超過 +${overdueDays}日`
          statusColor = this.host.option.deadline?.overdueColor ?? negativeColor
        } else if (remainingDays > 0) {
          statusText = locale.tooltip.deadlineRemaining
            ? locale.tooltip.deadlineRemaining(remainingDays)
            : `残り${remainingDays}日`
          statusColor = positiveColor
        } else {
          statusText = locale.tooltip.deadlineOnTime ?? '期限内'
          statusColor = positiveColor
        }

        deadlineRow = html`
          <div class="tooltip-row" style="color: ${secondaryTextColor}; font-size: 11px; margin-top: 3px; border-top: 1px solid ${dividerBorderColor}; padding-top: 3px;">
            ${deadlineText}
            <span style="color: ${statusColor}; font-weight: 600; margin-left: 4px;">(${statusText})</span>
          </div>
        `
      }

      const constraintInfo =
        this.host.option.constraint?.enabled !== false &&
        this.host.option.constraint?.showTooltip !== false
          ? extractTaskConstraint(this.tooltip.task)
          : null
      let constraintRow: any = ''

      if (constraintInfo) {
        const cDateStr = formatConstraintDateLabel(
          constraintInfo.date,
          constraintInfo.type,
          constraintInfo.isMilestone,
          this.host.option,
        )
        const cText =
          constraintInfo.type === 'SNET'
            ? locale.tooltip.constraintSnet
              ? locale.tooltip.constraintSnet(cDateStr)
              : `制約: ${cDateStr} 以降に開始 (SNET)`
            : locale.tooltip.constraintFnlt
              ? locale.tooltip.constraintFnlt(cDateStr)
              : `制約: ${cDateStr} までに終了 (FNLT)`
        constraintRow = html`
          <div class="tooltip-row" style="color: ${constraintTextColor}; font-size: 11px; margin-top: 3px; border-top: 1px solid ${dividerBorderColor}; padding-top: 3px;">
            ${cText}
          </div>
        `
      }

      const taskFloatInfo =
        this.tooltip.task.type !== 'summary' &&
        this.host.option.float?.enabled === true &&
        this.host.option.float?.showTooltip !== false &&
        this.host.getTaskFloat
          ? this.host.getTaskFloat(this.tooltip.task.id)
          : null
      let floatRow: any = ''

      if (taskFloatInfo) {
        const tfDays = taskFloatInfo.totalFloatWorkingDays ?? taskFloatInfo.totalFloatDays
        const ffDays = taskFloatInfo.freeFloatWorkingDays ?? taskFloatInfo.freeFloatDays
        const floatText = locale.tooltip.floatSummary
          ? locale.tooltip.floatSummary(tfDays, ffDays)
          : `余裕: 全${tfDays}日 / 自由${ffDays}日`
        const floatColor = taskFloatInfo.isNegative
          ? (this.host.option.float?.negativeFloatColor ?? negativeColor)
          : taskFloatInfo.isCritical
            ? criticalFloatColor
            : secondaryTextColor
        floatRow = html`
          <div class="tooltip-row" style="color: ${floatColor}; font-size: 11px; margin-top: 3px; border-top: 1px solid ${dividerBorderColor}; padding-top: 3px;">
            ${floatText}
          </div>
        `
      }

      if (isMonthlyMode) {
        const endForDisplay = new Date(this.tooltip.task.end)
        if (!isMilestone) {
          endForDisplay.setMonth(endForDisplay.getMonth() - 1)
        }
        render(
          html`
            <div style="font-weight: bold;">${this.tooltip.task.name}</div>
            <div class="tooltip-row">
              ${isMilestone
                ? locale.yearMonthFormat(this.tooltip.task.start)
                : `${locale.yearMonthFormat(this.tooltip.task.start)} - ${locale.yearMonthFormat(endForDisplay)}`}
            </div>
            ${isMilestone ? '' : html`<div class="tooltip-row">${locale.tooltip.duration(duration)}</div>`}
            ${progressRow}
            ${baselineRow}
            ${deadlineRow}
            ${constraintRow}
            ${floatRow}
          `,
          tooltipEl,
        )
      } else {
        const isHourlyMode = !!this.host.option.calendar.showTime
        const endForDisplay = new Date(this.tooltip.task.end)
        if (
          !isHourlyMode &&
          !isMilestone &&
          this.tooltip.task.start.getTime() < this.tooltip.task.end.getTime() &&
          endForDisplay.getHours() === 0 &&
          endForDisplay.getMinutes() === 0
        ) {
          endForDisplay.setDate(endForDisplay.getDate() - 1)
        }

        const calendarMode = this.host.option.calendar?.calendarMode
        let durationText = locale.tooltip.duration(duration)
        if (
          !isHourlyMode &&
          !isMilestone &&
          (calendarMode === 'weekends' || calendarMode === 'weekends-holidays')
        ) {
          const workingDaysCount = countWorkingDays(
            this.tooltip.task.start,
            this.tooltip.task.end,
            {
              calendarMode,
              isHoliday: this.host.option.calendar?.isHoliday,
              nonWorkingDays: this.host.option.calendar?.nonWorkingDays,
            },
          )
          durationText = locale.tooltip.workingDays
            ? locale.tooltip.workingDays(duration, workingDaysCount)
            : `${locale.tooltip.duration(duration)} (稼働${workingDaysCount}日)`
        }

        render(
          html`
            <div style="font-weight: bold;">${this.tooltip.task.name}</div>
            <div class="tooltip-row">
              ${isMilestone
                ? locale.dateFormat(this.tooltip.task.start)
                : `${locale.dateFormat(this.tooltip.task.start)} - ${locale.dateFormat(endForDisplay)}`}
            </div>
            ${isMilestone ? '' : html`<div class="tooltip-row">${durationText}</div>`}
            ${progressRow}
            ${baselineRow}
            ${deadlineRow}
            ${constraintRow}
            ${floatRow}
          `,
          tooltipEl,
        )
      }
    }
    }

    // 画面端はみ出し調整
    const margin = this.getViewportMargin()
    const elRect = tooltipEl.getBoundingClientRect()

    if (!this.tooltip.below && elRect.top < margin) {
      this.tooltip = { ...this.tooltip, below: true }
      this.host.requestUpdate()
      return
    }

    if (this.tooltip.interactive) {
      this.ensureResizeObserver(tooltipEl)
    } else {
      this.disconnectResizeObserver()
    }

    const clampedX = this.clampCenterX(this.tooltip.x, elRect.width)
    if (clampedX !== this.tooltip.x) {
      tooltipEl.style.left = `${clampedX}px`
    }
  }
}
