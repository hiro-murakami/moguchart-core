import ExcelJS from 'exceljs'
import {
  computeScheduleFloats,
  countWorkingDays,
  type AutoScheduleOptions,
  type GanttChartElement,
  type GanttTask,
  type TaskFloatInfo,
} from '@mogura/moguchart-core'
import type {
  ExportExcelOptions,
  ExcelExportColumn,
  ExcelTimelineScale,
  ExcelLocale,
} from './types.js'
import {
  hexToArgb,
  sanitizeSheetName,
  sanitizeExcelFormulaString,
  getTimelineRange,
  generateTimelineList,
  detectTimelineScale,
  detectTimelineColumnWidth,
  detectColumnsPerUnit,
  extractTaskBarColor,
  getContrastArgb,
  getTimelineCellBgColor,
  calculateWbsHierarchy,
  resolveExportRows,
  downloadBlob,
  toExcelDate,
  type FlatRowItem,
  type TimelineItem,
} from './utils.js'
import { resolveExcelLocale, jaLocale } from './i18n.js'

/**
 * デフォルトの標準カラム定義（多言語・カスタムロケール対応）
 */
export function getDefaultColumns(
  scale: ExcelTimelineScale = 'day',
  locale: ExcelLocale = 'ja'
): ExcelExportColumn[] {
  const isMonth = scale === 'month'
  const isHour = scale === 'hour'
  const localeDef = resolveExcelLocale(locale)
  const cols = localeDef.columns || jaLocale.columns!
  const defaultCols = jaLocale.columns!

  const getStartHeader = () => {
    if (isMonth) return cols.start?.month || defaultCols.start!.month!
    if (isHour) return cols.start?.hour || defaultCols.start!.hour!
    return cols.start?.day || defaultCols.start!.day!
  }

  const getEndHeader = () => {
    if (isMonth) return cols.end?.month || defaultCols.end!.month!
    if (isHour) return cols.end?.hour || defaultCols.end!.hour!
    return cols.end?.day || defaultCols.end!.day!
  }

  const getDateFormat = () => {
    if (isMonth) return cols.dateFormat?.month || defaultCols.dateFormat!.month!
    if (isHour) return cols.dateFormat?.hour || defaultCols.dateFormat!.hour!
    return cols.dateFormat?.day || defaultCols.dateFormat!.day!
  }

  const getDurationNumFmt = () => {
    if (isHour) return cols.duration?.hourNumFmt || defaultCols.duration!.hourNumFmt!
    return cols.duration?.dayNumFmt || defaultCols.duration!.dayNumFmt!
  }

  return [
    { key: 'taskNo', header: cols.taskNo || defaultCols.taskNo || 'No.', width: 6, align: 'center' },
    { key: 'wbs', header: cols.wbs || defaultCols.wbs || 'WBS', width: 9, align: 'center' },
    {
      key: 'rowName',
      header: cols.rowName || defaultCols.rowName || 'カテゴリ/行',
      width: 18,
      align: 'left',
    },
    {
      key: 'taskName',
      header: cols.taskName || defaultCols.taskName || 'タスク名',
      width: 28,
      align: 'left',
    },
    {
      key: 'start',
      header: getStartHeader(),
      width: isMonth ? 11 : isHour ? 18 : 13,
      align: 'center',
      numFmt: getDateFormat(),
    },
    {
      key: 'end',
      header: getEndHeader(),
      width: isMonth ? 11 : isHour ? 18 : 13,
      align: 'center',
      numFmt: getDateFormat(),
    },
    {
      key: 'duration',
      header: cols.duration?.header || defaultCols.duration?.header || '期間',
      width: 10,
      align: 'right',
      numFmt: getDurationNumFmt(),
    },
    {
      key: 'progress',
      header: cols.progress || defaultCols.progress || '進捗',
      width: 10,
      align: 'right',
      numFmt: '0%',
    },
    {
      key: 'dependencies',
      header: cols.dependencies || defaultCols.dependencies || '先行タスク',
      width: 14,
      align: 'left',
    },
  ]
}

