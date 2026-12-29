import { describe, expect, it } from 'vitest'
import ExcelJS from 'exceljs'
import { GanttChartElement } from '@mogura/moguchart-core'
import { exportGanttToExcel } from '../export.js'
import { generateTimelineList, getTimelineCellBgColor } from '../utils.js'

async function readWorkbookFromBlob(blob: Blob): Promise<ExcelJS.Workbook> {
  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as ArrayBuffer)
    reader.onerror = () => reject(reader.error)
    reader.readAsArrayBuffer(blob)
  })
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(buffer)
  return wb
}

describe('@mogura/moguchart-plugin-excel v1.12 parity enhancements', () => {
  it('supports workingDays, deadline, baselineStart, baselineEnd, totalFloat, and freeFloat columns', async () => {
    const chart = new GanttChartElement()
    chart.option = {
      calendar: {
        start: new Date(2026, 3, 1),
        end: new Date(2026, 3, 20),
        pxPerDay: 40,
        calendarMode: 'weekends',
        nonWorkingDays: [0, 6],
      },
      float: { enabled: true },
    }
    chart.rows = [
      {
        id: 'r1',
        name: 'Phase 1',
        tasks: [
          {
            id: 't1',
            name: 'Task A',
            start: new Date(2026, 3, 1), // Wed
            end: new Date(2026, 3, 6), // Mon 00:00 (Wed, Thu, Fri = 3 working days)
            deadline: new Date(2026, 3, 8),
            baseline: {
              start: new Date(2026, 3, 1),
              end: new Date(2026, 3, 4),
            },
          },
          {
            id: 't2',
            name: 'Task B',
            start: new Date(2026, 3, 8),
            end: new Date(2026, 3, 11),
            dependencies: ['t1'],
          },
        ],
      },
    ]

    const blob = await exportGanttToExcel(chart, {
      download: false,
      columns: [
        { key: 'taskName', header: 'Task' },
        { key: 'workingDays', header: 'Working Days' },
        { key: 'deadline', header: 'Deadline' },
        { key: 'baselineStart', header: 'Baseline Start' },
        { key: 'baselineEnd', header: 'Baseline End' },
        { key: 'totalFloat', header: 'Total Float' },
        { key: 'freeFloat', header: 'Free Float' },
      ],
    })

    const wb = await readWorkbookFromBlob(blob)
    const ws = wb.worksheets[0]
    const rowA = ws.getRow(3)
    expect(rowA.getCell(1).value).toBe('Task A')
    expect(rowA.getCell(2).value).toBe(3)
    expect(rowA.getCell(3).value).toBeInstanceOf(Date)
    expect(rowA.getCell(4).value).toBeInstanceOf(Date)
    expect(rowA.getCell(5).value).toBeInstanceOf(Date)
    expect(typeof rowA.getCell(6).value).toBe('number')
    expect(typeof rowA.getCell(7).value).toBe('number')
  })

  it('respects active filter and collapsed WBS rows when respectFilter / respectCollapsed are true', async () => {
    const chart = new GanttChartElement()
    chart.option = {
      calendar: {
        start: new Date(2026, 3, 1),
        end: new Date(2026, 3, 10),
        pxPerDay: 40,
      },
      filter: { query: 'Alpha' },
    }
    chart.rows = [
      {
        id: 'parent',
        name: 'Alpha Parent',
        collapsed: true,
        tasks: [
          { id: 'tp', name: 'Alpha Summary', start: new Date(2026, 3, 1), end: new Date(2026, 3, 5) },
        ],
      },
      {
        id: 'child',
        parentId: 'parent',
        name: 'Alpha Child',
        tasks: [
          { id: 'tc', name: 'Alpha Subtask', start: new Date(2026, 3, 2), end: new Date(2026, 3, 4) },
        ],
      },
      {
        id: 'other',
        name: 'Beta Unrelated',
        tasks: [
          { id: 'tb', name: 'Beta Task', start: new Date(2026, 3, 3), end: new Date(2026, 3, 6) },
        ],
      },
    ]

    // デフォルト（両方 false）は全3行出力
    const allWb = await readWorkbookFromBlob(await exportGanttToExcel(chart, { download: false }))
    expect(allWb.worksheets[0].rowCount).toBe(5) // 2 header + 3 tasks

    // respectFilter: true は Beta を除外（Alpha 2件のみ）
    const filteredWb = await readWorkbookFromBlob(
      await exportGanttToExcel(chart, { download: false, respectFilter: true }),
    )
    expect(filteredWb.worksheets[0].rowCount).toBe(4) // 2 header + 2 tasks

    // respectFilter + respectCollapsed: true は折りたたまれた child も除外（Alpha Parent 1件のみ）
    const collapsedWb = await readWorkbookFromBlob(
      await exportGanttToExcel(chart, {
        download: false,
        respectFilter: true,
        respectCollapsed: true,
      }),
    )
    expect(collapsedWb.worksheets[0].rowCount).toBe(3) // 2 header + 1 task
  })

  it('applies custom nonWorkingDays, holiday metadata color, and showTimeRanges to timeline cells', () => {
    const timeline = generateTimelineList(
      new Date(2026, 3, 1), // Wed
      new Date(2026, 3, 5), // Sun
      'day',
      true,
      undefined,
      1,
      (d) => (d.getDate() === 2 ? { name: 'Special Holiday', color: '#FDE68A' } : false),
      'ja',
      [3], // 水曜定休
      [
        {
          id: 'tr1',
          name: 'Sprint 1',
          start: new Date(2026, 3, 3),
          end: new Date(2026, 3, 4),
          color: '#DCFCE7',
        },
      ],
    )

    // 4/1 (水): カスタム非営業曜日
    expect(timeline[0].isNonWorkingDay).toBe(true)
    expect(getTimelineCellBgColor(timeline[0], 'FFFEE2E2', 'day')).toBe('FFEFF6FF')

    // 4/2 (木): カスタム色付き祝日
    expect(timeline[1].isHoliday).toBe(true)
    expect(getTimelineCellBgColor(timeline[1], 'FFFEE2E2', 'day')).toBe('FFFDE68A')

    // 4/3 (金): TimeRange ハイライト
    expect(timeline[2].timeRangeColor).toBe('FFDCFCE7')
    expect(getTimelineCellBgColor(timeline[2], 'FFFEE2E2', 'day')).toBe('FFDCFCE7')
  })
})
