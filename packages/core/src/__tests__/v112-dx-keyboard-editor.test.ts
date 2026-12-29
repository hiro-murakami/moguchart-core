import { afterEach, describe, expect, it, vi } from 'vitest'
import '../components/gantt-chart.js'
import type { GanttChartElement } from '../components/gantt-chart.js'
import type { GanttChartOption, GanttRow } from '../core/types.js'
import { enLocale } from '../core/i18n.js'

function createHierarchyRows(): GanttRow[] {
  return [
    {
      id: 'parent-1',
      name: 'Parent Phase',
      collapsed: true,
      tasks: [],
    },
    {
      id: 'child-1',
      parentId: 'parent-1',
      name: 'Child Task',
      tasks: [
        {
          id: 'task-1',
          name: 'Design',
          start: new Date(2026, 3, 2),
          end: new Date(2026, 3, 5),
          progress: 20,
          meta: { owner: 'alice' },
        },
      ],
      meta: { category: 'design' },
    },
    {
      id: 'row-2',
      name: 'Second Row',
      tasks: [
        {
          id: 'task-2',
          name: 'Implement',
          start: new Date(2026, 3, 6),
          end: new Date(2026, 3, 10),
        },
      ],
    },
  ]
}

function createChart(
  rows: GanttRow[] = createHierarchyRows(),
  optionOverride: Partial<GanttChartOption> = {},
): GanttChartElement {
  const el = document.createElement('gantt-chart') as GanttChartElement
  el.rows = rows
  el.option = {
    calendar: {
      start: new Date(2026, 3, 1),
      end: new Date(2026, 3, 30),
      pxPerDay: 40,
    },
    zoom: { enabled: true },
    history: { enabled: true },
    ...optionOverride,
  }
  document.body.appendChild(el)
  return el
}