/**
 * ガントチャートデータをExcel (.xlsx) 形式でエクスポートするメイン関数
 */
export async function exportGanttToExcel(
  chart: GanttChartElement,
  options: ExportExcelOptions = {}
): Promise<Blob> {
  const allRows = chart.rows || []
  const rows = resolveExportRows(chart, allRows, {
    respectFilter: options.respectFilter,
    respectCollapsed: options.respectCollapsed,
  })
  const filename = options.filename || 'gantt-chart.xlsx'
  const localeDef = resolveExcelLocale(options.locale, chart)
  const defaultSheetName = localeDef.sheets?.gantt || '工程表'
  const sheetName = sanitizeSheetName(
    options.sheetName || defaultSheetName,
    defaultSheetName,
    31
  )
  const themeArgb = hexToArgb(options.themeColor, 'FF3B82F6')
  const scale = detectTimelineScale(chart, options.timelineScale)
  const defaultCols = getDefaultColumns(scale, localeDef)
  const rawColumns =
    typeof options.columns === 'function'
      ? options.columns(defaultCols)
      : options.columns && options.columns.length > 0
        ? options.columns
        : defaultCols
  const hasExplicitExcelPinned = rawColumns.some((c) => c.pinned === true || c.pinned === 'left')
  const columns = hasExplicitExcelPinned
    ? [
        ...rawColumns.filter((c) => c.pinned === true || c.pinned === 'left'),
        ...rawColumns.filter((c) => c.pinned !== true && c.pinned !== 'left'),
      ]
    : rawColumns

  const resolvedFrozenColumns = (() => {
    if (typeof options.frozenColumns === 'number') {
      return Math.max(0, Math.min(columns.length, Math.floor(options.frozenColumns)))
    }
    if (hasExplicitExcelPinned) {
      return columns.filter((c) => c.pinned === true || c.pinned === 'left').length
    }
    const gridCols = chart.option?.grid?.columns
    if (Array.isArray(gridCols)) {
      const visibleGridCols = gridCols.filter((c) => c && c.visible !== false)
      const pinnedGridCols = visibleGridCols.filter((c) => c.pinned === true || c.pinned === 'left')
      if (pinnedGridCols.length > 0 && pinnedGridCols.length < visibleGridCols.length) {
        const pinnedExcelKeys = new Set<string>()
        for (const gc of pinnedGridCols) {
          if (gc.id === 'wbs') {
            pinnedExcelKeys.add('taskNo')
            pinnedExcelKeys.add('wbs')
          } else if (gc.id === 'name') {
            pinnedExcelKeys.add('rowName')
            pinnedExcelKeys.add('taskName')
          } else if (gc.id === 'startDate' || gc.id === 'startMonth' || gc.id === 'startDateTime') {
            pinnedExcelKeys.add('start')
          } else if (gc.id === 'endDate' || gc.id === 'endMonth' || gc.id === 'endDateTime') {
            pinnedExcelKeys.add('end')
          } else if (gc.id === 'duration' || gc.id === 'workingDays') {
            pinnedExcelKeys.add('duration')
          } else if (gc.id === 'progress') {
            pinnedExcelKeys.add('progress')
          }
          pinnedExcelKeys.add(gc.id)
          if (gc.field) pinnedExcelKeys.add(gc.field)
        }
        const matchedCount = columns.filter((ec) => ec.key && pinnedExcelKeys.has(ec.key)).length
        if (matchedCount > 0) return matchedCount
      }
    }
    return columns.length
  })()

  const flatItems = calculateWbsHierarchy(rows)
  const columnsPerUnit = detectColumnsPerUnit(chart, options, scale)
  const isHoliday = options.isHoliday ?? chart.option?.calendar?.isHoliday
  const nonWorkingDays = options.nonWorkingDays ?? chart.option?.calendar?.nonWorkingDays
  const holidayArgb = hexToArgb(options.holidayColor, 'FFFEE2E2')
  const { startDate, endDate } = getTimelineRange(rows, options, scale, chart.option?.calendar)
  const columnWidth = detectTimelineColumnWidth(chart, options.timelineColumnWidth, scale, columnsPerUnit)
  const activeTimeRanges = options.showTimeRanges ? chart.option?.calendar?.timeRanges : undefined
  const timelineList = generateTimelineList(
    startDate,
    endDate,
    scale,
    options.includeWeekends ?? true,
    columnWidth,
    columnsPerUnit,
    isHoliday,
    localeDef,
    nonWorkingDays,
    activeTimeRanges
  )

  const workingDayOptions: AutoScheduleOptions = {
    calendarMode: chart.option?.calendar?.calendarMode,
    isHoliday,
    nonWorkingDays,
  }

  const needsFloat = columns.some((c) => c.key === 'totalFloat' || c.key === 'freeFloat')
  const floatMap: ReadonlyMap<string, TaskFloatInfo> | null = needsFloat
    ? (typeof (chart as any).getTaskFloats === 'function'
        ? (chart as any).getTaskFloats().floats
        : computeScheduleFloats(allRows, {
            calendarMode: chart.option?.calendar?.calendarMode,
            isHoliday,
            nonWorkingDays,
            includeIndependentTasks: chart.option?.float?.includeIndependentTasks,
            respectConstraints: chart.option?.float?.respectConstraints,
            respectDeadlines: chart.option?.float?.respectDeadlines,
            projectEndDate: chart.option?.float?.projectEndDate,
          }).floats)
    : null

  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Moguchart'
  workbook.created = new Date()

  buildTimelineSheet(
    workbook,
    sheetName,
    flatItems,
    columns,
    timelineList,
    themeArgb,
    holidayArgb,
    options,
    scale,
    resolvedFrozenColumns,
    workingDayOptions,
    floatMap,
    localeDef
  )

  // ワークブックをバッファに書き出し
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })

  // 自動ダウンロード（ブラウザ環境）
  if (options.download !== false) {
    downloadBlob(blob, filename)
  }

  return blob
}

