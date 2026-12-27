import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { GanttChartElement } from '../components/gantt-chart'
import '../components/gantt-chart'
import { GanttMinimapElement } from '../components/gantt-minimap'
import '../components/gantt-minimap'
import type { GanttRowElement } from '../components/gantt-row'
import { GanttRowBackgroundElement } from '../components/gantt-row-background'
import '../components/gantt-row-background'
import { GanttBarElement } from '../components/gantt-bar'
import '../components/gantt-bar'
import type { GanttCalendarElement } from '../components/gantt-calendar'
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

  it('syncs grid horizontal wheel scroll directly via DOM without chart rerender and preserves scroll on row rerender', async () => {
    const chart = new GanttChartElement()
    chart.rows = buildSampleHierarchy(1, 2)
    chart.option = {
      calendar: { start: new Date(2026, 0, 1), end: new Date(2026, 2, 1), pxPerDay: 30 },
      grid: {
        enabled: true,
        width: 260,
        editable: true,
        showFooter: true,
        columns: [
          { id: 'wbs', width: 60, pinned: true },
          { id: 'name', width: 100, pinned: true, editable: true },
          { id: 'startDate', width: 100 },
          { id: 'endDate', width: 100 },
          { id: 'duration', width: 100 },
        ],
      },
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    const calendarEl = chart.shadowRoot?.querySelector('gantt-calendar') as GanttCalendarElement
    const rowEl = chart.shadowRoot?.querySelectorAll('gantt-row')?.[1] as GanttRowElement
    await calendarEl.updateComplete
    await rowEl.updateComplete

    const renderSpy = vi.spyOn(chart, 'render')
    const calTrack = calendarEl.shadowRoot?.querySelector('.grid-scrollable-track') as HTMLElement
    const headerCell = calTrack.querySelector('.grid-header-cell') as HTMLElement
    headerCell.dispatchEvent(
      new WheelEvent('wheel', { deltaX: 90, bubbles: true, composed: true, cancelable: true }),
    )
    await chart.updateComplete

    // 本体フル再描画なしで全ペインが同期されること
    expect(renderSpy).not.toHaveBeenCalled()
    expect(chart.currentGridScrollLeft).toBe(90)
    expect(calTrack.style.transform).toContain('translateX(-90px)')
    const rowTrack = rowEl.shadowRoot?.querySelector('.grid-scrollable-track') as HTMLElement
    const footerTrack = chart.shadowRoot?.querySelector(
      '.grid-footer-cells-container .grid-scrollable-track',
    ) as HTMLElement
    expect(rowTrack.style.transform).toContain('translateX(-90px)')
    expect(footerTrack.style.transform).toContain('translateX(-90px)')
    expect(rowEl.gridScrollLeft).toBe(90)

    // その直後に gantt-row がセル編集で単独再レンダリングされても transform が 0px に巻き戻らないこと
    expect(rowEl.startCellEdit('name')).toBe(true)
    await rowEl.updateComplete
    const rowTrackAfterEdit = rowEl.shadowRoot?.querySelector('.grid-scrollable-track') as HTMLElement
    expect(rowTrackAfterEdit.style.transform).toContain('translateX(-90px)')
    rowEl.cancelCellEdit()

    // ピン留め列なし（非 pinned）グリッドでも直接 DOM 同期が機能すること
    chart.option = {
      ...chart.option,
      grid: {
        enabled: true,
        width: 220,
        showFooter: true,
        columns: [
          { id: 'name', width: 140 },
          { id: 'startDate', width: 120 },
          { id: 'endDate', width: 120 },
        ],
      },
    }
    await chart.updateComplete
    await calendarEl.updateComplete
    const unpinnedRowEl = chart.shadowRoot?.querySelectorAll('gantt-row')?.[0] as GanttRowElement
    await unpinnedRowEl.updateComplete

    renderSpy.mockClear()
    const unpinnedHeaderCell = calendarEl.shadowRoot?.querySelector('.grid-header-cell') as HTMLElement
    unpinnedHeaderCell.dispatchEvent(
      new WheelEvent('wheel', { deltaX: 70, bubbles: true, composed: true, cancelable: true }),
    )
    await chart.updateComplete

    // 前のスクロール量 (90) + 70 = 160 が本体 render() なしで直接 DOM 同期されること
    expect(renderSpy).not.toHaveBeenCalled()
    expect(chart.currentGridScrollLeft).toBe(160)
    const calContainer = calendarEl.shadowRoot?.querySelector('.grid-header-container') as HTMLElement
    const rowContainer = unpinnedRowEl.shadowRoot?.querySelector('.grid-row-container') as HTMLElement
    const footerContainer = chart.shadowRoot?.querySelector('.grid-footer-cells-container') as HTMLElement
    expect(calContainer.style.transform).toContain('translateX(-160px)')
    expect(rowContainer.style.transform).toContain('translateX(-160px)')
    expect(footerContainer.style.transform).toContain('translateX(-160px)')
  })

  it('localizes selection and focus props to affected rows while preserving cross-row multi-selection', async () => {
    const chart = new GanttChartElement()
    chart.rows = [
      {
        id: 'row-1',
        name: 'Row 1',
        tasks: [{ id: 't1', name: 'T1', start: new Date(2026, 0, 2), end: new Date(2026, 0, 5) }],
      },
      {
        id: 'row-2',
        name: 'Row 2',
        tasks: [{ id: 't2', name: 'T2', start: new Date(2026, 0, 6), end: new Date(2026, 0, 9) }],
      },
      {
        id: 'row-3',
        name: 'Row 3',
        tasks: [{ id: 't3', name: 'T3', start: new Date(2026, 0, 10), end: new Date(2026, 0, 13) }],
      },
    ]
    chart.option = {
      calendar: { start: new Date(2026, 0, 1), end: new Date(2026, 1, 1), pxPerDay: 30 },
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    const rowEls = Array.from(chart.shadowRoot?.querySelectorAll('gantt-row') ?? []) as GanttRowElement[]
    expect(rowEls).toHaveLength(3)
    await Promise.all(rowEls.map((r) => r.updateComplete))

    const spies = rowEls.map((r) => vi.spyOn(r, 'render'))

    // row-1 の t1 のみ選択 → row-2, row-3 は再レンダリングされないこと
    chart.selectedTasks = new Set(['t1'])
    await chart.updateComplete
    await Promise.all(rowEls.map((r) => r.updateComplete))
    expect(spies[0]).toHaveBeenCalledTimes(1)
    expect(spies[1]).not.toHaveBeenCalled()
    expect(spies[2]).not.toHaveBeenCalled()

    // row-1 の t1 + row-2 の t2 を複数選択 → 両行で selectedTaskIds.length === 2 が維持され、row-3 は無関係のまま
    spies.forEach((s) => s.mockClear())
    chart.selectedTasks = new Set(['t1', 't2'])
    await chart.updateComplete
    await Promise.all(rowEls.map((r) => r.updateComplete))
    expect(rowEls[0].selectedTaskIds).toHaveLength(2)
    expect(rowEls[1].selectedTaskIds).toHaveLength(2)
    expect(rowEls[2].selectedTaskIds).toHaveLength(0)
    expect(spies[2]).not.toHaveBeenCalled()
    const bar1 = rowEls[0].shadowRoot?.querySelector('gantt-bar') as GanttBarElement
    const bar2 = rowEls[1].shadowRoot?.querySelector('gantt-bar') as GanttBarElement
    expect(bar1.multiDragActive).toBe(true)
    expect(bar2.multiDragActive).toBe(true)

    // row-3 の t3 だけに切り替え → row-1, row-2 がクリアされ、row-3 のみ選択状態になること
    chart.selectedTasks = new Set(['t3'])
    await chart.updateComplete
    await Promise.all(rowEls.map((r) => r.updateComplete))
    expect(rowEls[0].selectedTaskIds).toHaveLength(0)
    expect(rowEls[1].selectedTaskIds).toHaveLength(0)
    expect(rowEls[2].selectedTaskIds).toEqual(['t3'])

    // focusedTaskId の局所化: row-2 のみ更新され row-1, row-3 は再レンダリングされないこと
    spies.forEach((s) => s.mockClear())
    chart.focusedTaskId = 't2'
    chart.requestUpdate()
    await chart.updateComplete
    await Promise.all(rowEls.map((r) => r.updateComplete))
    expect(spies[0]).not.toHaveBeenCalled()
    expect(spies[1]).toHaveBeenCalledTimes(1)
    expect(spies[2]).not.toHaveBeenCalled()
    expect(rowEls[1].focusedTaskId).toBe('t2')
    expect(rowEls[0].focusedTaskId).toBeNull()
  })

  it('keeps selected off-screen dependency visible, invalidates geometry cache on style change, and updates connector preview directly', async () => {
    const chart = new GanttChartElement()
    chart.rows = buildSampleHierarchy(20, 5) // 120 rows, 末尾依存は画面外
    chart.option = {
      calendar: { start: new Date(2026, 0, 1), end: new Date(2026, 3, 1), pxPerDay: 30 },
      dependency: { lineStyle: 'orthogonal', showArrows: true },
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    // 末尾グループの依存線 t-98 -> t-99 は初期ビューポート外なのでカリングされている
    expect(
      chart.shadowRoot?.querySelector('.dependency-group[data-source-task-id="t-98"][data-target-task-id="t-99"]'),
    ).toBeNull()

    // 選択状態にすると画面外でもカリングされず描画されること
    chart.selectDependency('t-98', 't-99')
    await chart.updateComplete
    const selectedGroup = chart.shadowRoot?.querySelector(
      '.dependency-group.selected[data-source-task-id="t-98"][data-target-task-id="t-99"]',
    )
    expect(selectedGroup).not.toBeNull()

    // lineStyle を bezier に変更するとジオメトリキャッシュが再計算されること
    const visibleGroupBefore = chart.shadowRoot?.querySelector(
      '.dependency-group[data-source-task-id="t-0"][data-target-task-id="t-1"] .dependency-line',
    ) as SVGPathElement
    const orthoPath = visibleGroupBefore?.getAttribute('d') ?? ''
    expect(orthoPath).toBeTruthy()

    chart.option = {
      ...chart.option,
      dependency: { lineStyle: 'curve', showArrows: false },
    }
    await chart.updateComplete
    const visibleGroupAfter = chart.shadowRoot?.querySelector(
      '.dependency-group[data-source-task-id="t-0"][data-target-task-id="t-1"] .dependency-line',
    ) as SVGPathElement
    const bezierPath = visibleGroupAfter?.getAttribute('d') ?? ''
    expect(bezierPath).not.toBe(orthoPath)
    expect(bezierPath).toContain('C ')
    expect(
      chart.shadowRoot?.querySelector(
        '.dependency-group[data-source-task-id="t-0"][data-target-task-id="t-1"] .dependency-arrow-line',
      ),
    ).toBeNull()

    // コネクタードラッグ: プレビュー線マウント後の連続 move では本体 render() なしで path.d が直接更新されること
    const scrollContainer = chart.shadowRoot?.querySelector('.scroll-container') as HTMLElement
    scrollContainer.getBoundingClientRect = () =>
      ({ left: 0, top: 0, right: 1000, bottom: 600, width: 1000, height: 600, x: 0, y: 0, toJSON: () => {} }) as DOMRect

    scrollContainer.dispatchEvent(
      new CustomEvent('connector-drag-start', {
        detail: { taskId: 't-0', endpoint: 'end', startX: 120, startY: 40, clientX: 270, clientY: 40 },
        bubbles: true,
        composed: true,
      }),
    )
    await chart.updateComplete

    const previewPath = chart.shadowRoot?.querySelector('.connector-preview-line') as SVGPathElement | null
    expect(previewPath).not.toBeNull()
    const initialD = previewPath!.getAttribute('d')

    const renderSpy = vi.spyOn(chart, 'render')
    scrollContainer.dispatchEvent(
      new CustomEvent('connector-drag-move', {
        detail: { clientX: 420, clientY: 110 },
        bubbles: true,
        composed: true,
      }),
    )
    scrollContainer.dispatchEvent(
      new CustomEvent('connector-drag-move', {
        detail: { clientX: 460, clientY: 130 },
        bubbles: true,
        composed: true,
      }),
    )
    await chart.updateComplete

    expect(renderSpy).not.toHaveBeenCalled()
    expect(previewPath!.getAttribute('d')).not.toBe(initialD)
    expect(previewPath!.getAttribute('d')).toContain('460')

    scrollContainer.dispatchEvent(
      new CustomEvent('connector-drag-end', {
        detail: { cancelled: true },
        bubbles: true,
        composed: true,
      }),
    )
    await chart.updateComplete
  })

  it('updates marquee box directly without chart rerender when selection set is unchanged, and avoids rerender on same-row single task drag', async () => {
    const chart = new GanttChartElement()
    chart.rows = [
      {
        id: 'row-1',
        name: 'Row 1',
        tasks: [{ id: 't1', name: 'T1', start: new Date(2026, 0, 5), end: new Date(2026, 0, 8) }],
      },
      {
        id: 'row-2',
        name: 'Row 2',
        tasks: [{ id: 't2', name: 'T2', start: new Date(2026, 0, 12), end: new Date(2026, 0, 15) }],
      },
    ]
    chart.option = {
      calendar: { start: new Date(2026, 0, 1), end: new Date(2026, 1, 1), pxPerDay: 30 },
      rowHeader: { width: 150 },
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    const scrollContainer = chart.shadowRoot?.querySelector('.scroll-container') as HTMLElement
    scrollContainer.getBoundingClientRect = () =>
      ({ left: 0, top: 0, right: 1000, bottom: 500, width: 1000, height: 500, x: 0, y: 0, toJSON: () => {} }) as DOMRect

    // 1. Marquee 選択開始（空白エリア x=160, y=5 → 180, 10 でまだどのタスクにも未接触）
    scrollContainer.dispatchEvent(
      new PointerEvent('pointerdown', { clientX: 160, clientY: 5, button: 0, bubbles: true, composed: true }),
    )
    window.dispatchEvent(
      new PointerEvent('pointermove', { clientX: 180, clientY: 10, bubbles: true, composed: true }),
    )
    await chart.updateComplete

    const marqueeBox = chart.shadowRoot?.querySelector('.marquee-selection-box') as HTMLElement | null
    expect(marqueeBox).not.toBeNull()

    const renderSpy = vi.spyOn(chart, 'render')
    // 選択集合が変わらない空白エリア内の移動 → 本体 render() なしで style.width/height のみ更新
    window.dispatchEvent(
      new PointerEvent('pointermove', { clientX: 210, clientY: 18, bubbles: true, composed: true }),
    )
    await chart.updateComplete
    expect(renderSpy).not.toHaveBeenCalled()
    expect(marqueeBox!.style.width).toBe('50px')
    expect(marqueeBox!.style.height).toBe('13px')

    // t1 (x: 150 + 4*30 = 270 .. 360) に交差する位置へ移動 → 選択集合が変わるため render が走る
    window.dispatchEvent(
      new PointerEvent('pointermove', { clientX: 310, clientY: 25, bubbles: true, composed: true }),
    )
    await chart.updateComplete
    expect(chart.selectedTasks.has('t1')).toBe(true)
    expect(renderSpy).toHaveBeenCalledTimes(1)

    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, composed: true }))
    await chart.updateComplete

    // 2. 単一タスクの同一行内ドラッグ中は本体 render() を呼ばず、別行へ跨いだときだけ呼ぶこと
    const t1 = chart.rows[0].tasks[0]
    chart.selectedTasks = new Set()
    await chart.updateComplete

    // 初回ドラッグ開始（draggingTask 設定のため 1 回更新）
    chart.handleTaskUpdate(
      new CustomEvent('task-update', {
        detail: {
          ...t1,
          start: new Date(2026, 0, 6),
          end: new Date(2026, 0, 9),
          dx: 30,
          dy: 0,
          mode: 'move',
          isDragging: true,
        },
      }),
    )
    await chart.updateComplete

    renderSpy.mockClear()
    // 同一行内での連続移動 → 本体 render() は 0 回
    chart.handleTaskUpdate(
      new CustomEvent('task-update', {
        detail: {
          ...t1,
          start: new Date(2026, 0, 7),
          end: new Date(2026, 0, 10),
          dx: 60,
          dy: 0,
          mode: 'move',
          isDragging: true,
        },
      }),
    )
    chart.handleTaskUpdate(
      new CustomEvent('task-update', {
        detail: {
          ...t1,
          start: new Date(2026, 0, 8),
          end: new Date(2026, 0, 11),
          dx: 90,
          dy: 0,
          mode: 'move',
          isDragging: true,
        },
      }),
    )
    await chart.updateComplete
    expect(renderSpy).not.toHaveBeenCalled()

    // 2行目へ跨ぐ (dy = 40) → dragTargetRowIndex が 0 -> 1 に変化するため 1 回だけ render()
    chart.handleTaskUpdate(
      new CustomEvent('task-update', {
        detail: {
          ...t1,
          start: new Date(2026, 0, 8),
          end: new Date(2026, 0, 11),
          dx: 90,
          dy: 40,
          mode: 'move',
          isDragging: true,
        },
      }),
    )
    await chart.updateComplete
    expect(chart.dragTargetRowIndex).toBe(1)
    expect(renderSpy).toHaveBeenCalledTimes(1)

    // キャンセル終了でクリーンアップ
    chart.handleTaskUpdate(
      new CustomEvent('task-update', {
        detail: { ...t1, dy: 0, mode: 'move', isDragging: false, isCancel: true },
      }),
    )
    await chart.updateComplete
  })

  it('shares row-background cell cache across multiple instances and invalidates on holiday/nonWorkingDays/theme changes', async () => {
    const isHolidaySpy = vi.fn((d: Date) => d.getDate() === 10)
    const option: GanttChartOption = {
      calendar: {
        start: new Date(2026, 6, 1), // 2026-07-01 (水)
        end: new Date(2026, 6, 15), // 14日間
        pxPerDay: 30,
        isHoliday: isHolidaySpy,
        nonWorkingDays: [0, 6],
      },
    }

    // 1つ目のインスタンスをマウント → 14日分計算される
    const bg1 = new GanttRowBackgroundElement()
    bg1.option = option
    bg1.theme = 'light'
    document.body.appendChild(bg1)
    await bg1.updateComplete
    const callsAfterFirst = isHolidaySpy.mock.calls.length
    expect(callsAfterFirst).toBe(14)

    // 2〜5つ目のインスタンスを同じ設定でマウント → 共有キャッシュヒットにより isHoliday 追加呼び出しは 0 回
    const extraBgs: GanttRowBackgroundElement[] = []
    for (let i = 0; i < 4; i++) {
      const bg = new GanttRowBackgroundElement()
      bg.option = option
      bg.theme = 'light'
      document.body.appendChild(bg)
      extraBgs.push(bg)
    }
    await Promise.all(extraBgs.map((b) => b.updateComplete))
    expect(isHolidaySpy).toHaveBeenCalledTimes(callsAfterFirst)

    // nonWorkingDays を水曜のみ [3] に変更するとキャッシュミスして再計算され、セル配置が変わること
    const prevCellsCount = bg1.shadowRoot?.querySelectorAll('.bg-cell').length ?? 0
    bg1.option = {
      ...option,
      calendar: { ...option.calendar, nonWorkingDays: [3] },
    }
    await bg1.updateComplete
    expect(isHolidaySpy.mock.calls.length).toBeGreaterThan(callsAfterFirst)
    const nextCells = bg1.shadowRoot?.querySelectorAll('.bg-cell')
    expect(nextCells?.length).not.toBe(prevCellsCount)

    // theme を dark に変更するとキャッシュミスしてダーク色が適用されること
    const lightColor = (bg1.shadowRoot?.querySelector('.bg-cell') as HTMLElement)?.style.backgroundColor
    bg1.theme = 'dark'
    await bg1.updateComplete
    const darkColor = (bg1.shadowRoot?.querySelector('.bg-cell') as HTMLElement)?.style.backgroundColor
    expect(darkColor).toBeTruthy()
    expect(darkColor).not.toBe(lightColor)
  })

  it('redraws minimap canvas on collapse/expand toggle and rows/theme changes', async () => {
    const minimap = new GanttMinimapElement()
    minimap.rows = buildSampleHierarchy(2, 2)
    minimap.option = {
      calendar: { start: new Date(2026, 0, 1), end: new Date(2026, 2, 1), pxPerDay: 30 },
      minimap: { enabled: true, width: 200, height: 120, collapsible: true },
    }
    minimap.contentWidth = 1800
    minimap.contentHeight = 400
    minimap.viewportWidth = 600
    minimap.viewportHeight = 300
    document.body.appendChild(minimap)
    await minimap.updateComplete

    expect(mockCtx.clearRect).toHaveBeenCalledTimes(1)
    mockCtx.clearRect.mockClear()

    // 折りたたみ → Canvas 描画なし
    const collapseBtn = minimap.shadowRoot?.querySelector('.minimap-toggle-btn') as HTMLElement
    collapseBtn.click()
    await minimap.updateComplete
    expect(mockCtx.clearRect).not.toHaveBeenCalled()

    // 再展開 → Canvas が確実に再描画されること
    const expandBtn = minimap.shadowRoot?.querySelector('.minimap-collapsed-btn') as HTMLElement
    expandBtn.click()
    await minimap.updateComplete
    expect(mockCtx.clearRect).toHaveBeenCalledTimes(1)

    // rows 変更 → Canvas 再描画
    mockCtx.clearRect.mockClear()
    minimap.rows = buildSampleHierarchy(3, 2)
    await minimap.updateComplete
    expect(mockCtx.clearRect).toHaveBeenCalledTimes(1)

    // theme 変更 → Canvas 再描画
    mockCtx.clearRect.mockClear()
    minimap.theme = 'dark'
    await minimap.updateComplete
    expect(mockCtx.clearRect).toHaveBeenCalledTimes(1)
  })

  it('invalidates footer summary cache on rows/holiday changes and handles hitTest() binary search boundaries', async () => {
    const chart = new GanttChartElement()
    chart.rows = [
      {
        id: 'row-1',
        name: 'Row 1',
        tasks: [{ id: 't1', name: 'T1', start: new Date(2026, 0, 5), end: new Date(2026, 0, 10) }], // 月〜金 5営業日
      },
      {
        id: 'row-2',
        name: 'Row 2',
        tasks: [{ id: 't2', name: 'T2', start: new Date(2026, 0, 6), end: new Date(2026, 0, 9) }],
      },
    ]
    chart.option = {
      calendar: {
        start: new Date(2026, 0, 1),
        end: new Date(2026, 1, 1),
        pxPerDay: 30,
        calendarMode: 'weekends-holidays',
      },
      rowHeader: { width: 200 },
      grid: {
        enabled: true,
        width: 260,
        showFooter: true,
        columns: [
          { id: 'name', width: 140 },
          { id: 'workingDays', width: 120 },
        ],
      },
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    const getFooterWdText = () =>
      chart.shadowRoot?.querySelector('.grid-footer-cell-workingDays')?.textContent?.trim() ?? ''
    expect(getFooterWdText()).toContain('5')

    // isHoliday を追加して 1/7 を祝日に → フッターキャッシュが無効化され 4 営業日になること
    chart.option = {
      ...chart.option,
      calendar: {
        ...chart.option.calendar,
        isHoliday: (d: Date) => d.getDate() === 7,
      },
    }
    await chart.updateComplete
    expect(getFooterWdText()).toContain('4')

    // hitTest() 二分探索の境界値検証
    const scrollContainer = chart.shadowRoot?.querySelector('.scroll-container') as HTMLElement
    scrollContainer.getBoundingClientRect = () =>
      ({ left: 0, top: 0, right: 1000, bottom: 500, width: 1000, height: 500, x: 0, y: 0, toJSON: () => {} }) as DOMRect
    const { layouts, totalHeight } = chart.calculateLayout()
    const calH = chart.calendarHeight

    expect(chart.hitTest(300, calH - 1)).toBeNull() // 負のY
    expect(chart.hitTest(300, calH + 0)?.rowId).toBe('row-1') // 先頭行上端
    expect(chart.hitTest(300, calH + layouts[0].height - 0.1)?.rowId).toBe('row-1') // 1行目下端直前
    expect(chart.hitTest(300, calH + layouts[0].height)?.rowId).toBe('row-2') // 2行目上端ちょうど
    expect(chart.hitTest(300, calH + totalHeight)).toBeNull() // 最終行下端ちょうど（範囲外）
    expect(chart.hitTest(300, calH + totalHeight + 500)).toBeNull() // 大きく範囲外

    // 空行のとき
    chart.rows = []
    await chart.updateComplete
    expect(chart.hitTest(300, calH + 10)).toBeNull()
  })

  it('skips redundant updates within same snap step for progress, deadline, and task creation drags, and invalidates constraint guide cache', async () => {
    // 1. gantt-bar 進捗ドラッグ・期限ドラッグのスナップ不変スキップ
    const bar = new GanttBarElement()
    bar.option = {
      calendar: { start: new Date(2026, 0, 1), end: new Date(2026, 1, 1), pxPerDay: 50 },
      snapDuration: 1440,
      progress: { enabled: true, editable: true, snapStep: 10 },
      deadline: { enabled: true, editable: true },
    }
    bar.task = {
      id: 'b1',
      name: 'Bar 1',
      start: new Date(2026, 0, 5),
      end: new Date(2026, 0, 10),
      progress: 20,
      deadline: new Date(2026, 0, 12),
    }
    document.body.appendChild(bar)
    await bar.updateComplete

    const barInner = bar.shadowRoot?.querySelector('.bar') as HTMLElement
    barInner.getBoundingClientRect = () =>
      ({ left: 0, top: 0, right: 200, bottom: 24, width: 200, height: 24, x: 0, y: 0, toJSON: () => {} }) as DOMRect
    const progressHandle = bar.shadowRoot?.querySelector('.handle-progress') as HTMLElement
    progressHandle.setPointerCapture = vi.fn()
    progressHandle.releasePointerCapture = vi.fn()

    const barRenderSpy = vi.spyOn(bar, 'render')
    progressHandle.dispatchEvent(
      new PointerEvent('pointerdown', { clientX: 40, clientY: 10, pointerId: 1, bubbles: true }),
    )
    await bar.updateComplete
    barRenderSpy.mockClear()

    // 200px幅で snapStep=10 (1ステップ=20px): +1px, +3px の微小移動は 20% のままなので render() がスキップされる
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 41, clientY: 10, pointerId: 1 }))
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 43, clientY: 10, pointerId: 1 }))
    await bar.updateComplete
    expect(barRenderSpy).not.toHaveBeenCalled()

    // +20px (30% にスナップ) で 1 回だけ再描画されること
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 60, clientY: 10, pointerId: 1 }))
    await bar.updateComplete
    expect(barRenderSpy).toHaveBeenCalledTimes(1)
    window.dispatchEvent(new PointerEvent('pointerup', { clientX: 60, clientY: 10, pointerId: 1 }))
    await bar.updateComplete

    // 期限ドラッグ: 1日=50px。閾値超え(+5px)は同日スナップ初回 1 回のみ、+8px は同日なのでスキップ、+52px で翌日へ更新
    const deadlineMarker = bar.shadowRoot?.querySelector('.deadline-marker') as HTMLElement
    deadlineMarker.setPointerCapture = vi.fn()
    deadlineMarker.releasePointerCapture = vi.fn()
    barRenderSpy.mockClear()
    deadlineMarker.dispatchEvent(
      new PointerEvent('pointerdown', { clientX: 100, clientY: 10, pointerId: 2, bubbles: true }),
    )
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 105, clientY: 10, pointerId: 2 }))
    await bar.updateComplete
    expect(barRenderSpy).toHaveBeenCalledTimes(1)
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 108, clientY: 10, pointerId: 2 }))
    await bar.updateComplete
    expect(barRenderSpy).toHaveBeenCalledTimes(1) // スナップ不変でスキップ
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 152, clientY: 10, pointerId: 2 }))
    await bar.updateComplete
    expect(barRenderSpy).toHaveBeenCalledTimes(2) // 翌日へスナップ
    window.dispatchEvent(new PointerEvent('pointerup', { clientX: 152, clientY: 10, pointerId: 2 }))

    // 2. task-create-controller: 同一スナップ範囲内の微小移動で invalidateLayoutCache を連打しないこと
    const chart = new GanttChartElement()
    chart.rows = [{ id: 'row-1', name: 'Row 1', tasks: [] }]
    chart.option = {
      calendar: { start: new Date(2026, 3, 1), end: new Date(2026, 3, 30), pxPerDay: 50 },
      rowHeader: { width: 100 },
      taskCreation: true,
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    const container = chart.shadowRoot?.querySelector('.scroll-container') as HTMLElement
    container.getBoundingClientRect = () =>
      ({ left: 0, top: 0, right: 1000, bottom: 500, width: 1000, height: 500, x: 0, y: 0, toJSON: () => {} }) as DOMRect

    const invalidateSpy = vi.spyOn(chart, 'invalidateLayoutCache')
    container.dispatchEvent(
      new PointerEvent('pointerdown', { clientX: 200, clientY: 15, button: 0, altKey: true, bubbles: true, composed: true }),
    )
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 220, clientY: 15 }))
    expect(invalidateSpy).toHaveBeenCalledTimes(1)
    // 同じ日スナップ範囲内の微小移動 → invalidateLayoutCache は増えない
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 225, clientY: 15 }))
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 230, clientY: 15 }))
    expect(invalidateSpy).toHaveBeenCalledTimes(1)
    // 次の日へ跨ぐ (+60px) → 再度呼ばれる
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 280, clientY: 15 }))
    expect(invalidateSpy).toHaveBeenCalledTimes(2)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))

    // 3. constraint-drag-guide: rows 変更時に制約キャッシュが無効化され新しい制約日が反映されること
    chart.rows = [
      {
        id: 'row-1',
        name: 'Row 1',
        tasks: [
          {
            id: 'c1',
            name: 'C1',
            start: new Date(2026, 3, 10),
            end: new Date(2026, 3, 14),
            constraintType: 'SNET',
            constraintDate: new Date(2026, 3, 8),
          },
          {
            id: 'c2',
            name: 'C2',
            start: new Date(2026, 3, 12),
            end: new Date(2026, 3, 16),
          },
        ],
      },
    ]
    await chart.updateComplete
    const guide = (chart as any)._taskDragController.constraintGuide
    guide.updateFromTaskUpdate({
      id: 'c1',
      start: new Date(2026, 3, 9),
      end: new Date(2026, 3, 13),
      dx: -50,
      dy: 0,
      isDragging: true,
      selectedTaskIds: ['c1', 'c2'],
    })
    expect(guide.activeState?.snet?.boundaryDate.getDate()).toBe(8)

    // rows を新しい制約日 (4/5) に差し替え → キャッシュ無効化され新しい境界日が使われること
    chart.rows = [
      {
        id: 'row-1',
        name: 'Row 1',
        tasks: [
          {
            ...chart.rows[0].tasks[0],
            constraintDate: new Date(2026, 3, 5),
          },
          chart.rows[0].tasks[1],
        ],
      },
    ]
    await chart.updateComplete
    guide.updateFromTaskUpdate({
      id: 'c1',
      start: new Date(2026, 3, 9),
      end: new Date(2026, 3, 13),
      dx: -50,
      dy: 0,
      isDragging: true,
      selectedTaskIds: ['c1', 'c2'],
    })
    expect(guide.activeState?.snet?.boundaryDate.getDate()).toBe(5)
    guide.clear()
  })

  it('invalidates calendar showTimeDays cache on zoom, updates cornerContent dynamically, and manages plugin hook flags accurately', async () => {
    const chart = new GanttChartElement()
    chart.rows = [{ id: 'r1', name: 'Row 1', tasks: [] }]
    chart.option = {
      calendar: {
        start: new Date(2026, 0, 1, 0, 0),
        end: new Date(2026, 0, 3, 0, 0),
        pxPerDay: 240,
        showTime: true,
      },
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    const cal = chart.shadowRoot?.querySelector('gantt-calendar') as GanttCalendarElement
    await cal.updateComplete
    const dayCellBefore = cal.shadowRoot?.querySelector('.day-cell') as HTMLElement
    expect(dayCellBefore.style.width).toBe('240px')

    // pxPerDay を 2 倍に変更 → showTimeDays キャッシュが無効化され幅が 480px になること
    chart.option = {
      ...chart.option,
      calendar: { ...chart.option.calendar, pxPerDay: 480 },
      customRendering: {
        cornerContent: () => {
          const el = document.createElement('span')
          el.textContent = 'CORNER-V1'
          return el
        },
      },
    }
    await chart.updateComplete
    await cal.updateComplete
    const dayCellAfter = cal.shadowRoot?.querySelector('.day-cell') as HTMLElement
    expect(dayCellAfter.style.width).toBe('480px')
    expect(cal.shadowRoot?.querySelector('.corner-content-root')?.textContent).toBe('CORNER-V1')

    // PluginManager フックフラグキャッシュ検証
    const calcSpy = vi.spyOn(chart, 'calculateLayout')
    const scrollContainer = chart.shadowRoot?.querySelector('.scroll-container') as HTMLElement
    // プラグイン未登録時は scroll で emitViewportChange 内の calculateLayout が呼ばれないこと
    scrollContainer.scrollLeft = 5
    scrollContainer.dispatchEvent(new Event('scroll'))
    expect(calcSpy).not.toHaveBeenCalled()

    // onViewportChange / afterRender を持つプラグインを登録 → 即座にフック有効化されること
    const onViewportChange = vi.fn()
    const afterRender = vi.fn()
    chart.use({
      name: 'perf-hook-test',
      hooks: { onViewportChange, afterRender },
    })
    scrollContainer.scrollLeft = 10
    scrollContainer.dispatchEvent(new Event('scroll'))
    expect(onViewportChange).toHaveBeenCalledTimes(1)

    chart.requestUpdate()
    await chart.updateComplete
    expect(afterRender).toHaveBeenCalled()

    // destroy() 後はフックフラグがリセットされ呼ばれないこと
    onViewportChange.mockClear()
    afterRender.mockClear()
    chart.pluginManager.destroy()
    scrollContainer.scrollLeft = 15
    scrollContainer.dispatchEvent(new Event('scroll'))
    expect(onViewportChange).not.toHaveBeenCalled()
    expect(chart.pluginManager.hasViewportChangeHooks()).toBe(false)
    expect(chart.pluginManager.hasOverlayRenderers()).toBe(false)
  })

  it('aggregates baseline across 3-level auto summary, handles 3-node cycles in WBS helpers, and preserves empty-last stable hierarchical sort', async () => {
    // 1. 3階層ネスト自動サマリーの baseline 集約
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
            start: new Date(2026, 0, 2),
            end: new Date(2026, 0, 4),
            baseline: { start: new Date(2026, 0, 1), end: new Date(2026, 0, 3), progress: 80 }, // 2日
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
            start: new Date(2026, 0, 5),
            end: new Date(2026, 0, 9),
            baseline: { start: new Date(2026, 0, 3), end: new Date(2026, 0, 9), progress: 20 }, // 6日
          },
        ],
      },
    ]
    const chart = new GanttChartElement()
    chart.rows = rows
    chart.option = {
      calendar: { start: new Date(2026, 0, 1), end: new Date(2026, 1, 1), pxPerDay: 30 },
      tree: { enabled: true, autoSummary: true },
      baseline: { enabled: true },
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    const rootSummary = chart.displayRows.find((r) => r.id === 'root')!.tasks[0]
    expect(rootSummary.baseline?.start.getTime()).toBe(new Date(2026, 0, 1).getTime())
    expect(rootSummary.baseline?.end.getTime()).toBe(new Date(2026, 0, 9).getTime())
    // 加重平均 baseline progress: (80*2 + 20*6) / 8 = 280 / 8 = 35%
    expect(rootSummary.baseline?.progress).toBe(35)

    // 2. 3ノード循環参照 & 自己参照での computeRowLevels / computeVisibleTreeRows 安全性
    const cyclicRows: GanttRow[] = [
      { id: 'a', parentId: 'c', name: 'A', tasks: [] },
      { id: 'b', parentId: 'a', name: 'B', tasks: [] },
      { id: 'c', parentId: 'b', name: 'C', collapsed: true, tasks: [] },
      { id: 'self', parentId: 'self', name: 'Self', tasks: [] },
    ]
    const cyclicLevels = computeRowLevels(cyclicRows)
    expect(cyclicLevels.size).toBe(4)
    expect(cyclicLevels.get('self')).toBe(0)
    const visibleCyclic = computeVisibleTreeRows(cyclicRows)
    expect(visibleCyclic.some((r) => r.id === 'self')).toBe(true)

    // 3. シュワルツ変換後のソート: 空値末尾配置 & 同値行の元順序維持（安定ソート）
    const sortRows: GanttRow[] = [
      { id: 's1', name: 'A', tasks: [{ id: 'st1', name: 'ST1', start: new Date(2026, 0, 5), end: new Date(2026, 0, 7) }] },
      { id: 's2', name: 'Empty', tasks: [] },
      { id: 's3', name: 'B', tasks: [{ id: 'st3', name: 'ST3', start: new Date(2026, 0, 5), end: new Date(2026, 0, 7) }] },
      { id: 's4', name: 'C', tasks: [{ id: 'st4', name: 'ST4', start: new Date(2026, 0, 2), end: new Date(2026, 0, 4) }] },
    ]
    const startCol = normalizeGridColumns([{ id: 'startDate' }])[0]
    const asc = sortGridRowsHierarchically(sortRows, startCol, 'asc')
    expect(asc.map((r) => r.id)).toEqual(['s4', 's1', 's3', 's2']) // s1 -> s3 の安定順、空値 s2 は末尾
    const desc = sortGridRowsHierarchically(sortRows, startCol, 'desc')
    expect(desc.map((r) => r.id)).toEqual(['s1', 's3', 's4', 's2']) // 降順でも空値 s2 は末尾、同値 s1 -> s3 維持
  })

  it('caches float and progress-line computations and invalidates on rows or option changes', async () => {
    const rows: GanttRow[] = [
      {
        id: 'r1',
        name: 'Task 1',
        tasks: [
          {
            id: 't1',
            name: 'Task 1',
            start: new Date(2026, 3, 1),
            end: new Date(2026, 3, 6),
            progress: 40,
          },
        ],
      },
      {
        id: 'r2',
        name: 'Task 2',
        tasks: [
          {
            id: 't2',
            name: 'Task 2',
            start: new Date(2026, 3, 8),
            end: new Date(2026, 3, 15),
            dependencies: ['t1'],
            progress: 20,
          },
        ],
      },
    ]

    const chart = new GanttChartElement()
    chart.rows = rows
    chart.option = {
      calendar: { start: new Date(2026, 3, 1), end: new Date(2026, 3, 30), pxPerDay: 30 },
      float: { enabled: true },
      progressLine: { enabled: true, baseDate: new Date(2026, 3, 10) },
    }
    document.body.appendChild(chart)
    await chart.updateComplete

    const floatRes1 = chart.getTaskFloats()
    const floatRes2 = chart.getTaskFloats()
    expect(floatRes2).toBe(floatRes1) // cache hit returns identical reference

    const plRep1 = chart.getProgressLineReport()
    const plRep2 = chart.getProgressLineReport()
    expect(plRep2).toBe(plRep1) // cache hit returns identical reference

    // Change rows reference => cache invalidates
    chart.rows = [
      rows[0],
      {
        ...rows[1],
        tasks: [{ ...rows[1].tasks[0], end: new Date(2026, 3, 20) }],
      },
    ]
    await chart.updateComplete
    const floatRes3 = chart.getTaskFloats()
    expect(floatRes3).not.toBe(floatRes1)
    const plRep3 = chart.getProgressLineReport()
    expect(plRep3).not.toBe(plRep1)

    chart.remove()
  })
})
