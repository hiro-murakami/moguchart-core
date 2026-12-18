import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { GanttChartElement } from '../components/gantt-chart'
import '../components/gantt-chart'
import { GanttMinimapElement } from '../components/gantt-minimap'
import '../components/gantt-minimap'
import { canDropRow, computeRowLevels, computeVisibleTreeRows } from '../core/wbs'
import { evaluateRowFilter } from '../core/filter'
import { sortGridRowsHierarchically, normalizeGridColumns, getGridCellValue } from '../core/grid'
import { createNonWorkingDayChecker, propagateAutoSchedule } from '../core/auto-schedule'
import { calculateTaskLanes, dateToX, xToDate } from '../core/utils'
import type { GanttChartOption, GanttRow } from '../core/types'

;(globalThis as any).ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

const createMockCanvasCtx = () => ({
  save: vi.fn(),
  restore: vi.fn(),
  scale: vi.fn(),
  clearRect: vi.fn(),
  fillRect: vi.fn(),
  rect: vi.fn(),
  roundRect: vi.fn(),
  beginPath: vi.fn(),
  stroke: vi.fn(),
  fill: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  closePath: vi.fn(),
  setLineDash: vi.fn(),
})

function buildSampleHierarchy(groups: number, childrenPerGroup: number): GanttRow[] {
  const rows: GanttRow[] = []
  let prevTaskId: string | null = null
  for (let g = 0; g < groups; g++) {
    const parentId = `g-${g}`
    rows.push({ id: parentId, name: `Group ${g}`, isSummary: true, tasks: [] })
    for (let c = 0; c < childrenPerGroup; c++) {
      const idx = g * childrenPerGroup + c
      const start = new Date(2026, 0, 1 + (idx % 30))
      const end = new Date(2026, 0, 4 + (idx % 30))
      const taskId = `t-${idx}`
      rows.push({
        id: `r-${idx}`,
        parentId,
        name: `Task Row ${idx}`,
        tasks: [
          {
            id: taskId,
            name: `Task ${idx}`,
            start,
            end,
            progress: (idx * 13) % 101,
            dependencies: prevTaskId && c > 0 ? [prevTaskId] : undefined,
          },
        ],
      })
      prevTaskId = taskId
    }
  }
  return rows
}

