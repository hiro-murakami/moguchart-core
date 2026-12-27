import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import type { GanttChartOption, GanttChartTimeRange, GanttRow, TimeRangeClickEventDetail } from '../core/types.js'
import { resolveVisibleTimeRanges, getTimeRangePatternCss } from '../core/time-ranges.js'
import { PATTERN_DIAGONAL_STRIPE } from '../core/patterns.js'
import '../components/gantt-chart.js'
import type { GanttChartElement } from '../components/gantt-chart.js'

describe('Time Ranges (resolveVisibleTimeRanges & getTimeRangePatternCss)', () => {
  const calStart = new Date('2026-04-01T00:00:00')
  const calEnd = new Date('2026-04-30T00:00:00')

  it('resolves valid time ranges with accurate coordinates', () => {
    const ranges: GanttChartTimeRange[] = [
      {
        id: 'sprint-1',
        name: 'Sprint 1',
        start: new Date('2026-04-06T00:00:00'),
        end: new Date('2026-04-11T00:00:00'),
      },
    ]

    const resolved = resolveVisibleTimeRanges(ranges, calStart, calEnd, 40)
    expect(resolved).toHaveLength(1)
    expect(resolved[0].left).toBe(5 * 40)
    expect(resolved[0].right).toBe(10 * 40)
    expect(resolved[0].width).toBe(5 * 40)
    expect(resolved[0].isClippedLeft).toBe(false)
    expect(resolved[0].isClippedRight).toBe(false)
  })

  it('ignores invalid dates, zero/negative duration, and completely out-of-range spans', () => {
    const ranges: GanttChartTimeRange[] = [
      { id: 'invalid', start: new Date('invalid'), end: new Date('2026-04-05') },
      { id: 'zero', start: new Date('2026-04-05'), end: new Date('2026-04-05') },
      { id: 'reversed', start: new Date('2026-04-10'), end: new Date('2026-04-05') },
      { id: 'before', start: new Date('2026-03-01'), end: new Date('2026-03-20') },
      { id: 'after', start: new Date('2026-05-01'), end: new Date('2026-05-10') },
    ]

    const resolved = resolveVisibleTimeRanges(ranges, calStart, calEnd, 40)
    expect(resolved).toHaveLength(0)
  })

  it('clamps partially overlapping ranges to calendar boundaries and sets clip flags', () => {
    const ranges: GanttChartTimeRange[] = [
      {
        id: 'left-clip',
        name: 'Pre-April',
        start: new Date('2026-03-25T00:00:00'),
        end: new Date('2026-04-05T00:00:00'),
      },
      {
        id: 'right-clip',
        name: 'Post-April',
        start: new Date('2026-04-26T00:00:00'),
        end: new Date('2026-05-10T00:00:00'),
      },
    ]

    const resolved = resolveVisibleTimeRanges(ranges, calStart, calEnd, 40)
    expect(resolved).toHaveLength(2)

    expect(resolved[0].isClippedLeft).toBe(true)
    expect(resolved[0].isClippedRight).toBe(false)
    expect(resolved[0].left).toBe(0)
    expect(resolved[0].width).toBe(4 * 40)

    expect(resolved[1].isClippedLeft).toBe(false)
    expect(resolved[1].isClippedRight).toBe(true)
    expect(resolved[1].left).toBe(25 * 40)
    expect(resolved[1].width).toBe(4 * 40)
  })

  it('culls off-screen ranges under virtualScrollX unless exporting', () => {
    const ranges: GanttChartTimeRange[] = [
      {
        id: 'early',
        start: new Date('2026-04-02T00:00:00'),
        end: new Date('2026-04-04T00:00:00'),
      },
      {
        id: 'late',
        start: new Date('2026-04-25T00:00:00'),
        end: new Date('2026-04-28T00:00:00'),
      },
    ]

    // visible viewport: 0..300px (with default 200px margin => cullEnd = 500px)
    const culled = resolveVisibleTimeRanges(ranges, calStart, calEnd, 40, undefined, 0, 300, false)
    expect(culled.map((r) => r.range.id)).toEqual(['early'])

    // exporting ignores virtual culling
    const exported = resolveVisibleTimeRanges(ranges, calStart, calEnd, 40, undefined, 0, 300, true)
    expect(exported.map((r) => r.range.id)).toEqual(['early', 'late'])
  })

  it('generates pattern CSS for hatched and GanttTaskPattern presets', () => {
    expect(getTimeRangePatternCss('none', '#3b82f6')).toBe('')
    expect(getTimeRangePatternCss('hatched', 'rgba(239, 68, 68, 0.3)')).toContain(
      'repeating-linear-gradient',
    )
    expect(getTimeRangePatternCss(PATTERN_DIAGONAL_STRIPE, '#000')).toContain('background-image')
    // blocks CSS injection in hatched color
    expect(getTimeRangePatternCss('hatched', 'red; background: url(evil)')).not.toContain('url(evil)')
  })
})