/**
 * タイムライン付きガントチャートシートを構築する
 */
function buildTimelineSheet(
  workbook: ExcelJS.Workbook,
  sheetName: string,
  flatItems: FlatRowItem[],
  columns: ExcelExportColumn[],
  timelineList: TimelineItem[],
  themeArgb: string,
  holidayArgb: string,
  options: ExportExcelOptions,
  scale: ExcelTimelineScale = 'day',
  frozenColumns?: number,
  workingDayOptions?: AutoScheduleOptions,
  floatMap?: ReadonlyMap<string, TaskFloatInfo> | null,
  localeDef?: ReturnType<typeof resolveExcelLocale>
): void {
  const ws = workbook.addWorksheet(sheetName, {
    views: [{ state: 'frozen', xSplit: frozenColumns ?? columns.length, ySplit: 2 }],
  })

  // 列設定（テーブル部分）
  columns.forEach((col, idx) => {
    ws.getColumn(idx + 1).width = col.width || 15
  })

  // 列設定（タイムライン部分）
  timelineList.forEach((item, idx) => {
    ws.getColumn(columns.length + idx + 1).width = item.width || 4.2
  })

  // --- ヘッダー行 1 (テーブルヘッダー & グループヘッダーマージ) ---
  const headerRow1 = ws.getRow(1)
  headerRow1.height = 22
  const shouldSanitizeFormulas = options.sanitizeFormulas !== false

  columns.forEach((col, idx) => {
    const cell = headerRow1.getCell(idx + 1)
    cell.value =
      shouldSanitizeFormulas && typeof col.header === 'string'
        ? sanitizeExcelFormulaString(col.header)
        : col.header
    applyHeaderStyle(cell, themeArgb)
  })

  // 年月/年/日付ごとのグループマージ
  let currentGroup = ''
  let groupStartIndex = -1
  timelineList.forEach((d, idx) => {
    const group = d.groupLabel
    const colIndex = columns.length + idx + 1
    if (group !== currentGroup) {
      if (groupStartIndex !== -1 && colIndex - 1 > groupStartIndex) {
        ws.mergeCells(1, groupStartIndex, 1, colIndex - 1)
      }
      currentGroup = group
      groupStartIndex = colIndex
      const cell = headerRow1.getCell(colIndex)
      cell.value = group
      applyDateHeaderGroupStyle(cell, themeArgb)
    } else {
      const cell = headerRow1.getCell(colIndex)
      applyDateHeaderGroupStyle(cell, themeArgb)
    }
  })
  if (groupStartIndex !== -1 && columns.length + timelineList.length >= groupStartIndex) {
    ws.mergeCells(1, groupStartIndex, 1, columns.length + timelineList.length)
  }

  // --- ヘッダー行 2 (テーブルヘッダーマージ & サブヘッダー) ---
  const headerRow2 = ws.getRow(2)
  headerRow2.height = 24

  columns.forEach((_, idx) => {
    ws.mergeCells(1, idx + 1, 2, idx + 1)
  })

  timelineList.forEach((d, idx) => {
    const colIndex = columns.length + idx + 1
    const cell = headerRow2.getCell(colIndex)
    cell.value = d.subLabel
    applyTimelineSubHeaderStyle(cell, d, options.highlightToday ?? true, holidayArgb, scale)
  })

  // 時間単位で1時間に複数列ある場合、サブヘッダー（行2）を1時間ごとにセル結合
  if (scale === 'hour') {
    let currentHourKey = ''
    let hourStartCol = -1
    timelineList.forEach((d, idx) => {
      const colIndex = columns.length + idx + 1
      const hourKey = `${d.startDate.getFullYear()}-${d.startDate.getMonth()}-${d.startDate.getDate()}-${d.startDate.getHours()}`
      if (hourKey !== currentHourKey) {
        if (hourStartCol !== -1 && colIndex - 1 > hourStartCol) {
          ws.mergeCells(2, hourStartCol, 2, colIndex - 1)
        }
        currentHourKey = hourKey
        hourStartCol = colIndex
      }
    })
    if (hourStartCol !== -1 && columns.length + timelineList.length > hourStartCol) {
      ws.mergeCells(2, hourStartCol, 2, columns.length + timelineList.length)
    }
  }

  // --- データ行の出力 ---
  const { taskIdToNoMap, taskToNoMap } = buildTaskIdToNoMap(flatItems)
  let currentRowIndex = 3

  for (const item of flatItems) {
    const { row, depth, isParent } = item
    const tasks = Array.isArray(row.tasks) ? row.tasks : []

    // タスクが存在しない行の場合でも行情報を出力
    if (tasks.length === 0) {
      const excelRow = ws.getRow(currentRowIndex)
      excelRow.height = 20
      renderTableRowCells(
        excelRow,
        columns,
        item,
        null,
        null,
        taskIdToNoMap,
        depth,
        isParent,
        scale,
        shouldSanitizeFormulas,
        workingDayOptions,
        floatMap,
        localeDef
      )
      applyTimelineEmptyCells(excelRow, columns.length, timelineList, holidayArgb, scale)
      currentRowIndex++
      continue
    }

    for (const task of tasks) {
      const excelRow = ws.getRow(currentRowIndex)
      excelRow.height = 22
      const taskNo = taskToNoMap.get(task) ?? null
      renderTableRowCells(
        excelRow,
        columns,
        item,
        task,
        taskNo,
        taskIdToNoMap,
        depth,
        isParent,
        scale,
        shouldSanitizeFormulas,
        workingDayOptions,
        floatMap,
        localeDef
      )

      // タイムラインのセル塗りつぶし描画
      renderTimelineTaskBar(excelRow, columns.length, timelineList, task, isParent, themeArgb, holidayArgb, scale)

      currentRowIndex++
    }
  }

  // テーブル全体の罫線補正
  applyThinBorders(ws, 1, currentRowIndex - 1, 1, columns.length + timelineList.length)
}



