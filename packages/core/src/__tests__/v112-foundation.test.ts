import { describe, expect, it, vi } from 'vitest'
import {
  addCalendarDays,
  diffCalendarDays,
  diffExactCalendarDays,
} from '../core/date-utils.js'
import { dateToX, getTotalDays, xToDate } from '../core/utils.js'
import { enLocale, getHistoryLocale, jaLocale } from '../core/i18n.js'
import { GANTT_CHART_EVENT_NAMES } from '../core/constants.js'

describe('DST-safe calendar date utilities', () => {
  it('calculates exact calendar day differences across normal and leap years', () => {
    const start = new Date(2024, 1, 28, 0, 0, 0)
    const end = new Date(2024, 2, 1, 0, 0, 0)
    expect(diffCalendarDays(start, end)).toBe(2)
    expect(diffExactCalendarDays(start, end)).toBe(2)
    expect(addCalendarDays(start, 2).getDate()).toBe(1)
    expect(addCalendarDays(start, 2).getMonth()).toBe(2)
  })

  it('compensates for 23-hour DST spring-forward transitions when timezone offset changes', () => {
    // 米国春 DST 開始（offset +300 -> +240, 実経過 23 時間）をシミュレート
    const start = new Date(2026, 2, 8, 0, 0, 0)
    const end = new Date(start.getTime() + 23 * 60 * 60 * 1000)
    vi.spyOn(start, 'getTimezoneOffset').mockReturnValue(300)
    vi.spyOn(end, 'getTimezoneOffset').mockReturnValue(240)

    expect(diffExactCalendarDays(start, end)).toBe(1)
    expect(dateToX(end, start, 40)).toBe(40)
    expect(getTotalDays(start, end)).toBe(1)
  })

  it('compensates for 25-hour DST fall-back transitions when timezone offset changes', () => {
    // 米国秋 DST 終了（offset +240 -> +300, 実経過 25 時間）をシミュレート
    const start = new Date(2026, 10, 1, 0, 0, 0)
    const end = new Date(start.getTime() + 25 * 60 * 60 * 1000)
    vi.spyOn(start, 'getTimezoneOffset').mockReturnValue(240)
    vi.spyOn(end, 'getTimezoneOffset').mockReturnValue(300)

    expect(diffExactCalendarDays(start, end)).toBe(1)
    expect(dateToX(end, start, 40)).toBe(40)
    expect(getTotalDays(start, end)).toBe(1)
  })

  it('preserves local time-of-day on fractional and integer addCalendarDays / xToDate round-trips', () => {
    const start = new Date(2026, 3, 1, 0, 0, 0)
    const afterHalf = addCalendarDays(start, 1.5)
    expect(afterHalf.getFullYear()).toBe(2026)
    expect(afterHalf.getMonth()).toBe(3)
    expect(afterHalf.getDate()).toBe(2)
    expect(afterHalf.getHours()).toBe(12)

    const x = dateToX(afterHalf, start, 40)
    expect(x).toBe(60)
    const roundTripped = xToDate(x, start, 40)
    expect(roundTripped.getTime()).toBe(afterHalf.getTime())
  })
})

describe('History i18n locale & event names registry', () => {
  it('provides complete Japanese and English history command descriptions', () => {
    const ja = getHistoryLocale(jaLocale)
    const en = getHistoryLocale(enLocale)

    expect(ja.taskMove).toBe('タスクの移動')
    expect(en.taskMove).toBe('Move task')
    expect(en.taskMoveMultiple(3)).toBe('Move 3 tasks')
    expect(en.taskProgress(80)).toBe('Update progress (80%)')
    expect(en.cellPaste(2)).toBe('Paste 2 cells')
    expect(en.cellPaste(1)).toBe('Paste 1 cell')
    expect(en.dependencyCreate('A', 'B')).toContain('"A"')
    expect(en.dependencyUpdate('A', 'B')).toContain('"B"')
    expect(en.dependencyDelete('A', 'B')).toContain('Delete')
  })

  it('falls back gracefully when a custom locale omits history dictionary', () => {
    const partialLocale = { ...enLocale, history: undefined }
    const resolved = getHistoryLocale(partialLocale)
    expect(resolved.taskMove).toBe(jaLocale.history!.taskMove)
  })

  it('exports unique public event names', () => {
    const unique = new Set(GANTT_CHART_EVENT_NAMES)
    expect(unique.size).toBe(GANTT_CHART_EVENT_NAMES.length)
    expect(GANTT_CHART_EVENT_NAMES).toContain('task-update')
    expect(GANTT_CHART_EVENT_NAMES).toContain('progress-line-point-click')
  })
})