describe('Time Ranges DOM Rendering & Interaction', () => {
  let chart: GanttChartElement

  beforeEach(async () => {
    chart = document.createElement('gantt-chart') as GanttChartElement
    chart.style.width = '1000px'
    chart.style.height = '400px'
    document.body.appendChild(chart)
  })

  afterEach(() => {
    chart.remove()
  })

  it('renders body bands, calendar header labels, and dispatches click events when interactive', async () => {
    const rows: GanttRow[] = [
      {
        id: 'r1',
        name: 'Row 1',
        tasks: [
          {
            id: 't1',
            name: 'Task 1',
            start: new Date('2026-04-03T00:00:00'),
            end: new Date('2026-04-08T00:00:00'),
          },
        ],
      },
    ]
    const timeRange: GanttChartTimeRange = {
      id: 'freeze',
      name: 'Release Freeze',
      start: new Date('2026-04-10T00:00:00'),
      end: new Date('2026-04-15T00:00:00'),
      color: 'rgba(239, 68, 68, 0.12)',
      borderColor: '#ef4444',
      pattern: 'hatched',
      labelPosition: 'both',
      interactive: true,
      style: 'opacity: 0.9; background-image: url(https://evil.example/x.png)',
    }
    const option: GanttChartOption = {
      calendar: {
        start: new Date('2026-04-01T00:00:00'),
        end: new Date('2026-04-30T00:00:00'),
        pxPerDay: 30,
        virtualScrollX: false,
        timeRanges: [timeRange],
      },
    }

    chart.rows = rows
    chart.option = option
    await chart.updateComplete

    const band = chart.shadowRoot?.querySelector('.time-range-band[data-time-range-id="freeze"]') as HTMLElement | null
    expect(band).not.toBeNull()
    expect(band?.style.width).toBe(`${5 * 30}px`)
    // inline style injection is sanitized
    expect(band?.getAttribute('style')).not.toContain('evil.example')

    const bodyLabel = chart.shadowRoot?.querySelector(
      '.time-range-body-label-container[data-time-range-label-id="freeze"] .time-range-body-label',
    ) as HTMLElement | null
    expect(bodyLabel?.textContent?.trim()).toBe('Release Freeze')

    const calendar = chart.shadowRoot?.querySelector('gantt-calendar') as any
    await calendar?.updateComplete
    const headerBar = calendar?.shadowRoot?.querySelector('.time-range-header-bar') as HTMLElement | null
    expect(headerBar).not.toBeNull()
    expect(headerBar?.textContent?.trim()).toBe('Release Freeze')

    const clicked: TimeRangeClickEventDetail[] = []
    chart.addEventListener('time-range-click', ((e: CustomEvent<TimeRangeClickEventDetail>) => {
      clicked.push(e.detail)
    }) as EventListener)

    headerBar?.click()
    expect(clicked).toHaveLength(1)
    expect(clicked[0].timeRange.id).toBe('freeze')

    bodyLabel?.click()
    expect(clicked).toHaveLength(2)
    expect(clicked[1].timeRange.id).toBe('freeze')
  })
})