/**
 * 全タスクに通し番号（1, 2, ...）を付与し、taskIdからタスクNo.への変換マップを生成する
 */
function buildTaskIdToNoMap(flatItems: FlatRowItem[]): {
  taskIdToNoMap: Map<string | number, number>
  taskToNoMap: Map<GanttTask, number>
} {
  const taskIdToNoMap = new Map<string | number, number>()
  const taskToNoMap = new Map<GanttTask, number>()
  let currentNo = 1

  for (const item of flatItems) {
    const tasks = Array.isArray(item.row.tasks) ? item.row.tasks : []
    for (const task of tasks) {
      if (task) {
        taskToNoMap.set(task, currentNo)
        if (task.id !== undefined && task.id !== null) {
          taskIdToNoMap.set(task.id, currentNo)
          taskIdToNoMap.set(String(task.id), currentNo)
        }
        currentNo++
      }
    }
  }

  return { taskIdToNoMap, taskToNoMap }
}

/**
 * テーブル列の各セルに値を設定する
 */
function renderTableRowCells(
  excelRow: ExcelJS.Row,
  columns: ExcelExportColumn[],
  item: FlatRowItem,
  task: GanttTask | null,
  taskNo: number | null,
  taskIdToNoMap: Map<string | number, number>,
  depth: number,
  isParent: boolean,
  scale: ExcelTimelineScale = 'day',
  sanitizeFormulas = true,
  workingDayOptions?: AutoScheduleOptions,
  floatMap?: ReadonlyMap<string, TaskFloatInfo> | null,
  localeDef?: ReturnType<typeof resolveExcelLocale>
): void {
  const { row, wbsNumber } = item

  const formatDateValue = (rawDate: Date | undefined, isExclusiveEnd: boolean, isMilestone = false): Date | '' => {
    if (!rawDate) return ''
    const d = new Date(rawDate)
    if (Number.isNaN(d.getTime())) return ''
    if (scale === 'month') {
      const target = isExclusiveEnd && !isMilestone ? new Date(d.getTime() - 1) : d
      return toExcelDate(new Date(target.getFullYear(), target.getMonth(), 1, 0, 0, 0))
    }
    if (scale === 'day' && isExclusiveEnd && !isMilestone && d.getHours() === 0 && d.getMinutes() === 0) {
      return toExcelDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1))
    }
    return toExcelDate(d)
  }

  columns.forEach((col, idx) => {
    const cell = excelRow.getCell(idx + 1)
    let value: any = ''

    if (col.getValue) {
      value = col.getValue(task || ({} as any), row, excelRow.number)
    } else {
      switch (col.key) {
        case 'taskNo':
        case 'no':
          value = taskNo != null ? taskNo : ''
          break
        case 'wbs':
          value = wbsNumber
          break
        case 'rowName':
          value = row.name || ''
          break
        case 'taskName':
          if (task) {
            // WBS階層の深さに応じて全角スペースで字下げ
            const indentSpaces = '　'.repeat(depth)
            value = `${indentSpaces}${task.name || ''}`
          } else {
            value = ''
          }
          break
        case 'start':
          if (task?.start) {
            const startDate = new Date(task.start)
            if (scale === 'month') {
              const localMonthStart = new Date(startDate.getFullYear(), startDate.getMonth(), 1, 0, 0, 0)
              value = toExcelDate(localMonthStart)
            } else {
              value = toExcelDate(startDate)
            }
          } else {
            value = ''
          }
          break
        case 'end':
          if (task?.end) {
            const endDate = new Date(task.end)
            if (scale === 'month') {
              const taskStart = task.start ? new Date(task.start).getTime() : 0
              const taskEnd = endDate.getTime()
              let targetDate = endDate
              if (taskStart < taskEnd) {
                // 排他境界（例: 翌月1日0:00）の場合に前月の月を正しく反映する
                targetDate = new Date(taskEnd - 1)
              }
              const localMonthEnd = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1, 0, 0, 0)
              value = toExcelDate(localMonthEnd)
            } else if (scale === 'day') {
              const taskStart = task.start ? new Date(task.start).getTime() : 0
              const taskEnd = endDate.getTime()
              let targetDate = endDate
              // 日単位の場合、ガントバーの終了日時が0時0分の時は前日の日付で表示
              if (
                taskStart < taskEnd &&
                endDate.getHours() === 0 &&
                endDate.getMinutes() === 0
              ) {
                targetDate = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() - 1)
              }
              value = toExcelDate(targetDate)
            } else {
              value = toExcelDate(endDate)
            }
          } else {
            value = ''
          }
          break
        case 'duration':
          if (task?.start && task?.end) {
            if (task.type === 'milestone') {
              value = 0
            } else {
              const diff = new Date(task.end).getTime() - new Date(task.start).getTime()
              if (scale === 'hour') {
                value = Math.max(0.1, Math.round((diff / (1000 * 60 * 60)) * 10) / 10)
              } else {
                value = Math.max(1, Math.round(diff / (1000 * 60 * 60 * 24)))
              }
            }
          } else {
            value = ''
          }
          break
        case 'workingDays':
          if (task?.start && task?.end) {
            if (task.type === 'milestone') {
              value = 0
            } else {
              value = countWorkingDays(new Date(task.start), new Date(task.end), workingDayOptions)
            }
          } else {
            value = ''
          }
          break
        case 'deadline':
          value =
            task && task.type !== 'summary'
              ? formatDateValue(task.deadline, true, task.type === 'milestone')
              : ''
          break
        case 'baselineStart':
          value = task?.baseline?.start ? formatDateValue(task.baseline.start, false) : ''
          break
        case 'baselineEnd':
          value = task?.baseline?.end
            ? formatDateValue(
                task.baseline.end,
                Boolean(
                  task.baseline.start &&
                    new Date(task.baseline.start).getTime() < new Date(task.baseline.end).getTime(),
                ),
              )
            : ''
          break
        case 'totalFloat':
        case 'freeFloat': {
          const info = task && floatMap ? floatMap.get(task.id) : undefined
          if (info) {
            value =
              col.key === 'totalFloat'
                ? (info.totalFloatWorkingDays ?? info.totalFloatDays)
                : (info.freeFloatWorkingDays ?? info.freeFloatDays)
          } else {
            value = ''
          }
          break
        }
        case 'progress':
          if (task && typeof task.progress === 'number') {
            value = task.progress / 100
          } else {
            value = ''
          }
          break
        case 'dependencies': {
          const rawDeps =
            task?.dependencies ??
            (task as any)?.attribute?.dependencies
          if (Array.isArray(rawDeps) && rawDeps.length > 0) {
            const depNos = rawDeps.map((dep) => {
              const depId =
                typeof dep === 'object' && dep !== null && 'taskId' in dep ? (dep as any).taskId : dep
              const depType =
                typeof dep === 'object' && dep !== null && 'type' in dep ? (dep as any).type : undefined
              const foundNo = taskIdToNoMap.get(depId) ?? taskIdToNoMap.get(String(depId))
              const baseLabel = foundNo != null ? String(foundNo) : String(depId)
              return depType && depType !== 'FS' ? `${baseLabel} (${depType})` : baseLabel
            })
            value = depNos.join(', ')
          } else if (rawDeps !== undefined && rawDeps !== null && rawDeps !== '') {
            const foundNo = taskIdToNoMap.get(rawDeps as any) ?? taskIdToNoMap.get(String(rawDeps))
            value = foundNo != null ? String(foundNo) : String(rawDeps)
          } else {
            value = ''
          }
          break
        }
        default: {
          if (
            task &&
            col.key &&
            col.key !== '__proto__' &&
            col.key !== 'constructor' &&
            col.key !== 'prototype'
          ) {
            const attrObj = (task as any).attribute
            const attrValue =
              attrObj && Object.prototype.hasOwnProperty.call(attrObj, col.key)
                ? attrObj[col.key]
                : Object.prototype.hasOwnProperty.call(task, col.key)
                  ? (task as any)[col.key]
                  : undefined
            if (Array.isArray(attrValue)) {
              value = attrValue.filter((v) => v !== undefined && v !== null && v !== '').join(', ')
            } else if (attrValue instanceof Date) {
              value = Number.isNaN(attrValue.getTime()) ? '' : toExcelDate(attrValue)
            } else if (typeof attrValue === 'object' && attrValue !== null) {
              // ExcelJS の { formula, hyperlink } オブジェクトセル記述子注入を防止
              value = JSON.stringify(attrValue)
            } else if (attrValue !== undefined && attrValue !== null) {
              value = attrValue
            } else {
              value = ''
            }
          } else {
            value = ''
          }
        }
      }
    }

    if (sanitizeFormulas && typeof value === 'string') {
      value = sanitizeExcelFormulaString(value)
    }

    cell.value = value

    // 書式設定
    const resolvedNumFmt =
      col.numFmt ??
      (col.key === 'deadline' || col.key === 'baselineStart' || col.key === 'baselineEnd'
        ? (scale === 'month'
            ? localeDef?.columns?.dateFormat?.month ?? 'yyyy/mm'
            : scale === 'hour'
              ? localeDef?.columns?.dateFormat?.hour ?? 'yyyy/mm/dd hh:mm'
              : localeDef?.columns?.dateFormat?.day ?? 'yyyy/mm/dd')
        : col.key === 'workingDays' || col.key === 'totalFloat' || col.key === 'freeFloat'
          ? (localeDef?.columns?.duration?.dayNumFmt ?? '#,##0"日"')
          : undefined)
    if (resolvedNumFmt && typeof value !== 'string') {
      cell.numFmt = resolvedNumFmt
    }

    // 配置
    cell.alignment = {
      vertical: 'middle',
      horizontal: col.align || 'left',
      wrapText: false,
    }

    // サマリータスク（親行）の強調スタイル
    if (isParent) {
      cell.font = { bold: true, color: { argb: 'FF1E293B' } }
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF8FAFC' },
      }
    } else {
      cell.font = { color: { argb: 'FF334155' } }
    }
  })
}

