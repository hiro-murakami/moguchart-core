import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import type { GanttChartOption, GanttRow } from '../core/types.js'
import { computeScheduleFloats, computeAllowedFinishMs } from '../core/float.js'
import {
  normalizeGridColumns,
  getGridCellValue,
  formatGridCellValue,
  isGridCellEditable,
  sortGridRowsHierarchically,
  calculateGridFooterSummary,
  getGridFooterCellValue,
  formatGridFooterCellValue,
} from '../core/grid.js'
import { enLocale, jaLocale } from '../core/i18n.js'
import '../components/gantt-chart.js'
import type { GanttChartElement } from '../components/gantt-chart.js'

const DAY = 24 * 60 * 60 * 1000

describe('Schedule Float / Slack (CPM Forward & Backward Pass)', () => {
  it('computes Total Float vs Free Float accurately on branching FS graph', () => {
    // Critical chain: A (Apr 1-6, 5d) -> B (Apr 6-16, 10d) => projectEnd = Apr 16
    // Parallel branch: C (Apr 1-4, 3d) -> D (Apr 5-8, 3d) -> B? No, D -> E (Apr 11-16, 5d)
    // Wait: let's build a classic TF != FF example:
    // Critical: A (Apr 1-6) -> B (Apr 6-16) => projectEnd = Apr 16
    // Branch:   C (Apr 1-4) -> D (Apr 4-8)  (D has no successor => LF_D = Apr 16, LS_D = Apr 12)
    // For C: successor D has ES_D = Apr 4, LS_D = Apr 12
    // => C has FF = 0 (touches D's ES), TF = 8 days (can delay 8d with D before touching Apr 16)!
    // For D: no successor => FF = 8 days, TF = 8 days.
    const rows: GanttRow[] = [
      {
        id: 'r1',
        name: 'A',
        tasks: [
          { id: 'A', name: 'A', start: new Date('2026-04-01T00:00:00'), end: new Date('2026-04-06T00:00:00') },
        ],
      },
      {
        id: 'r2',
        name: 'B',
        tasks: [
          {
            id: 'B',
            name: 'B',
            start: new Date('2026-04-06T00:00:00'),
            end: new Date('2026-04-16T00:00:00'),
            dependencies: ['A'],
          },
        ],
      },
      {
        id: 'r3',
        name: 'C',
        tasks: [
          { id: 'C', name: 'C', start: new Date('2026-04-01T00:00:00'), end: new Date('2026-04-04T00:00:00') },
        ],
      },
      {
        id: 'r4',
        name: 'D',
        tasks: [
          {
            id: 'D',
            name: 'D',
            start: new Date('2026-04-04T00:00:00'),
            end: new Date('2026-04-08T00:00:00'),
            dependencies: ['C'],
          },
        ],
      },
      {
        id: 'r5',
        name: 'Independent',
        tasks: [
          {
            id: 'IND',
            name: 'Independent',
            start: new Date('2026-04-01T00:00:00'),
            end: new Date('2026-04-02T00:00:00'),
          },
        ],
      },
    ]

    const result = computeScheduleFloats(rows)
    expect(result.hasCycle).toBe(false)
    expect(result.floats.has('IND')).toBe(false) // excluded by default

    const fA = result.floats.get('A')!
    const fB = result.floats.get('B')!
    const fC = result.floats.get('C')!
    const fD = result.floats.get('D')!

    expect(fA.totalFloatDays).toBe(0)
    expect(fA.freeFloatDays).toBe(0)
    expect(fA.isCritical).toBe(true)
    expect(fB.totalFloatDays).toBe(0)
    expect(fB.freeFloatDays).toBe(0)
    expect(fB.isCritical).toBe(true)

    // C touches D immediately => FF = 0, TF = 8
    expect(fC.freeFloatDays).toBe(0)
    expect(fC.totalFloatDays).toBe(8)
    expect(fC.isCritical).toBe(false)

    // D has no successor => FF = 8, TF = 8
    expect(fD.freeFloatDays).toBe(8)
    expect(fD.totalFloatDays).toBe(8)

    expect(result.criticalTaskIds.has('A')).toBe(true)
    expect(result.criticalTaskIds.has('B')).toBe(true)
    expect(result.criticalTaskIds.has('C')).toBe(false)

    // With includeIndependentTasks: true
    const withInd = computeScheduleFloats(rows, { includeIndependentTasks: true })
    expect(withInd.floats.has('IND')).toBe(true)
    expect(withInd.floats.get('IND')!.totalFloatDays).toBe(14)
  })

  it('supports SS, FF, SF dependency types and lag in backward pass', () => {
    const start = new Date('2026-04-01T00:00:00').getTime()
    // SS with +2d lag: succ starts Apr 5, pred duration 4d => pred can start Apr 3 => finish Apr 7
    expect(computeAllowedFinishMs(start + 4 * DAY, start + 9 * DAY, 4 * DAY, 'SS', 2 * 1440)).toBe(
      start + 6 * DAY,
    )
    // FF with +1d lag: succ finishes Apr 10 => pred can finish Apr 9
    expect(computeAllowedFinishMs(start + 4 * DAY, start + 9 * DAY, 4 * DAY, 'FF', 1 * 1440)).toBe(
      start + 8 * DAY,
    )
    // SF with 0 lag: succ finishes Apr 10 => pred must start <= Apr 10 => finish <= Apr 14
    expect(computeAllowedFinishMs(start + 4 * DAY, start + 9 * DAY, 4 * DAY, 'SF', 0)).toBe(
      start + 13 * DAY,
    )

    const rows: GanttRow[] = [
      {
        id: 'r1',
        name: 'T1',
        tasks: [
          { id: 't1', name: 'T1', start: new Date('2026-04-01T00:00:00'), end: new Date('2026-04-05T00:00:00') },
        ],
      },
      {
        id: 'r2',
        name: 'T2',
        tasks: [
          {
            id: 't2',
            name: 'T2',
            start: new Date('2026-04-05T00:00:00'),
            end: new Date('2026-04-10T00:00:00'),
            dependencies: [{ taskId: 't1', type: 'SS', lag: 2 * 1440 }],
          },
        ],
      },
    ]

    const result = computeScheduleFloats(rows)
    // T2 starts Apr 5, requires T1 start <= Apr 3 => T1 starts Apr 1 so TF = 2d, FF = 2d
    expect(result.floats.get('t1')!.totalFloatDays).toBe(2)
    expect(result.floats.get('t1')!.freeFloatDays).toBe(2)
  })

  it('computes working-day floats accurately without counting weekend gaps as float', () => {
    // 2026-04-03 is Friday, 2026-04-04 is Saturday, 2026-04-05 is Sunday, 2026-04-06 is Monday
    // Task A: Thu Apr 2 -> Sat Apr 4 00:00 (2 working days: Thu, Fri)
    // Task B: Mon Apr 6 -> Wed Apr 8 00:00 (2 working days: Mon, Tue), FS from A
    // In weekends mode, there are 0 working days between A and B -> A must have 0 float (critical)!
    const rows: GanttRow[] = [
      {
        id: 'r1',
        name: 'A',
        tasks: [
          { id: 'A', name: 'A', start: new Date('2026-04-02T00:00:00'), end: new Date('2026-04-04T00:00:00') },
        ],
      },
      {
        id: 'r2',
        name: 'B',
        tasks: [
          {
            id: 'B',
            name: 'B',
            start: new Date('2026-04-06T00:00:00'),
            end: new Date('2026-04-08T00:00:00'),
            dependencies: ['A'],
          },
        ],
      },
    ]

    const result = computeScheduleFloats(rows, { calendarMode: 'weekends' })
    expect(result.floats.get('A')!.totalFloatWorkingDays).toBe(0)
    expect(result.floats.get('A')!.freeFloatWorkingDays).toBe(0)
    expect(result.floats.get('A')!.isCritical).toBe(true)
  })

  it('handles FNLT constraints and deadlines producing negative float', () => {
    const rows: GanttRow[] = [
      {
        id: 'r1',
        name: 'A',
        tasks: [
          { id: 'A', name: 'A', start: new Date('2026-04-01T00:00:00'), end: new Date('2026-04-06T00:00:00') },
        ],
      },
      {
        id: 'r2',
        name: 'B',
        tasks: [
          {
            id: 'B',
            name: 'B',
            start: new Date('2026-04-06T00:00:00'),
            end: new Date('2026-04-12T00:00:00'),
            dependencies: ['A'],
            constraintType: 'FNLT',
            constraintDate: new Date('2026-04-10T00:00:00'),
            deadline: new Date('2026-04-09T00:00:00'),
          },
        ],
      },
    ]

    // With respectConstraints (default true), respectDeadlines (default false):
    // LF_B = Apr 10, EF_B = Apr 12 => TF_B = -2d, propagates to A => TF_A = -2d
    const resConstraint = computeScheduleFloats(rows)
    expect(resConstraint.floats.get('B')!.totalFloatDays).toBe(-2)
    expect(resConstraint.floats.get('B')!.isNegative).toBe(true)
    expect(resConstraint.floats.get('A')!.totalFloatDays).toBe(-2)
    expect(resConstraint.floats.get('A')!.isNegative).toBe(true)

    // With respectDeadlines: true => LF_B = Apr 9 => TF_B = -3d
    const resDeadline = computeScheduleFloats(rows, { respectDeadlines: true })
    expect(resDeadline.floats.get('B')!.totalFloatDays).toBe(-3)
  })

  it('safely detects and isolates cyclic dependencies', () => {
    const rows: GanttRow[] = [
      {
        id: 'r1',
        name: 'A',
        tasks: [
          {
            id: 'A',
            name: 'A',
            start: new Date('2026-04-01T00:00:00'),
            end: new Date('2026-04-05T00:00:00'),
            dependencies: ['B'],
          },
        ],
      },
      {
        id: 'r2',
        name: 'B',
        tasks: [
          {
            id: 'B',
            name: 'B',
            start: new Date('2026-04-05T00:00:00'),
            end: new Date('2026-04-09T00:00:00'),
            dependencies: ['A'],
          },
        ],
      },
    ]

    const result = computeScheduleFloats(rows)
    expect(result.hasCycle).toBe(true)
    expect(result.cyclicTaskIds.has('A')).toBe(true)
    expect(result.cyclicTaskIds.has('B')).toBe(true)
    expect(result.floats.size).toBe(0)
  })

  it('integrates totalFloat and freeFloat built-in grid columns (format, read-only, sort, footer)', () => {
    const rows: GanttRow[] = [
      {
        id: 'r1',
        name: 'Critical A',
        tasks: [
          { id: 'A', name: 'A', start: new Date('2026-04-01T00:00:00'), end: new Date('2026-04-06T00:00:00') },
        ],
      },
      {
        id: 'r2',
        name: 'Critical B',
        tasks: [
          {
            id: 'B',
            name: 'B',
            start: new Date('2026-04-06T00:00:00'),
            end: new Date('2026-04-16T00:00:00'),
            dependencies: ['A'],
          },
        ],
      },
      {
        id: 'r3',
        name: 'Slack C',
        tasks: [
          { id: 'C', name: 'C', start: new Date('2026-04-01T00:00:00'), end: new Date('2026-04-04T00:00:00') },
        ],
      },
      {
        id: 'r4',
        name: 'Slack D',
        tasks: [
          {
            id: 'D',
            name: 'D',
            start: new Date('2026-04-04T00:00:00'),
            end: new Date('2026-04-08T00:00:00'),
            dependencies: ['C'],
          },
        ],
      },
    ]

    const floatMap = computeScheduleFloats(rows).floats
    const cols = normalizeGridColumns(
      [{ id: 'name' }, { id: 'totalFloat' }, { id: 'freeFloat' }],
      jaLocale,
    )
    const tfCol = cols[1]
    const ffCol = cols[2]

    expect(tfCol.title).toBe('全余裕')
    expect(ffCol.title).toBe('自由余裕')
    expect(isGridCellEditable(tfCol, rows[0], rows[0].tasks, false, true)).toBe(false)
    expect(isGridCellEditable(ffCol, rows[0], rows[0].tasks, false, true)).toBe(false)

    const tfValC = getGridCellValue(tfCol, rows[2], rows[2].tasks, undefined, undefined, undefined, floatMap)
    const ffValC = getGridCellValue(ffCol, rows[2], rows[2].tasks, undefined, undefined, undefined, floatMap)
    expect(tfValC).toBe(8)
    expect(ffValC).toBe(0)
    expect(formatGridCellValue(tfCol, tfValC, rows[2], rows[2].tasks, jaLocale)).toBe('8日')
    expect(formatGridCellValue(tfCol, -2, rows[2], rows[2].tasks, enLocale)).toBe('-2 days')

    // Hierarchical sort descending by totalFloat puts Slack C/D (8) before Critical A/B (0)
    const sorted = sortGridRowsHierarchically(rows, tfCol, 'desc', { taskFloatMap: floatMap })
    expect(sorted[0].id).toBe('r3')
    expect(sorted[1].id).toBe('r4')
    expect(sorted[2].id).toBe('r1')

    // Footer summary captures minimum floats
    const footer = calculateGridFooterSummary(rows, undefined, floatMap)
    expect(footer.minTotalFloat).toBe(0)
    expect(footer.minFreeFloat).toBe(0)
    const footerTf = getGridFooterCellValue(tfCol, rows, footer, undefined, jaLocale)
    expect(formatGridFooterCellValue(tfCol, footerTf, rows, footer, jaLocale)).toBe('0日')
  })
})