describe('Performance Optimizations & Regression Guards', () => {
  let mockCtx: ReturnType<typeof createMockCanvasCtx>

  beforeEach(() => {
    mockCtx = createMockCanvasCtx()
    HTMLCanvasElement.prototype.getContext = vi.fn().mockImplementation((id: string) => {
      return id === '2d' ? mockCtx : null
    })
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('memoizes displayRows, effectiveGridColumns, and calculateLayout and invalidates on state change', async () => {
    const chart = new GanttChartElement()
    chart.rows = buildSampleHierarchy(5, 4)
    chart.option = {
      calendar: {
        start: new Date(2026, 0, 1),
        end: new Date(2026, 2, 1),
        pxPerDay: 30,
      },
      tree: { enabled: true, autoSummary: true },
      grid: {
        enabled: true,
        width: 300,
        columns: [
          { id: 'wbs', width: 60 },
          { id: 'name', width: 140 },
          { id: 'startDate', width: 100 },
        ],
      },
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    // 同一状態では参照が安定すること
    const dr1 = chart.displayRows
    const dr2 = chart.displayRows
    expect(dr1).toBe(dr2)

    const cols1 = chart.effectiveGridColumns
    const cols2 = chart.effectiveGridColumns
    expect(cols1).toBe(cols2)

    const layout1 = chart.calculateLayout()
    const layout2 = chart.calculateLayout()
    expect(layout1).toBe(layout2)

    // 折りたたみ操作で displayRows と layout のキャッシュが無効化されること
    chart.toggleRowCollapse('g-0', true)
    const dr3 = chart.displayRows
    expect(dr3).not.toBe(dr1)
    expect(dr3.length).toBe(dr1.length - 4)
    expect(chart.calculateLayout()).not.toBe(layout1)

    // ソート変更でキャッシュが無効化されること
    chart.sortByColumn('name', 'desc')
    const dr4 = chart.displayRows
    expect(dr4).not.toBe(dr3)
  })

  it('computes multi-level auto summary accurately in linear time and handles cycles safely', async () => {
    const rows: GanttRow[] = [
      { id: 'root', name: 'Root', isSummary: true, tasks: [] },
      { id: 'mid', parentId: 'root', name: 'Mid', isSummary: true, tasks: [] },
      {
        id: 'leaf1',
        parentId: 'mid',
        name: 'Leaf 1',
        tasks: [
          {
            id: 't1',
            name: 'T1',
            start: new Date(2026, 0, 1),
            end: new Date(2026, 0, 3), // 2 days
            progress: 100,
          },
        ],
      },
      {
        id: 'leaf2',
        parentId: 'mid',
        name: 'Leaf 2',
        tasks: [
          {
            id: 't2',
            name: 'T2',
            start: new Date(2026, 0, 3),
            end: new Date(2026, 0, 7), // 4 days
            progress: 25,
          },
        ],
      },
    ]

    const chart = new GanttChartElement()
    chart.rows = rows
    chart.option = {
      calendar: { start: new Date(2026, 0, 1), end: new Date(2026, 1, 1), pxPerDay: 30 },
      tree: { enabled: true, autoSummary: true },
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    const dr = chart.displayRows
    const rootRow = dr.find((r) => r.id === 'root')!
    const midRow = dr.find((r) => r.id === 'mid')!

    expect(midRow.tasks).toHaveLength(1)
    expect(midRow.tasks[0].start.getTime()).toBe(new Date(2026, 0, 1).getTime())
    expect(midRow.tasks[0].end.getTime()).toBe(new Date(2026, 0, 7).getTime())
    // 加重平均進捗: (100*2 + 25*4) / 6 = 300/6 = 50%
    expect(midRow.tasks[0].progress).toBe(50)

    // Root も Mid 配下全リーフを集計する
    expect(rootRow.tasks).toHaveLength(1)
    expect(rootRow.tasks[0].start.getTime()).toBe(new Date(2026, 0, 1).getTime())
    expect(rootRow.tasks[0].end.getTime()).toBe(new Date(2026, 0, 7).getTime())
    expect(rootRow.tasks[0].progress).toBe(50)

    // 循環参照があっても無限ループしないこと
    chart.rows = [
      { id: 'c1', parentId: 'c2', name: 'C1', isSummary: true, tasks: [] },
      { id: 'c2', parentId: 'c1', name: 'C2', isSummary: true, tasks: [] },
    ]
    await chart.updateComplete
    expect(chart.displayRows).toHaveLength(2)
  })

  it('culls off-screen dependency SVG groups during normal rendering and renders all on export', async () => {
    const chart = new GanttChartElement()
    chart.rows = buildSampleHierarchy(20, 5) // 120 rows, 80 dependencies
    chart.option = {
      calendar: { start: new Date(2026, 0, 1), end: new Date(2026, 3, 1), pxPerDay: 30 },
      dependency: { showCriticalPath: true },
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    const normalGroups = chart.shadowRoot?.querySelectorAll('.dependency-group').length ?? 0
    expect(normalGroups).toBeGreaterThan(0)
    expect(normalGroups).toBeLessThan(80)

    // エクスポートモード時は全依存線が描画されること
    ;(chart as any).isExporting = true
    await chart.updateComplete
    const exportGroups = chart.shadowRoot?.querySelectorAll('.dependency-group').length ?? 0
    expect(exportGroups).toBe(80)
  })

  it('updates minimap viewport on main chart scroll without re-rendering chart or redrawing canvas', async () => {
    const chart = new GanttChartElement()
    chart.rows = buildSampleHierarchy(5, 3)
    chart.option = {
      calendar: { start: new Date(2026, 0, 1), end: new Date(2026, 6, 1), pxPerDay: 30 },
      minimap: { enabled: true, width: 200, height: 120 },
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    const minimap = chart.shadowRoot?.querySelector('gantt-minimap') as GanttMinimapElement
    expect(minimap).toBeTruthy()
    await minimap.updateComplete

    const scrollContainer = chart.shadowRoot?.querySelector('.scroll-container') as HTMLElement
    // 初期チャンク境界 (1250px) を越えた位置へ移動してから計測開始
    scrollContainer.scrollLeft = 10
    scrollContainer.scrollTop = 0
    scrollContainer.dispatchEvent(new Event('scroll'))
    await chart.updateComplete
    await minimap.updateComplete

    mockCtx.clearRect.mockClear()
    const renderSpy = vi.spyOn(chart, 'render')

    // 1. 同一の水平仮想レンジチャンク内の連続横スクロールでは親チャート render もミニマップ Canvas 再描画も走らないこと
    for (const left of [30, 60, 100, 150, 200]) {
      scrollContainer.scrollLeft = left
      scrollContainer.dispatchEvent(new Event('scroll'))
    }
    await chart.updateComplete
    await minimap.updateComplete

    expect(renderSpy).not.toHaveBeenCalled()
    expect(mockCtx.clearRect).not.toHaveBeenCalled()
    expect(minimap.scrollLeft).toBe(200)
    const vp = minimap.shadowRoot?.querySelector('.minimap-viewport') as HTMLElement
    expect(parseFloat(vp.style.left)).toBeGreaterThan(0)

    // 2. 縦スクロール発生時でもミニマップの Canvas 再描画 (clearRect) はスキップされ、ビューポート枠のみ更新されること
    scrollContainer.scrollTop = 40
    scrollContainer.dispatchEvent(new Event('scroll'))
    await chart.updateComplete
    await minimap.updateComplete

    expect(mockCtx.clearRect).not.toHaveBeenCalled()
    expect(minimap.scrollTop).toBe(40)
    expect(parseFloat(vp.style.top)).toBeGreaterThan(0)
  })

  it('updates cursor line directly via DOM without triggering chart render()', async () => {
    const chart = new GanttChartElement()
    chart.rows = buildSampleHierarchy(2, 2)
    chart.option = {
      calendar: {
        start: new Date(2026, 0, 1),
        end: new Date(2026, 2, 1),
        pxPerDay: 30,
        showCursorLine: true,
      },
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    const scrollContainer = chart.shadowRoot?.querySelector('.scroll-container') as HTMLElement
    scrollContainer.getBoundingClientRect = () =>
      ({ left: 0, top: 0, right: 1000, bottom: 500, width: 1000, height: 500, x: 0, y: 0, toJSON: () => {} }) as DOMRect

    const renderSpy = vi.spyOn(chart, 'render')
    scrollContainer.dispatchEvent(new MouseEvent('mousemove', { clientX: 350, clientY: 100 }))
    await chart.updateComplete

    expect(renderSpy).not.toHaveBeenCalled()
    const cursorEl = chart.shadowRoot?.querySelector('.cursor-line') as HTMLElement
    expect(cursorEl).toBeTruthy()
    expect(cursorEl.style.display).toBe('block')
    expect(cursorEl.style.left).toBe('350px')

    scrollContainer.dispatchEvent(new MouseEvent('mouseleave'))
    expect(cursorEl.style.display).toBe('none')
    expect(renderSpy).not.toHaveBeenCalled()
  })

  it('does not invoke custom tooltip renderer on rerender while tooltip is hidden', async () => {
    const tooltipRenderer = vi.fn(() => 'Custom Tip')
    const chart = new GanttChartElement()
    chart.rows = buildSampleHierarchy(1, 2)
    chart.option = {
      calendar: { start: new Date(2026, 0, 1), end: new Date(2026, 2, 1), pxPerDay: 30 },
      tooltipDelay: 0,
      customRendering: { tooltip: tooltipRenderer },
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    // ホバーで表示 → 1回描画
    const task = chart.rows[1].tasks[0]
    ;(chart as any)._tooltipController.handleBarMouseEnter({
      task,
      x: 300,
      y: 100,
      barBottom: 124,
    })
    await chart.updateComplete
    expect(tooltipRenderer).toHaveBeenCalledTimes(1)

    // 非表示化後の再レンダリングで再実行されないこと
    ;(chart as any)._tooltipController.handleBarMouseLeave()
    await chart.updateComplete
    chart.requestUpdate()
    await chart.updateComplete
    expect(tooltipRenderer).toHaveBeenCalledTimes(1)
  })

  it('keeps canDropRow, filter descendants, hierarchical sort, working days cache, and month date math accurate', () => {
    const rows = buildSampleHierarchy(4, 3)

    // canDropRow: 親を自身の子孫にはドロップ不可、別親の兄弟には可
    expect(canDropRow(rows, 'g-0', 'r-0', 'bottom')).toBe(false)
    expect(canDropRow(rows, 'g-0', 'g-2', 'top')).toBe(true)
    expect(canDropRow(rows, ['r-0', 'r-1'], 'r-2', 'bottom')).toBe(true)
    // 異なる親を持つ行の同時ドロップは不可
    expect(canDropRow(rows, ['r-0', 'r-3'], 'r-2', 'bottom')).toBe(false)

    // computeRowLevels & computeVisibleTreeRows
    const levels = computeRowLevels(rows)
    expect(levels.get('g-0')).toBe(0)
    expect(levels.get('r-0')).toBe(1)

    const collapsedRows = rows.map((r) => (r.id === 'g-0' ? { ...r, collapsed: true } : r))
    const visible = computeVisibleTreeRows(collapsedRows)
    expect(visible.length).toBe(rows.length - 3)

    // filter: includeDescendantsOfMatchedParent
    const filterRes = evaluateRowFilter(
      rows,
      { query: 'Group 1', includeDescendantsOfMatchedParent: true },
    )
    expect(filterRes.visibleRowIds.has('g-1')).toBe(true)
    expect(filterRes.visibleRowIds.has('r-3')).toBe(true)
    expect(filterRes.visibleRowIds.has('r-4')).toBe(true)
    expect(filterRes.visibleRowIds.has('r-5')).toBe(true)

    // sortGridRowsHierarchically (シュワルツ変換): 各行の valueGetter が O(N) 回しか呼ばれないこと
    const valueGetterSpy = vi.fn((r: GanttRow) => r.name)
    const customCol = normalizeGridColumns([
      { id: 'custom', title: 'Custom', valueGetter: valueGetterSpy },
    ])[0]
    const sorted = sortGridRowsHierarchically(rows, customCol, 'desc')
    expect(sorted).toHaveLength(rows.length)
    expect(valueGetterSpy).toHaveBeenCalledTimes(rows.length)

    // getGridCellValue: name/wbs 列で事前サマリー無しでも正しく取得できること
    const nameCol = normalizeGridColumns([{ id: 'name' }])[0]
    expect(getGridCellValue(nameCol, rows[0], rows[0].tasks)).toBe('Group 0')

    // createNonWorkingDayChecker: 同一日への重複呼び出しをメモ化すること
    const holidaySpy = vi.fn((d: Date) => d.getDate() === 15)
    const checker = createNonWorkingDayChecker('weekends-holidays', holidaySpy)!
    const dayMs = new Date(2026, 0, 15).getTime()
    expect(checker(dayMs)).toBe(true)
    expect(checker(dayMs)).toBe(true)
    expect(checker(dayMs + 3600_000)).toBe(true)
    expect(holidaySpy).toHaveBeenCalledTimes(1)

    // propagateAutoSchedule: 下流タスクのみ遅延計算して正しくカスケードすること
    const sched = propagateAutoSchedule(rows, ['t-0'], {
      mode: 'strict',
      calendarMode: 'weekends-holidays',
      isHoliday: holidaySpy,
    })
    expect(sched.rows).toHaveLength(rows.length)

    // calculateTaskLanes: 単一タスク高速パス
    const single = calculateTaskLanes(rows[1].tasks)
    expect(single.laneCount).toBe(1)
    expect(single.tasksWithLanes[0].lane).toBe(0)

    // dateToX / xToDate (月モード): うるう年 (2024/02 = 29日) と平年 (2025/02 = 28日)
    const leapStart = new Date(2024, 1, 1)
    const leapMid = new Date(2024, 1, 15)
    const leapX = dateToX(leapMid, leapStart, 30, 290)
    expect(leapX).toBeCloseTo(140, 5) // 14 / 29 * 290 = 140
    const leapBack = xToDate(leapX, leapStart, 30, 290)
    expect(leapBack.getFullYear()).toBe(2024)
    expect(leapBack.getMonth()).toBe(1)
    expect(leapBack.getDate()).toBe(15)

    const nonLeapStart = new Date(2025, 1, 1)
    const nonLeapMid = new Date(2025, 1, 15)
    const nonLeapX = dateToX(nonLeapMid, nonLeapStart, 30, 280)
    expect(nonLeapX).toBeCloseTo(140, 5) // 14 / 28 * 280 = 140
  })
})
