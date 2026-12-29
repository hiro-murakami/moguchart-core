import { afterEach, describe, expect, it, vi } from 'vitest'
import '../components/gantt-chart.js'
import type { GanttChartElement } from '../components/gantt-chart.js'
import type { GanttChartOption, GanttRow } from '../core/types.js'

function createSampleRows(): GanttRow[] {
  return [
    {
      id: 'row-1',
      name: 'Development',
      tasks: [
        {
          id: 'task-1',
          name: 'Long Running Feature',
          start: new Date(2026, 3, 1),
          end: new Date(2026, 3, 25),
        },
        {
          id: 'ms-1',
          name: 'Release',
          type: 'milestone',
          start: new Date(2026, 3, 26),
          end: new Date(2026, 3, 26),
        },
      ],
    },
  ]
}

function createChart(optionOverride: Partial<GanttChartOption> = {}): GanttChartElement {
  const el = document.createElement('gantt-chart') as GanttChartElement
  el.rows = createSampleRows()
  el.option = {
    calendar: {
      start: new Date(2026, 3, 1),
      end: new Date(2026, 3, 30),
      pxPerDay: 40,
    },
    ...optionOverride,
  }
  document.body.appendChild(el)
  return el
}

describe('v1.12 Tooltip enhancements & Sticky bar labels', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.useRealTimers()
  })

  it('tracks cursor X position on bar-mouseenter and bar-mousemove when option.tooltip.position is cursor', async () => {
    const chart = createChart({
      tooltip: {
        position: 'cursor',
        delay: 0,
      },
    })
    await chart.updateComplete

    const scrollContainer = chart.shadowRoot!.querySelector('.scroll-container') as HTMLElement
    scrollContainer.dispatchEvent(
      new CustomEvent('bar-mouseenter', {
        detail: {
          task: chart.rows[0].tasks[0],
          x: 500,
          clientX: 240,
          y: 120,
          barBottom: 150,
        },
        bubbles: true,
        composed: true,
      }),
    )
    await chart.updateComplete

    expect(chart.tooltip?.visible).toBe(true)
    expect(chart.tooltip?.x).toBe(240)

    scrollContainer.dispatchEvent(
      new CustomEvent('bar-mousemove', {
        detail: {
          task: chart.rows[0].tasks[0],
          clientX: 310,
        },
        bubbles: true,
        composed: true,
      }),
    )
    expect(chart.tooltip?.x).toBe(310)
    const tipEl = chart.shadowRoot!.querySelector('.tooltip') as HTMLElement
    expect(tipEl.style.left).toBe('310px')
  })

  it('supports interactive tooltips with hideDelay, tooltip hover retention, and hideTooltip()', async () => {
    vi.useFakeTimers()
    const chart = createChart({
      tooltip: {
        delay: 0,
        interactive: (task) => task.id === 'task-1',
        hideDelay: 200,
      },
    })
    await chart.updateComplete

    const scrollContainer = chart.shadowRoot!.querySelector('.scroll-container') as HTMLElement
    scrollContainer.dispatchEvent(
      new CustomEvent('bar-mouseenter', {
        detail: {
          task: chart.rows[0].tasks[0],
          x: 200,
          y: 120,
          barBottom: 150,
        },
        bubbles: true,
        composed: true,
      }),
    )
    await chart.updateComplete

    const tipEl = chart.shadowRoot!.querySelector('.tooltip') as HTMLElement
    expect(tipEl.classList.contains('interactive')).toBe(true)
    expect(chart.tooltip?.visible).toBe(true)

    // バーから離脱しても 200ms 以内は表示維持
    scrollContainer.dispatchEvent(new CustomEvent('bar-mouseleave', { bubbles: true, composed: true }))
    vi.advanceTimersByTime(100)
    expect(chart.tooltip?.visible).toBe(true)

    // ツールチップ上に乗ると非表示タイマーがキャンセルされて維持される
    tipEl.dispatchEvent(new MouseEvent('mouseenter'))
    vi.advanceTimersByTime(300)
    expect(chart.tooltip?.visible).toBe(true)

    // ツールチップから離脱すると hideDelay 後に閉じる
    tipEl.dispatchEvent(new MouseEvent('mouseleave'))
    vi.advanceTimersByTime(210)
    expect(chart.tooltip?.visible).toBe(false)

    // 再表示して hideTooltip() で即時クローズできることを確認
    scrollContainer.dispatchEvent(
      new CustomEvent('bar-mouseenter', {
        detail: {
          task: chart.rows[0].tasks[0],
          x: 200,
          y: 120,
          barBottom: 150,
        },
        bubbles: true,
        composed: true,
      }),
    )
    await chart.updateComplete
    expect(chart.tooltip?.visible).toBe(true)
    chart.hideTooltip()
    expect(chart.tooltip?.visible).toBe(false)
  })

  it('passes second-argument context to customRendering.tooltip', async () => {
    const tooltipSpy = vi.fn((task, ctx) => `${task.name}:${ctx?.theme}:${ctx?.isExporting}`)
    const chart = createChart({
      tooltip: { delay: 0 },
      customRendering: {
        tooltip: tooltipSpy,
      },
    })
    chart.theme = 'dark'
    await chart.updateComplete

    const scrollContainer = chart.shadowRoot!.querySelector('.scroll-container') as HTMLElement
    scrollContainer.dispatchEvent(
      new CustomEvent('bar-mouseenter', {
        detail: {
          task: chart.rows[0].tasks[0],
          x: 200,
          y: 120,
          barBottom: 150,
        },
        bubbles: true,
        composed: true,
      }),
    )
    await chart.updateComplete

    expect(tooltipSpy).toHaveBeenCalledTimes(1)
    const [, ctx] = tooltipSpy.mock.calls[0]
    expect(ctx).toMatchObject({ theme: 'dark', isExporting: false })
  })

  it('shows standard holiday tooltip when isHoliday returns metadata with name', async () => {
    const chart = createChart({
      calendar: {
        start: new Date(2026, 3, 1),
        end: new Date(2026, 3, 10),
        pxPerDay: 40,
        isHoliday: (d) => (d.getDate() === 5 ? { name: 'Company Day', color: '#fee2e2' } : false),
      },
    })
    await chart.updateComplete

    const calendar = chart.shadowRoot!.querySelector('gantt-calendar') as HTMLElement
    const holidayCell = calendar.shadowRoot!.querySelector(
      '.day-cell[data-calendar-day-holiday="true"]',
    ) as HTMLElement
    expect(holidayCell).toBeTruthy()

    holidayCell.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
    await chart.updateComplete

    expect(chart.tooltip?.visible).toBe(true)
    expect(chart.tooltip?.holiday?.name).toBe('Company Day')
    const tipEl = chart.shadowRoot!.querySelector('.tooltip') as HTMLElement
    expect(tipEl.textContent).toContain('Company Day')

    holidayCell.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }))
    await chart.updateComplete
    expect(chart.tooltip?.visible).toBe(false)
  })

  it('renders sticky bar label when option.bar.stickyLabel is true and falls back when exporting', async () => {
    const chart = createChart({
      bar: {
        stickyLabel: true,
        labelPosition: 'inside',
      },
    })
    await chart.updateComplete

    const row = chart.shadowRoot!.querySelector('gantt-row') as any
    await row.updateComplete
    const bars = Array.from(row.shadowRoot!.querySelectorAll('gantt-bar')) as any[]
    const normalBar = bars[0]
    const milestoneBar = bars[1]
    await normalBar.updateComplete
    await milestoneBar.updateComplete

    expect(normalBar.shadowRoot!.querySelector('.bar-label-sticky-track')).toBeTruthy()
    expect(normalBar.shadowRoot!.querySelector('.bar-label.sticky-label')).toBeTruthy()
    // マイルストーンには sticky ラベルを適用しない
    expect(milestoneBar.shadowRoot!.querySelector('.bar-label-sticky-track')).toBeNull()

    // エクスポート中は通常ラベルへ自動復帰
    ;(chart as any).isExporting = true
    await chart.updateComplete
    await (row as any).updateComplete
    await (normalBar as any).updateComplete
    expect(normalBar.shadowRoot!.querySelector('.bar-label-sticky-track')).toBeNull()
    expect(normalBar.shadowRoot!.querySelector('.bar-label.pos-inside')).toBeTruthy()
  })
})
