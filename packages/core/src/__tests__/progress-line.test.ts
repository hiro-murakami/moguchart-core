import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import type {
  GanttChartOption,
  GanttRow,
  GanttTask,
  ProgressLinePointClickEventDetail,
} from '../core/types.js'
import {
  calculateTaskProgressVariance,
  computeAllProgressLines,
  resolveProgressLineSeriesList,
} from '../core/progress-line.js'
import { sliceVisibleProgressLinePoints } from '../components/gantt-chart-progress-line-svg.js'
import '../components/gantt-chart.js'
import type { GanttChartElement } from '../components/gantt-chart.js'

describe('Progress Line (calculateTaskProgressVariance)', () => {
  const baseDate = new Date('2026-04-10T00:00:00')

  it('skips past completed tasks and future unstarted tasks (stays on base line)', () => {
    const pastDone: GanttTask = {
      id: 'done',
      name: 'Past Done',
      start: new Date('2026-04-01T00:00:00'),
      end: new Date('2026-04-08T00:00:00'),
      progress: 100,
    }
    const futureNotStarted: GanttTask = {
      id: 'future',
      name: 'Future Task',
      start: new Date('2026-04-12T00:00:00'),
      end: new Date('2026-04-20T00:00:00'),
      progress: 0,
    }

    const r1 = calculateTaskProgressVariance(pastDone, baseDate)
    expect(r1.shouldBend).toBe(false)
    expect(r1.status).toBe('skipped')

    const r2 = calculateTaskProgressVariance(futureNotStarted, baseDate)
    expect(r2.shouldBend).toBe(false)
    expect(r2.status).toBe('skipped')
  })

  it('bends left for behind-schedule tasks and right for ahead-of-schedule tasks', () => {
    // Apr 6 -> Apr 16 (10 days), 20% done => progressDate = Apr 8 => 2 days behind Apr 10
    const behindTask: GanttTask = {
      id: 'behind',
      name: 'Behind',
      start: new Date('2026-04-06T00:00:00'),
      end: new Date('2026-04-16T00:00:00'),
      progress: 20,
    }
    const rBehind = calculateTaskProgressVariance(behindTask, baseDate)
    expect(rBehind.shouldBend).toBe(true)
    expect(rBehind.status).toBe('behind')
    expect(rBehind.varianceDays).toBe(-2)
    expect(rBehind.progressDate.getDate()).toBe(8)

    // Apr 6 -> Apr 16 (10 days), 70% done => progressDate = Apr 13 => 3 days ahead of Apr 10
    const aheadTask: GanttTask = {
      id: 'ahead',
      name: 'Ahead',
      start: new Date('2026-04-06T00:00:00'),
      end: new Date('2026-04-16T00:00:00'),
      progress: 70,
    }
    const rAhead = calculateTaskProgressVariance(aheadTask, baseDate)
    expect(rAhead.shouldBend).toBe(true)
    expect(rAhead.status).toBe('ahead')
    expect(rAhead.varianceDays).toBe(3)

    // Apr 6 -> Apr 16, 40% done => progressDate = Apr 10 => on track
    const onTrackTask: GanttTask = {
      id: 'ontrack',
      name: 'On Track',
      start: new Date('2026-04-06T00:00:00'),
      end: new Date('2026-04-16T00:00:00'),
      progress: 40,
    }
    const rOnTrack = calculateTaskProgressVariance(onTrackTask, baseDate)
    expect(rOnTrack.shouldBend).toBe(true)
    expect(rOnTrack.status).toBe('on-track')
    expect(rOnTrack.varianceDays).toBe(0)
  })

  it('handles future completed tasks according to bendFutureCompleted option', () => {
    const futureDone: GanttTask = {
      id: 'f-done',
      name: 'Future Done',
      start: new Date('2026-04-08T00:00:00'),
      end: new Date('2026-04-15T00:00:00'),
      progress: 100,
    }

    const bent = calculateTaskProgressVariance(futureDone, baseDate, { bendFutureCompleted: true })
    expect(bent.shouldBend).toBe(true)
    expect(bent.status).toBe('ahead')
    expect(bent.varianceDays).toBe(5)

    const unbent = calculateTaskProgressVariance(futureDone, baseDate, { bendFutureCompleted: false })
    expect(unbent.shouldBend).toBe(false)
    expect(unbent.status).toBe('skipped')
  })

  it('evaluates milestones and working-day progress points accurately', () => {
    const overdueMs: GanttTask = {
      id: 'ms1',
      name: 'Gate 1',
      type: 'milestone',
      start: new Date('2026-04-07T00:00:00'),
      end: new Date('2026-04-07T00:00:00'),
      progress: 0,
    }
    const rMs = calculateTaskProgressVariance(overdueMs, baseDate)
    expect(rMs.shouldBend).toBe(true)
    expect(rMs.status).toBe('behind')
    expect(rMs.varianceDays).toBe(-3)

    // Working days: Thu Apr 2 -> Wed Apr 8 (working days: Thu 2, Fri 3, Mon 6, Tue 7 = 4 working days)
    // 50% working progress => 2 working days from Apr 2 => Sat Apr 4 00:00 (end of Fri Apr 3)
    // Base date Mon Apr 6 00:00 => working days between Apr 4 00:00 and Apr 6 00:00 = 0 (Sat/Sun) => on-track!
    const weekendSpanTask: GanttTask = {
      id: 'wk',
      name: 'Weekend Span',
      start: new Date('2026-04-02T00:00:00'),
      end: new Date('2026-04-08T00:00:00'),
      progress: 50,
    }
    const rWk = calculateTaskProgressVariance(weekendSpanTask, new Date('2026-04-06T00:00:00'), {
      calendarMode: 'weekends',
      useWorkingDays: true,
    })
    expect(rWk.varianceWorkingDays).toBe(0)
    expect(rWk.status).toBe('on-track')
  })

  it('slices visible points accurately for vertical virtual scrolling', () => {
    const points = Array.from({ length: 100 }, (_, i) => ({
      rowId: `r${i}`,
      taskId: `t${i}`,
      taskName: `T${i}`,
      x: 100,
      y: i * 40 + 20,
      progressDate: baseDate,
      varianceDays: 0,
      status: 'on-track' as const,
      progress: 50,
    }))

    // Viewport Y: 1000..1400, margin 120 => [880, 1520]
    const { startIndex, endIndex } = sliceVisibleProgressLinePoints(points, 1000, 1400, 120)
    expect(points[startIndex].y).toBeLessThan(880)
    expect(points[startIndex + 1].y).toBeGreaterThanOrEqual(880)
    expect(points[endIndex].y).toBeGreaterThan(1520)
    expect(points[endIndex - 1].y).toBeLessThanOrEqual(1520)
  })

  it('supports multiple series via option.lines', () => {
    const list = resolveProgressLineSeriesList({
      enabled: true,
      lines: [
        { id: 'prev', label: 'Last Week', baseDate: new Date('2026-04-05T15:30:00'), strokeDasharray: '4 4' },
        { id: 'curr', label: 'This Week', baseDate: new Date('2026-04-12T10:00:00') },
      ],
    })
    expect(list).toHaveLength(2)
    expect(list[0].id).toBe('prev')
    expect(list[0].baseDate.getHours()).toBe(0)
    expect(list[1].id).toBe('curr')
    expect(list[1].baseDate.getDate()).toBe(12)
  })
})