describe('v1.12 Keyboard, Undo/Redo, Navigation, ::part(), DX APIs & Multiselect', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    document.querySelectorAll('.moguchart-multiselect-popover').forEach((el) => el.remove())
  })

  it('records keyboard task move (Shift+Arrow) and keyboard resize (Alt+Shift+Arrow) in Undo/Redo history with i18n description', async () => {
    const rows: GanttRow[] = [
      {
        id: 'row-1',
        name: 'Row 1',
        tasks: [
          {
            id: 't1',
            name: 'Task 1',
            start: new Date(2026, 3, 5),
            end: new Date(2026, 3, 8),
          },
        ],
      },
    ]
    const chart = createChart(rows, { locale: enLocale })
    await chart.updateComplete

    chart.selectedTasks = new Set(['t1'])
    chart.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }),
    )
    await chart.updateComplete

    expect(chart.rows[0].tasks[0].start.getDate()).toBe(6)
    expect(chart.rows[0].tasks[0].end.getDate()).toBe(9)
    expect(chart.canUndo).toBe(true)
    expect(chart.historyManager.state.lastCommand?.description).toBe('Move task')

    // Undo restores original dates
    await chart.undo()
    await chart.updateComplete
    expect(chart.rows[0].tasks[0].start.getDate()).toBe(5)
    expect(chart.rows[0].tasks[0].end.getDate()).toBe(8)

    // Alt+Shift+ArrowRight resizes end date and records command
    chart.selectedTasks = new Set(['t1'])
    chart.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        shiftKey: true,
        altKey: true,
        bubbles: true,
      }),
    )
    await chart.updateComplete

    expect(chart.rows[0].tasks[0].start.getDate()).toBe(5)
    expect(chart.rows[0].tasks[0].end.getDate()).toBe(9)
    expect(chart.historyManager.state.lastCommand?.type).toBe('task-resize')
    expect(chart.historyManager.state.lastCommand?.description).toBe('Resize task')

    await chart.undo()
    await chart.updateComplete
    expect(chart.rows[0].tasks[0].end.getDate()).toBe(8)
  })

  it('supports Ctrl/Cmd + + and Ctrl/Cmd + - zoom keyboard shortcuts', async () => {
    const chart = createChart()
    await chart.updateComplete
    const initialZoom = chart.getZoomPercent()

    chart.dispatchEvent(new KeyboardEvent('keydown', { key: '+', ctrlKey: true, bubbles: true }))
    await chart.updateComplete
    expect(chart.getZoomPercent()).toBeGreaterThan(initialZoom)

    const zoomedIn = chart.getZoomPercent()
    chart.dispatchEvent(new KeyboardEvent('keydown', { key: '-', ctrlKey: true, bubbles: true }))
    await chart.updateComplete
    expect(chart.getZoomPercent()).toBeLessThan(zoomedIn)
  })

  it('supports Home, End, and PageDown grid cell keyboard navigation', async () => {
    const rows: GanttRow[] = Array.from({ length: 15 }, (_, idx) => ({
      id: `r-${idx + 1}`,
      name: `Row ${idx + 1}`,
      tasks: [
        {
          id: `t-${idx + 1}`,
          name: `Task ${idx + 1}`,
          start: new Date(2026, 3, 2),
          end: new Date(2026, 3, 4),
        },
      ],
    }))
    const chart = createChart(rows, {
      grid: {
        enabled: true,
        columns: [{ id: 'wbs' }, { id: 'name' }, { id: 'startDate' }, { id: 'duration' }],
      },
    })
    await chart.updateComplete

    chart.selectGridCells({
      start: { rowId: 'r-1', columnId: 'name' },
      end: { rowId: 'r-1', columnId: 'name' },
    })
    chart.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
    expect(chart.getSelectedGridCells()?.end.columnId).toBe('duration')

    chart.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
    expect(chart.getSelectedGridCells()?.end.columnId).toBe('wbs')

    chart.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }))
    expect(chart.getSelectedGridCells()?.end.rowId).toBe('r-11')
  })

  it('provides scrollToDate, scrollToToday, scrollToRow, expandToRow, and getViewportState APIs', async () => {
    const chart = createChart()
    await chart.updateComplete

    // 初期状態では parent-1 が折りたたまれているので child-1 は displayRows に含まれない
    expect(chart.displayRows.some((r) => r.id === 'child-1')).toBe(false)

    const expanded = chart.expandToRow('child-1', { scroll: true, behavior: 'auto' })
    await chart.updateComplete
    expect(expanded).toBe(true)
    expect(chart.displayRows.some((r) => r.id === 'child-1')).toBe(true)

    const scrollContainer = chart.getScrollContainer()!
    Object.defineProperty(scrollContainer, 'clientWidth', { configurable: true, value: 400 })
    Object.defineProperty(scrollContainer, 'scrollWidth', { configurable: true, value: 2000 })

    chart.scrollToDate(new Date(2026, 3, 15), { align: 'start', behavior: 'auto' })
    expect(chart.currentScrollLeft).toBeGreaterThan(0)

    const vp = chart.getViewportState()
    expect(vp.scrollLeft).toBe(chart.currentScrollLeft)
    expect(vp.pxPerDay).toBe(40)
    expect(vp.zoomPercent).toBe(100)

    chart.currentTime = new Date(2026, 3, 20)
    chart.scrollToToday({ align: 'center', behavior: 'auto' })
    expect(chart.currentScrollLeft).toBeGreaterThan(0)

    expect(chart.scrollToRow('row-2', { align: 'start', behavior: 'auto' })).toBe(true)
    expect(chart.scrollToRow('non-existent')).toBe(false)
  })

  it('exposes ::part() attributes and passes second-argument context to customRendering callbacks', async () => {
    const barCtxSpy = vi.fn((task, ctx) => `${task.name}[${ctx?.theme}]`)
    const headerCtxSpy = vi.fn((row, ctx) => `${row.name}(L${ctx?.level})`)
    const rows: GanttRow[] = [
      {
        id: 'r1',
        name: 'Alpha',
        tasks: [
          {
            id: 't1',
            name: 'Build',
            start: new Date(2026, 3, 2),
            end: new Date(2026, 3, 6),
            progress: 50,
          },
        ],
      },
    ]
    const chart = createChart(rows, {
      customRendering: {
        barContent: barCtxSpy,
        rowHeaderContent: headerCtxSpy,
      },
    })
    chart.theme = 'dark'
    await chart.updateComplete

    const rowEl = chart.shadowRoot!.querySelector('gantt-row') as any
    await rowEl.updateComplete
    const barEl = rowEl.shadowRoot!.querySelector('gantt-bar') as any
    await barEl.updateComplete

    expect(chart.shadowRoot!.querySelector('[part="scroll-container"]')).toBeTruthy()
    expect(rowEl.shadowRoot!.querySelector('[part="row"]')).toBeTruthy()
    expect(rowEl.shadowRoot!.querySelector('[part="row-header"]')).toBeTruthy()
    expect(barEl.shadowRoot!.querySelector('[part="bar"]')).toBeTruthy()
    expect(barEl.shadowRoot!.querySelector('[part="progress-bar"]')).toBeTruthy()

    expect(barCtxSpy).toHaveBeenCalled()
    expect(barCtxSpy.mock.calls[0][1]).toMatchObject({
      theme: 'dark',
      isExporting: false,
      row: rows[0],
    })
    expect(headerCtxSpy).toHaveBeenCalled()
    expect(headerCtxSpy.mock.calls[0][1]).toMatchObject({
      theme: 'dark',
      isExporting: false,
      level: 0,
    })
  })

  it('supports GanttCellEditorContext.onChange and built-in multiselect grid editor', async () => {
    const rows: GanttRow[] = [
      {
        id: 'r1',
        name: 'Feature',
        tasks: [
          {
            id: 't1',
            name: 'Task',
            start: new Date(2026, 3, 2),
            end: new Date(2026, 3, 5),
          },
        ],
        ...({ tags: ['frontend'], note: 'initial' } as any),
      },
    ]

    let receivedTheme: string | undefined
    const chart = createChart(rows, {
      grid: {
        enabled: true,
        editable: true,
        columns: [
          { id: 'name' },
          {
            id: 'note',
            title: 'Note',
            field: 'note',
            editor: (ctx) => {
              receivedTheme = ctx.theme
              const input = document.createElement('input')
              input.value = String(ctx.value ?? '')
              ctx.onChange?.('synced-via-onChange')
              return input
            },
          },
          {
            id: 'tags',
            title: 'Tags',
            field: 'tags',
            editor: 'multiselect',
            editorOptions: [
              { label: 'Frontend', value: 'frontend' },
              { label: 'Backend', value: 'backend' },
              { label: 'QA', value: 'qa' },
            ],
          },
        ],
      },
    })
    chart.theme = 'dark'
    await chart.updateComplete

    // 1. Custom editor onChange syncs value for external commitCellEdit()
    expect(chart.startCellEdit('r1', 'note')).toBe(true)
    await chart.updateComplete
    const rowEl = chart.shadowRoot!.querySelector('gantt-row') as any
    await rowEl.updateComplete
    expect(receivedTheme).toBe('dark')
    expect(chart.commitCellEdit()).toBe(true)
    await chart.updateComplete
    expect((chart.rows[0] as any).note).toBe('synced-via-onChange')

    // 2. Built-in multiselect editor opens popover, toggles checkbox, and commits array
    expect(chart.startCellEdit('r1', 'tags')).toBe(true)
    await chart.updateComplete
    await rowEl.updateComplete

    const popover = document.querySelector('.moguchart-multiselect-popover') as HTMLElement
    expect(popover).toBeTruthy()
    const checkboxes = Array.from(popover.querySelectorAll('input[type="checkbox"]')) as HTMLInputElement[]
    expect(checkboxes.length).toBe(3)
    expect(checkboxes[0].checked).toBe(true)

    // Toggle 'backend' on
    checkboxes[1].checked = true
    checkboxes[1].dispatchEvent(new Event('change'))
    const applyBtn = Array.from(popover.querySelectorAll('button')).pop() as HTMLButtonElement
    applyBtn.click()
    await chart.updateComplete

    expect((chart.rows[0] as any).tags).toEqual(['frontend', 'backend'])
    expect(document.querySelector('.moguchart-multiselect-popover')).toBeNull()
  })

  it('cleans up active pointer/drag listeners and popovers safely on unmount', async () => {
    const removeSpy = vi.spyOn(window, 'removeEventListener')
    const chart = createChart(
      [
        {
          id: 'r1',
          name: 'Row',
          tasks: [
            {
              id: 't1',
              name: 'Task',
              start: new Date(2026, 3, 2),
              end: new Date(2026, 3, 5),
            },
          ],
          ...({ tags: ['a'] } as any),
        },
      ],
      {
        grid: {
          enabled: true,
          editable: true,
          columns: [
            { id: 'name' },
            {
              id: 'tags',
              field: 'tags',
              editor: 'multiselect',
              editorOptions: [{ label: 'A', value: 'a' }],
            },
          ],
        },
      },
    )
    await chart.updateComplete
    const rowEl = chart.shadowRoot!.querySelector('gantt-row') as any
    await rowEl.updateComplete

    chart.startCellEdit('r1', 'tags')
    await chart.updateComplete
    await rowEl.updateComplete
    expect(document.querySelector('.moguchart-multiselect-popover')).toBeTruthy()

    // Unmount chart while multiselect popover is open
    chart.remove()
    expect(document.querySelector('.moguchart-multiselect-popover')).toBeNull()
    expect(removeSpy).toHaveBeenCalled()
    removeSpy.mockRestore()
  })
})
