import { LitElement, html, css } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { createCustomHolidayResolver } from '../core/auto-schedule.js'
import {
  getCalendarColor,
  getThemeColors,
  getTotalDays,
  dateToX,
  MAX_CALENDAR_DAYS,
} from '../core/utils.js'
import type { GanttChartOption, ChartBackgroundCellContext, GanttHolidayChecker } from '../core/types.js'

interface CachedBgCell {
  left: number
  width: number
  color: string
  date: Date
  index: number
}

interface SharedBgCellsCacheEntry {
  startTime: number
  endTime: number
  pxPerDay: number
  pxPerMonth: number | undefined
  theme: 'light' | 'dark'
  customTheme: unknown
  isHoliday: GanttHolidayChecker | undefined
  nonWorkingDaysKey: string
  allCells: CachedBgCell[]
  coloredCells: CachedBgCell[]
}

const MAX_SHARED_BG_CACHE = 8
const sharedBgCellsCache: SharedBgCellsCacheEntry[] = []

function buildNonWorkingDaysKey(days?: number[]): string {
  if (!days) return ''
  return days.join(',')
}

function getOrBuildSharedBgCells(
  option: GanttChartOption,
  theme: 'light' | 'dark',
): { allCells: CachedBgCell[]; coloredCells: CachedBgCell[] } {
  const cal = option.calendar
  const startTime = cal.start.getTime()
  const endTime = cal.end.getTime()
  const pxPerDay = cal.pxPerDay ?? 50
  const pxPerMonth = cal.pxPerMonth
  const customTheme = option.customTheme
  const isHoliday = cal.isHoliday
  const nonWorkingDaysKey = buildNonWorkingDaysKey(cal.nonWorkingDays)

  for (let i = 0; i < sharedBgCellsCache.length; i++) {
    const entry = sharedBgCellsCache[i]
    if (
      entry.startTime === startTime &&
      entry.endTime === endTime &&
      entry.pxPerDay === pxPerDay &&
      entry.pxPerMonth === pxPerMonth &&
      entry.theme === theme &&
      entry.customTheme === customTheme &&
      entry.isHoliday === isHoliday &&
      entry.nonWorkingDaysKey === nonWorkingDaysKey
    ) {
      if (i > 0) {
        sharedBgCellsCache.splice(i, 1)
        sharedBgCellsCache.unshift(entry)
      }
      return entry
    }
  }

  const colors = getThemeColors(theme, option.customTheme)
  const totalDays = getTotalDays(cal.start, cal.end)
  const dayCount = Math.min(MAX_CALENDAR_DAYS, Math.max(0, Math.ceil(totalDays)))
  const allCells: CachedBgCell[] = new Array(dayCount)
  const coloredCells: CachedBgCell[] = []

  const calStart = cal.start
  let curDay = new Date(calStart)
  let d1 = dayCount > 0 ? dateToX(curDay, calStart, pxPerDay, pxPerMonth) : 0

  for (let i = 0; i < dayCount; i++) {
    const day = i === 0 ? curDay : new Date(curDay)
    const color = getCalendarColor(day, colors, isHoliday, cal)
    const nextDay = new Date(day)
    nextDay.setDate(day.getDate() + 1)
    const d2 = dateToX(nextDay, calStart, pxPerDay, pxPerMonth)
    const cell: CachedBgCell = {
      left: d1,
      width: d2 - d1,
      color,
      date: day,
      index: i,
    }
    allCells[i] = cell
    if (color && color !== 'transparent') {
      coloredCells.push(cell)
    }
    curDay = nextDay
    d1 = d2
  }

  const newEntry: SharedBgCellsCacheEntry = {
    startTime,
    endTime,
    pxPerDay,
    pxPerMonth,
    theme,
    customTheme,
    isHoliday,
    nonWorkingDaysKey,
    allCells,
    coloredCells,
  }
  sharedBgCellsCache.unshift(newEntry)
  if (sharedBgCellsCache.length > MAX_SHARED_BG_CACHE) {
    sharedBgCellsCache.pop()
  }
  return newEntry
}

