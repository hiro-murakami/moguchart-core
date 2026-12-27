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
  progressLinePoint?: {
    lineLabel?: string
    baseDate: Date
    point: ProgressLinePoint
  }
}

export interface TooltipControllerHost extends ReactiveControllerHost, HTMLElement {
  option: GanttChartOption
  draggingTask: any
  getTaskFloat?: (taskId: string) => TaskFloatInfo | null
}

export class TooltipController implements ReactiveController {
  private host: TooltipControllerHost

  public tooltip: TooltipState | null = null
  private hoverTimer: number | undefined
  private _lastRenderedTooltipRef: TooltipState | null = null
  private _lastRenderedOptionRef: GanttChartOption | null = null

  constructor(host: TooltipControllerHost) {
    this.host = host
    host.addController(this)
  }

  hostConnected(): void {}

  hostDisconnected(): void {
    this.cleanup()
  }

  public cleanup(): void {
    if (this.hoverTimer !== undefined) {
      window.clearTimeout(this.hoverTimer)
      this.hoverTimer = undefined
    }
  }

  public handleBarMouseEnter(detail: BarHoverEventDetail): void {
    // ドラッグ中、またはshowTooltipがfalseの場合はツールチップを表示しない
    if (this.host.draggingTask || this.host.option.showTooltip === false) {
      return
    }
    if (this.hoverTimer !== undefined) {
      window.clearTimeout(this.hoverTimer)
    }
    const delay = this.host.option.tooltipDelay ?? 500
    if (delay > 0) {
      this.hoverTimer = window.setTimeout(() => {
        this.tooltip = { ...detail, visible: true, below: false }
        this.host.requestUpdate()
      }, delay)
    } else {
      this.tooltip = { ...detail, visible: true, below: false }
      this.host.requestUpdate()
    }
  }

  public handleBarMouseLeave(): void {
    if (this.hoverTimer !== undefined) {
      window.clearTimeout(this.hoverTimer)
      this.hoverTimer = undefined
    }
    if (this.tooltip?.visible) {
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
      this.host.option.showTooltip === false ||
      this.host.option.progressLine?.showTooltip === false
    ) {
      return
    }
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
      this._lastRenderedOptionRef === this.host.option
    ) {
      return
    }

    const tooltipEl = this.host.shadowRoot?.querySelector('.tooltip') as HTMLElement | null
    if (!tooltipEl) return
    this._lastRenderedTooltipRef = this.tooltip
    this._lastRenderedOptionRef = this.host.option

    if (this.tooltip.progressLinePoint) {
      const { lineLabel, point } = this.tooltip.progressLinePoint
      const locale = this.host.option.locale ?? jaLocale
      const effDays = point.varianceWorkingDays ?? point.varianceDays
      const absDays = Math.abs(effDays)
      let statusText = ''
      let statusColor = '#94a3b8'
      if (point.status === 'behind') {
        statusText = locale.tooltip.progressLineBehind
          ? locale.tooltip.progressLineBehind(absDays)
          : `基準日比 -${absDays}日遅れ`
        statusColor = this.host.option.progressLine?.behindColor ?? '#f87171'
      } else if (point.status === 'ahead') {
        statusText = locale.tooltip.progressLineAhead
          ? locale.tooltip.progressLineAhead(absDays)
          : `基準日比 +${absDays}日先行`
        statusColor = this.host.option.progressLine?.aheadColor ?? '#4ade80'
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
      ? this.host.option.customRendering.tooltip(this.tooltip.task)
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
        let statusColor = '#94a3b8'
        if (isDelayed) {
          statusText = locale.tooltip.delay ? locale.tooltip.delay(delayDays) : `+${delayDays}日遅れ`
          statusColor = this.host.option.baseline?.delayColor ?? '#ef4444'
        } else if (isAhead) {
          statusText = locale.tooltip.ahead ? locale.tooltip.ahead(aheadDays) : `-${aheadDays}日前倒し`
          statusColor = '#10b981'
        } else {
          statusText = locale.tooltip.onSchedule ?? '計画通り'
          statusColor = '#94a3b8'
        }

        baselineRow = html`
          <div class="tooltip-row" style="color: #94a3b8; font-size: 11px; margin-top: 3px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 3px;">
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
          statusColor = this.host.option.deadline?.overdueColor ?? '#ef4444'
        } else if (remainingDays > 0) {
          statusText = locale.tooltip.deadlineRemaining
            ? locale.tooltip.deadlineRemaining(remainingDays)
            : `残り${remainingDays}日`
          statusColor = '#10b981'
        } else {
          statusText = locale.tooltip.deadlineOnTime ?? '期限内'
          statusColor = '#10b981'
        }

        deadlineRow = html`
          <div class="tooltip-row" style="color: #cbd5e1; font-size: 11px; margin-top: 3px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 3px;">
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
          <div class="tooltip-row" style="color: #93c5fd; font-size: 11px; margin-top: 3px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 3px;">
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
          ? (this.host.option.float?.negativeFloatColor ?? '#f87171')
          : taskFloatInfo.isCritical
            ? '#fbbf24'
            : '#cbd5e1'
        floatRow = html`
          <div class="tooltip-row" style="color: ${floatColor}; font-size: 11px; margin-top: 3px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 3px;">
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
    const margin = 6
    const elRect = tooltipEl.getBoundingClientRect()

    if (!this.tooltip.below && elRect.top < margin) {
      this.tooltip = { ...this.tooltip, below: true }
      this.host.requestUpdate()
      return
    }

    let adjustedLeft = this.tooltip.x

    if (elRect.right > window.innerWidth - margin) {
      adjustedLeft = window.innerWidth - margin - elRect.width / 2
    }
    if (elRect.left < margin) {
      adjustedLeft = margin + elRect.width / 2
    }

    if (adjustedLeft !== this.tooltip.x) {
      tooltipEl.style.left = `${adjustedLeft}px`
    }
  }
}