describe('Float Bar DOM Rendering & Public API', () => {
  let chart: GanttChartElement

  beforeEach(() => {
    chart = document.createElement('gantt-chart') as GanttChartElement
    chart.style.width = '1000px'
    chart.style.height = '400px'
    document.body.appendChild(chart)
  })

  afterEach(() => {
    chart.remove()
  })

  it('renders total & free float bars, labels, and exposes getTaskFloats() / getTaskFloat()', async () => {
    const rows: GanttRow[] = [
      {
        id: 'r1',
        name: 'A',
        tasks: [
          { id: 'A', name: 'A', start: new Date('2026-04-01T00:00:00'), end: new Date('2026-04-06T00:00:00') },
        ],
      },
      {
        id: 'r2',
        name: 'B',
        tasks: [
          {
            id: 'B',
            name: 'B',
            start: new Date('2026-04-06T00:00:00'),
            end: new Date('2026-04-16T00:00:00'),
            dependencies: ['A'],
          },
        ],
      },
      {
        id: 'r3',
        name: 'C',
        tasks: [
          { id: 'C', name: 'C', start: new Date('2026-04-01T00:00:00'), end: new Date('2026-04-04T00:00:00') },
        ],
      },
      {
        id: 'r4',
        name: 'D',
        tasks: [
          {
            id: 'D',
            name: 'D',
            start: new Date('2026-04-05T00:00:00'),
            end: new Date('2026-04-08T00:00:00'),
            dependencies: ['C'],
          },
        ],
      },
    ]

    const option: GanttChartOption = {
      calendar: {
        start: new Date('2026-04-01T00:00:00'),
        end: new Date('2026-04-30T00:00:00'),
        pxPerDay: 30,
        virtualScrollX: false,
      },
      float: {
        enabled: true,
        mode: 'both',
        showLabel: true,
      },
    }

    chart.rows = rows
    chart.option = option
    await chart.updateComplete

    const floatC = chart.getTaskFloat('C')
    expect(floatC).not.toBeNull()
    // D is Apr 5-8 (3d), projectEnd = Apr 16 => LS_D = Apr 13 => C (ends Apr 4) has TF = 9d, FF = 1d
    expect(floatC!.totalFloatDays).toBe(9)
    expect(floatC!.freeFloatDays).toBe(1)

    const allFloats = chart.getTaskFloats()
    expect(allFloats.floats.size).toBe(4)

    const rowEls = Array.from(chart.shadowRoot?.querySelectorAll('gantt-row') ?? []) as any[]
    await Promise.all(rowEls.map((el) => el.updateComplete))
    const rowC = rowEls[2]
    const barC = rowC?.shadowRoot?.querySelector('gantt-bar') as any
    await barC?.updateComplete

    const totalBar = barC?.shadowRoot?.querySelector('.float-bar-total') as HTMLElement | null
    const freeBar = barC?.shadowRoot?.querySelector('.float-bar-free') as HTMLElement | null
    const label = barC?.shadowRoot?.querySelector('.float-bar-label') as HTMLElement | null

    expect(totalBar).not.toBeNull()
    expect(freeBar).not.toBeNull()
    expect(totalBar?.style.width).toBe(`${9 * 30}px`)
    expect(freeBar?.style.width).toBe(`${1 * 30}px`)
    expect(label?.textContent?.trim()).toBe('+9d')
  })
})