function findCellRange(cells: CachedBgCell[], startX: number, endX: number): [number, number] {
  if (cells.length === 0 || endX <= startX) return [0, -1]

  // cell.left + cell.width > startX となる最初のインデックスを二分探索
  let lo = 0
  let hi = cells.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (cells[mid].left + cells[mid].width <= startX) {
      lo = mid + 1
    } else {
      hi = mid
    }
  }
  const firstIdx = lo
  if (firstIdx >= cells.length || cells[firstIdx].left >= endX) {
    return [0, -1]
  }

  // cell.left < endX となる最後のインデックスを二分探索
  lo = firstIdx
  hi = cells.length - 1
  let lastIdx = firstIdx
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1
    if (cells[mid].left < endX) {
      lastIdx = mid
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }

  return [firstIdx, lastIdx]
}

@customElement('gantt-row-background')
export class GanttRowBackgroundElement extends LitElement {
  @property({ type: Object }) option!: GanttChartOption
  @property({ type: String })
  theme: 'light' | 'dark' = 'light'
  @property({ type: String })
  rowId = ''
  @property({ type: Number })
  visibleStartX = 0
  @property({ type: Number })
  visibleEndX = Number.POSITIVE_INFINITY
  @property({ type: Boolean })
  isExporting = false

  static styles = css`
    :host {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      display: block;
      z-index: 0;
      pointer-events: none;
      overflow: hidden;
    }
    .bg-cell {
      position: absolute;
      top: 0;
      bottom: 0;
      overflow: hidden;
    }
  `

  render() {
    const { allCells, coloredCells } = getOrBuildSharedBgCells(this.option, this.theme)

    const useVirtualX =
      !this.isExporting &&
      this.option.calendar.virtualScrollX !== false &&
      Number.isFinite(this.visibleEndX)

    const chartBackgroundRenderer = this.option.customRendering?.chartBackground

    if (chartBackgroundRenderer) {
      const cells = allCells
      const [firstIdx, lastIdx] = useVirtualX
        ? findCellRange(cells, this.visibleStartX, this.visibleEndX)
        : [0, cells.length - 1]
      if (lastIdx < firstIdx) return html``

      const visibleSlice = useVirtualX ? cells.slice(firstIdx, lastIdx + 1) : cells
      const holidayResolver = createCustomHolidayResolver({
        isHoliday: this.option.calendar.isHoliday,
        nonWorkingDays: this.option.calendar.nonWorkingDays,
      })

      return html`
        ${visibleSlice.map(({ left, width, color, date, index }) => {
          const dayOfWeek = date.getDay()
          const isHoliday = holidayResolver.isHolidayDate(date)
          const context: ChartBackgroundCellContext = {
            date,
            width,
            height: this.clientHeight || 0,
            rowId: this.rowId,
            isSaturday: dayOfWeek === 6,
            isSunday: dayOfWeek === 0,
            isHoliday,
            defaultColor: color,
            index,
          }
          const content = chartBackgroundRenderer(context)
          return html`<div
            class="bg-cell"
            style="left: ${left}px; width: ${width}px; ${color ? `background-color: ${color};` : ''}"
          ><div style="position: absolute; inset: 0;">${typeof content === 'string' ? html`${content}` : content}</div></div>`
        })}
      `
    }

    // 標準スパース描画モード: 色付きのセル（週末・祝日・カスタム曜日色）のみを可視範囲内で出力
    if (coloredCells.length === 0) return html``

    const [firstIdx, lastIdx] = useVirtualX
      ? findCellRange(coloredCells, this.visibleStartX, this.visibleEndX)
      : [0, coloredCells.length - 1]
    if (lastIdx < firstIdx) return html``

    const visibleColored = useVirtualX ? coloredCells.slice(firstIdx, lastIdx + 1) : coloredCells
    return html`
      ${visibleColored.map(
        ({ left, width, color }) =>
          html`<div
            class="bg-cell"
            style="left: ${left}px; width: ${width}px; background-color: ${color};"
          ></div>`,
      )}
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gantt-row-background': GanttRowBackgroundElement
  }
}