describe('Progress Line DOM Rendering, WBS Collapse, Multi-series & Events', () => {
  let chart: GanttChartElement

  beforeEach(() => {
    chart = document.createElement('gantt-chart') as GanttChartElement
    chart.style.width = '1000px'
    chart.style.height = '500px'
    document.body.appendChild(chart)
  })

  afterEach(() => {
    chart.remove()
  })

  it('renders SVG progress line, aggregates collapsed WBS parent, and emits point click events', async () => {
    const rows: GanttRow[] = [
      {
        id: 'parent',
        name: 'Phase 1',
        tasks: [],
      },
      {
        id: 'child-1',
        parentId: 'parent',
        name: 'Design',
        tasks: [
          {
            id: 't1',
            name: 'Design',
            start: new Date('2026-04-02T00:00:00'),
            end: new Date('2026-04-12T00:00:00'),
            progress: 50, // progDate Apr 7 -> 3d behind Apr 10
          },
        ],
      },
      {
        id: 'child-2',
        parentId: 'parent',
        name: 'Build',
        tasks: [
          {
            id: 't2',
            name: 'Build',
            start: new Date('2026-04-08T00:00:00'),
            end: new Date('2026-04-18T00:00:00'),
            progress: 50, // progDate Apr 13 -> 3d ahead of Apr 10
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
      tree: { enabled: true },
      progressLine: {
        enabled: true,
        baseDate: new Date('2026-04-10T00:00:00'),
        colorByStatus: true,
        showBaseLine: true,
      },
    }

    chart.rows = rows
    chart.option = option
    await chart.updateComplete

    const report = chart.getProgressLineReport()
    expect(report).not.toBeNull()
    expect(report!.summary.evaluatedCount).toBe(2)
    expect(report!.summary.behindCount).toBe(1)
    expect(report!.summary.aheadCount).toBe(1)
    expect(report!.summary.maxDelayDays).toBe(3)

    const svgEl = chart.shadowRoot?.querySelector('.progress-line-svg')
    expect(svgEl).not.toBeNull()
    expect(svgEl?.querySelector('.progress-line-base')).not.toBeNull()
    expect(svgEl?.querySelector('.progress-line-path')).not.toBeNull()

    const pointHits = svgEl?.querySelectorAll('.progress-line-point-hit')
    expect(pointHits?.length).toBe(2)

    const clicks: ProgressLinePointClickEventDetail[] = []
    chart.addEventListener('progress-line-point-click', ((
      e: CustomEvent<ProgressLinePointClickEventDetail>,
    ) => {
      clicks.push(e.detail)
    }) as EventListener)

    ;(pointHits?.[0] as SVGElement).dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(clicks).toHaveLength(1)
    expect(clicks[0].point.taskId).toBe('t1')
    expect(clicks[0].point.status).toBe('behind')

    // Collapse WBS parent => collapsed parent should be evaluated as 1 aggregated summary point
    chart.toggleRowCollapse('parent', true)
    await chart.updateComplete
    const collapsedReport = chart.getProgressLineReport()
    expect(collapsedReport).not.toBeNull()
    expect(collapsedReport!.summary.evaluatedCount).toBe(1)
  })

  it('renders multiple progress line series simultaneously', async () => {
    const rows: GanttRow[] = [
      {
        id: 'r1',
        name: 'Task 1',
        tasks: [
          {
            id: 't1',
            name: 'Task 1',
            start: new Date('2026-04-01T00:00:00'),
            end: new Date('2026-04-21T00:00:00'),
            progress: 40, // progDate = Apr 9
          },
        ],
      },
    ]

    chart.rows = rows
    chart.option = {
      calendar: {
        start: new Date('2026-04-01T00:00:00'),
        end: new Date('2026-04-30T00:00:00'),
        pxPerDay: 30,
      },
      progressLine: {
        enabled: true,
        lines: [
          { id: 'w1', label: 'Week 1', baseDate: new Date('2026-04-07T00:00:00'), strokeDasharray: '4 4' },
          { id: 'w2', label: 'Week 2', baseDate: new Date('2026-04-12T00:00:00') },
        ],
      },
    }
    await chart.updateComplete

    const reports = chart.getProgressLineReports()
    expect(reports).toHaveLength(2)
    expect(chart.getProgressLineReport('w1')?.summary.aheadCount).toBe(1)
    expect(chart.getProgressLineReport('w2')?.summary.behindCount).toBe(1)

    const seriesEls = chart.shadowRoot?.querySelectorAll('.progress-line-series')
    expect(seriesEls?.length).toBe(2)

    // Verify computeAllProgressLines directly as well
    const direct = computeAllProgressLines(
      rows,
      chart.calculateLayout().layouts,
      chart.option.progressLine,
      {
        calStart: chart.option.calendar.start,
        pxPerDay: 30,
        barHeight: 28,
        barMargin: 6,
      },
    )
    expect(direct).toHaveLength(2)
  })
})