/**
 * タイムライン上のタスク期間セルを着色する
 */
function renderTimelineTaskBar(
  excelRow: ExcelJS.Row,
  tableColCount: number,
  timelineList: TimelineItem[],
  task: GanttTask,
  isParent: boolean,
  themeArgb: string,
  holidayArgb = 'FFFEE2E2',
  scale: ExcelTimelineScale = 'day'
): void {
  const taskStart = task.start ? new Date(task.start).getTime() : 0
  const taskEnd = task.end ? new Date(task.end).getTime() : 0

  // ガントチャートの表示色に合わせてタスクバーの塗りつぶし色を決定
  const barArgb = extractTaskBarColor(task, isParent, themeArgb)
  const textArgb = getContrastArgb(barArgb)

  let progressRendered = false

  timelineList.forEach((item, idx) => {
    const colIndex = tableColCount + idx + 1
    const cell = excelRow.getCell(colIndex)
    const itemStart = item.startDate.getTime()
    const itemEnd = item.endDate.getTime()

    // タスク期間とタイムライン列期間の重複判定
    // タスクの end は半開区間の終端 [start, end) のため、期間を持つタスクでは taskEnd > itemStart で判定
    // （開始と終了が同時刻のタスクは該当日時が含まれるセルを判定）
    const isInTask =
      taskStart === taskEnd
        ? taskStart >= itemStart && taskStart <= itemEnd
        : taskStart <= itemEnd && taskEnd > itemStart

    if (isInTask) {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: barArgb },
      }
      cell.alignment = { vertical: 'middle', horizontal: 'center' }

      if (task.type === 'milestone' && !progressRendered) {
        cell.value = '◆'
        cell.font = { size: 9, bold: true, color: { argb: textArgb } }
        progressRendered = true
      } else if (!progressRendered && typeof task.progress === 'number' && task.progress > 0) {
        // 該当タスクの最初の描画セルに進捗率をコントラスト文字色で記載（視認性向上）
        cell.value = `${task.progress}%`
        cell.font = { size: 8, bold: true, color: { argb: textArgb } }
        progressRendered = true
      }
    } else {
      // タスク期間外のセル（日単位の場合のみ祝祭日、土日）
      const bgArgb = getTimelineCellBgColor(item, holidayArgb, scale)
      if (bgArgb) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: bgArgb },
        }
      }
    }
  })
}

/**
 * タスクがない空のタイムラインセルを描画
 */
function applyTimelineEmptyCells(
  excelRow: ExcelJS.Row,
  tableColCount: number,
  timelineList: TimelineItem[],
  holidayArgb = 'FFFEE2E2',
  scale: ExcelTimelineScale = 'day'
): void {
  timelineList.forEach((item, idx) => {
    const colIndex = tableColCount + idx + 1
    const cell = excelRow.getCell(colIndex)
    const bgArgb = getTimelineCellBgColor(item, holidayArgb, scale)
    if (bgArgb) {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: bgArgb },
      }
    }
  })
}

/**
 * ヘッダーセルのスタイル
 */
function applyHeaderStyle(cell: ExcelJS.Cell, themeArgb: string): void {
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: themeArgb },
  }
  cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  cell.alignment = { vertical: 'middle', horizontal: 'center' }
}

/**
 * 年月・日付グループヘッダーセルのスタイル
 */
function applyDateHeaderGroupStyle(cell: ExcelJS.Cell, themeArgb: string): void {
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: themeArgb },
  }
  cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
  cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 }
}

/**
 * 日付・曜日・月・週・時刻サブヘッダーセルのスタイル
 */
function applyTimelineSubHeaderStyle(
  cell: ExcelJS.Cell,
  item: TimelineItem,
  highlightToday: boolean,
  holidayArgb = 'FFFEE2E2',
  scale?: ExcelTimelineScale
): void {
  let bgArgb = 'FFF8FAFC'
  let textArgb = 'FF475569'

  const currentScale = scale ?? item.scale ?? 'day'

  if (item.isToday && highlightToday) {
    bgArgb = 'FFFEF3C7' // 本日は黄色系ハイライト
    textArgb = 'FFB45309'
  } else if (currentScale === 'day') {
    // 日単位の場合のみ、土日・祝日の背景色・文字色分けを行う
    if (item.isHoliday) {
      bgArgb = item.holidayColor ? hexToArgb(item.holidayColor, holidayArgb) : holidayArgb
      textArgb = 'FFDC2626'
    } else if (item.startDate.getDay() === 0) {
      bgArgb = holidayArgb // 日曜日は淡い赤/ピンク
      textArgb = 'FFDC2626' // 赤文字
    } else if (item.isWeekend || item.isNonWorkingDay) {
      bgArgb = 'FFEFF6FF' // 土曜・定休日は淡いブルー
      textArgb = 'FF2563EB' // 青文字
    } else if (item.timeRangeColor) {
      bgArgb = item.timeRangeColor
    }
  }

  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: bgArgb },
  }
  const fontSize = currentScale === 'hour' ? 10 : 8
  cell.font = { size: fontSize, bold: true, color: { argb: textArgb } }
  cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
}

/**
 * 全体に薄い罫線を適用する
 */
function applyThinBorders(
  ws: ExcelJS.Worksheet,
  startRow: number,
  endRow: number,
  startCol: number,
  endCol: number
): void {
  const thinBorder: ExcelJS.Border = {
    style: 'thin',
    color: { argb: 'FFE2E8F0' },
  }

  for (let r = startRow; r <= endRow; r++) {
    const row = ws.getRow(r)
    for (let c = startCol; c <= endCol; c++) {
      const cell = row.getCell(c)
      cell.border = {
        top: thinBorder,
        left: thinBorder,
        bottom: thinBorder,
        right: thinBorder,
      }
    }
  }
}
