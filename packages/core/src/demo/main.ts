import { html, render } from 'lit'
import { GanttChartElement } from '../components/gantt-chart'
import { isHoliday } from './holidays'
import type {
  GanttChartOption,
  GanttRow,
  TaskClickEventDetail,
  TaskContextMenuEventDetail,
  TaskCreateEventDetail,
  TaskUpdateEventDetail,
  TaskDeleteEventDetail,
  GanttTask,
  TaskDropEventDetail,
  RowHeaderResizeEventDetail,
  RowSelectionChangeEventDetail,
  RowHeaderClickEventDetail,
  RowHeaderContextMenuEventDetail,
  RowToggleCollapseEventDetail,
  BarSelectionChangeEventDetail,
  DependencyLineStyle,
  DependencyDeleteEventDetail,
  DependencySelectEventDetail,
  DependencyUpdateEventDetail,
  TaskProgressChangeEventDetail,
  TaskDeadlineChangeEventDetail,
  HistoryChangeEventDetail,
  ZoomChangeEventDetail,
  GanttSemanticZoomScale,
  GanttColumn,
  ColumnResizeEventDetail,
  AutoScheduleMode,
  GanttBarLabelPosition,
  GanttHolidayChecker,
  CalendarRangeChangeEventDetail,
  FilterChangeEventDetail,
} from '../core/types'
import {
  evaluateRowFilter,
  isFilterConfigActive,
  type GanttFilterConfig,
  type GanttFilterMode,
} from '../core/filter'
import { isMilestoneTask } from '../core/utils'
import { CHROME_ZOOM_LEVELS } from '../core/constants'
import type { ThemeColorPalette } from '../core/types'
import type { MoguchartLocale } from '../core/i18n'
import { jaLocale, enLocale } from '../core/i18n'
import { getPatternStyle } from '../core/patterns'
import { jaTexts, enTexts, getInitialLang } from './i18n'
import type { DemoTexts } from './i18n'
import {
  generateDayModeData,
  generateWeekModeData,
  generateHourModeData,
  generateMonthModeData,
  generateLargeScaleData,
  generateUnassignedTasks,
  chartStart,
} from './data'

// windowオブジェクトの型拡張
declare global {
  interface Window {
    _systemThemeListenerAdded: boolean
  }
}

let currentLang: 'ja' | 'en' = getInitialLang()
let currentLocale: MoguchartLocale = currentLang === 'ja' ? jaLocale : enLocale
let t: DemoTexts = currentLang === 'ja' ? jaTexts : enTexts
let canUndo = false
let canRedo = false

const setLang = (lang: 'ja' | 'en', updateUrl = true) => {
  currentLang = lang
  currentLocale = lang === 'ja' ? jaLocale : enLocale
  t = lang === 'ja' ? jaTexts : enTexts
  if (updateUrl && typeof window !== 'undefined') {
    const url = new URL(window.location.href)
    url.searchParams.set('lang', lang)
    window.history.replaceState({}, '', url.toString())
  }
  // データを言語変更時に再生成
  if (isLargeScaleMode) {
    rows = generateLargeScaleData(t)
  } else if (viewMode === 'day') {
    rows = generateDayModeData(t)
  } else if (viewMode === 'week') {
    rows = generateWeekModeData(t)
  } else if (viewMode === 'month') {
    rows = generateMonthModeData(t)
  } else {
    rows = generateHourModeData(t)
  }
  unassignedTasks = generateUnassignedTasks(t)
  renderApp()
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    const lang = getInitialLang()
    if (lang !== currentLang) {
      setLang(lang, false)
    }
  })
}

let rows: GanttRow[] = []
let viewMode: 'day' | 'week' | 'month' | 'hour' = 'day'
let zoomPercent = 100

let pxPerDay = 48
let pxPerMonth: number | undefined = undefined
let demoChartStart = new Date(chartStart)
const chartEnd = new Date(chartStart)
chartEnd.setDate(chartStart.getDate() + 60)
let barHeight = 28
const barMargin = 4
const barCornerRadius = 4
let barLabelPosition: GanttBarLabelPosition = 'inside'
let rowHeaderWidth = 200
let rowHeaderResizable = true
let isReadOnly = false
let tooltipDelay = 500
let cursorTooltip = true
let stickyBarLabel = true
let showDragInfoOverlay = true
let theme: 'light' | 'dark' | undefined = undefined // Default to Auto (System)
let enableRowReordering = true
let enableCrossRowMove = true
let showMinimap = true
let snapDuration = 1440
let showTime = false
let showMonths = true
let showDays = true
let showWeeks = false
let showMonthsRow = false
let showQuarters = false
let quarterStartMonth: 1 | 4 | 10 = 4
let autoExtend = true
let isLargeScaleMode = false
let showCurrentTime = true
let showCurrentTimeBadge = false
let currentTimeUpdateInterval = 1000
let enableCustomRendering = false
let showUnassignedTasks = true
let isUnassignedTasksOpen = false
let selectedIds: string[] = []
let selectedTaskIds: string[] = []
let showHiddenRows = false
let showCursorLine = false
let weekStartDay: 0 | 1 | 2 | 3 | 4 | 5 | 6 = 1
let weekTextAlign: 'left' | 'center' | 'right' = 'left'
let weekFormat: (weekNumber: number, startDate: Date) => string = (_, startDate) => startDate.getDate().toString()
let dependencyLineStyle: DependencyLineStyle = 'orthogonal'
let showConnectors = true
let autoSchedule = true
let scheduleMode: AutoScheduleMode = 'push-only'
let showConstraintDragGuide = true
let clampConstraintOnDrop = true
let calendarMode: 'calendar' | 'weekends' | 'weekends-holidays' = 'weekends-holidays'
let nonWorkingDays: number[] = [0, 6]
let enableCustomNonWorkingDates = true
let preserveWorkingDaysOnDrag = true
let showWorkingDaysColumn = true

const getActiveHolidayChecker = (): GanttHolidayChecker => {
  const customSingleMs = new Date(
    chartStart.getFullYear(),
    chartStart.getMonth(),
    chartStart.getDate() + 3,
    0,
    0,
    0,
    0,
  ).getTime()
  const maintStartMs = new Date(
    chartStart.getFullYear(),
    chartStart.getMonth(),
    chartStart.getDate() + 10,
    0,
    0,
    0,
    0,
  ).getTime()
  const maintEndMs = new Date(
    chartStart.getFullYear(),
    chartStart.getMonth(),
    chartStart.getDate() + 11,
    0,
    0,
    0,
    0,
  ).getTime()
  const maintName = currentLang === 'ja' ? '計画メンテ休業' : 'Maintenance Break'

  return (date: Date) => {
    if (enableCustomNonWorkingDates) {
      const dayMs = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
      if (dayMs === customSingleMs) return true
      if (dayMs >= maintStartMs && dayMs <= maintEndMs) {
        return {
          name: maintName,
          color: 'rgba(245, 158, 11, 0.16)',
        }
      }
    }
    return isHoliday(date)
  }
}
let enableProgress = true
let editableProgress = true
let showProgressLabel = true
let showSummaryProgressLabel = true
let enableMarquee = true
let enableSemanticZoom = false
let enableTaskCreation = true
let showCriticalPath = false
let currentSemanticScale: GanttSemanticZoomScale | undefined = undefined
type ScenarioPresetId =
  | 'standard-wbs'
  | 'interactive-ux'
  | 'baseline-cpm'
  | 'spreadsheet-grid'
  | 'hourly-schedule'
type SettingsTabId = 'display' | 'calendar' | 'behavior' | 'tracking' | 'grid'
let activePresetId: ScenarioPresetId = 'standard-wbs'
let isSettingsOpen = false
let activeSettingsTab: SettingsTabId = 'display'
let enableBaseline = false
let enableDeadline = true
let editableDeadline = true
let highlightOverdue = true
let showDeadlineConnector = true
let enableTimeRanges = true
let enableProgressLine = false
let enableFloat = false
let floatDisplayMode: 'total' | 'free' | 'both' = 'both'
let showFloatLabels = true
let enableGrid = false
let enableGridEdit = true
let pinLeadingColumns = true
let showDeadlineColumn = true
let searchQuery = ''
let quickFilter: 'all' | 'incomplete' | 'overdue' | 'milestone' = 'all'
let filterMode: GanttFilterMode = 'hide'

const getActiveFilterConfig = (): GanttFilterConfig | undefined => {
  const trimmed = searchQuery.trim()
  const hasQuery = trimmed.length > 0
  const hasQuickFilter = quickFilter !== 'all'
  if (!hasQuery && !hasQuickFilter) return undefined

  return {
    query: hasQuery ? trimmed : undefined,
    status: quickFilter === 'incomplete' || quickFilter === 'overdue' ? quickFilter : undefined,
    taskTypes: quickFilter === 'milestone' ? ['milestone'] : undefined,
    mode: filterMode,
  }
}

let demoGridColumns: GanttColumn[] = [
  { id: 'wbs', width: 55 },
  { id: 'name', width: 205 },
  { id: 'startDate', width: 120 },
  { id: 'endDate', width: 120 },
  { id: 'deadline', width: 115 },
  { id: 'duration', width: 70 },
  { id: 'workingDays', width: 75 },
  { id: 'progress', width: 65 },
]

const getActiveGridColumns = (): GanttColumn[] => {
  return demoGridColumns
    .filter((col) => {
      if (col.id === 'workingDays' && !showWorkingDaysColumn) return false
      if (col.id === 'deadline' && !showDeadlineColumn) return false
      return true
    })
    .map((col) =>
      col.id === 'wbs' || col.id === 'name'
        ? { ...col, pinned: pinLeadingColumns ? 'left' : false }
        : col,
    )
}

const getActiveGridTotalWidth = (): number =>
  getActiveGridColumns().reduce((sum, col) => sum + (col.width ?? 100), 0)
let baselinePosition: 'bottom' | 'top' | 'overlay' = 'bottom'
let highlightDelay = true
let isExporting = false
let exportingFormat: 'png' | 'pdf' | 'excel' | null = null

let unassignedTasks: GanttTask[] = generateUnassignedTasks(t)

const handleExport = async (format: 'png' | 'pdf' | 'excel') => {
  if (isExporting) return
  const chart = document.getElementById('gantt-chart-instance') as GanttChartElement
  if (!chart) return

  isExporting = true
  exportingFormat = format
  renderApp()

  try {
    if (format === 'excel') {
      if (!chart.pluginManager.hasPlugin('excel')) {
        const { excelPlugin } = await import('@mogura/moguchart-plugin-excel')
        chart.use(excelPlugin())
      }
      await (chart as any).exportExcel?.({
        download: true,
        filename: `${t.excelFilename || 'gantt-chart'}`,
        locale: currentLang,
      })
    } else {
      if (!chart.pluginManager.hasPlugin('export')) {
        const { exportPlugin } = await import('@mogura/moguchart-plugin-export')
        chart.use(exportPlugin())
      }
      await chart.exportImage(format, {
        download: true,
        filename: 'gantt-html2canvas',
        splitHeight: 1000,
      })
    }
  } catch (err) {
    console.error('[Demo] Export failed:', err)
  } finally {
    isExporting = false
    exportingFormat = null
    renderApp()
  }
}

const setViewMode = (mode: 'day' | 'week' | 'month' | 'hour') => {
  viewMode = mode
  demoChartStart = new Date(chartStart)
  if (mode === 'day') {
    pxPerDay = 48
    pxPerMonth = undefined
    snapDuration = 1440
    showTime = false
    showMonths = true
    showDays = true
    showWeeks = false
    showMonthsRow = false
    showQuarters = isLargeScaleMode
    showCurrentTime = true
    showCurrentTimeBadge = false
    currentTimeUpdateInterval = 1000
    chartEnd.setTime(demoChartStart.getTime() + (isLargeScaleMode ? 1095 : enableSemanticZoom ? 365 : 50) * 24 * 60 * 60 * 1000)
    rows = isLargeScaleMode ? generateLargeScaleData(t) : generateDayModeData(t)
  } else if (mode === 'week') {
    // 週単位モード: 1日あたり12px (1週間 ≈ 84px)
    pxPerDay = 12
    pxPerMonth = undefined
    snapDuration = 1440
    showTime = false
    showMonths = true
    showDays = false
    showWeeks = true
    showMonthsRow = false
    showQuarters = isLargeScaleMode
    showCurrentTime = true
    showCurrentTimeBadge = false
    currentTimeUpdateInterval = 1000
    chartEnd.setTime(demoChartStart.getTime() + (isLargeScaleMode ? 1095 : 120) * 24 * 60 * 60 * 1000)
    rows = isLargeScaleMode ? generateLargeScaleData(t) : generateWeekModeData(t)
  } else if (mode === 'month') {
    // 月単位モード: 日単位の設定を無視してpxPerMonthを使用
    pxPerMonth = 48
    showTime = false
    showMonths = false
    showDays = false
    showWeeks = false
    showMonthsRow = true
    showQuarters = true
    showCurrentTime = true
    showCurrentTimeBadge = false
    currentTimeUpdateInterval = 1000
    chartEnd.setTime(demoChartStart.getTime() + 365 * 6 * 24 * 60 * 60 * 1000) // カレンダーの期間を5年以上確保
    rows = isLargeScaleMode ? generateLargeScaleData(t) : generateMonthModeData(t)
  } else {
    // 時間単位モード: 1時間あたり40px (960px/日)
    pxPerDay = 960
    pxPerMonth = undefined
    snapDuration = 15
    showTime = true
    showMonths = false
    showDays = true
    showWeeks = false
    showMonthsRow = false
    showQuarters = false
    showCurrentTime = true
    showCurrentTimeBadge = true
    currentTimeUpdateInterval = 1000
    chartEnd.setTime(demoChartStart.getTime() + 5 * 24 * 60 * 60 * 1000)
    rows = generateHourModeData(t)
  }
  zoomPercent = 100
  currentSemanticScale = enableSemanticZoom ? mode : undefined
  renderApp()
}

const applyScenarioPreset = (presetId: ScenarioPresetId) => {
  activePresetId = presetId
  isReadOnly = false
  isLargeScaleMode = false
  searchQuery = ''
  quickFilter = 'all'

  const chart = document.getElementById('gantt-chart-instance') as GanttChartElement | null

  switch (presetId) {
    case 'standard-wbs': {
      activeSettingsTab = 'display'
      enableSemanticZoom = false
      enableTaskCreation = true
      enableBaseline = false
      enableDeadline = true
      enableTimeRanges = true
      enableProgressLine = false
      enableFloat = false
      showCriticalPath = false
      enableGrid = false
      autoSchedule = true
      rowHeaderWidth = 220
      setViewMode('day')
      break
    }
    case 'interactive-ux': {
      activeSettingsTab = 'behavior'
      enableSemanticZoom = true
      enableTaskCreation = true
      enableMarquee = true
      enableBaseline = false
      enableDeadline = true
      enableTimeRanges = true
      enableProgressLine = false
      enableFloat = false
      showCriticalPath = false
      enableGrid = false
      autoSchedule = true
      rowHeaderWidth = 220
      setViewMode('day')
      break
    }
    case 'baseline-cpm': {
      activeSettingsTab = 'tracking'
      enableSemanticZoom = false
      enableTaskCreation = false
      enableBaseline = true
      highlightDelay = true
      enableDeadline = true
      highlightOverdue = true
      enableTimeRanges = true
      enableProgressLine = true
      enableFloat = true
      floatDisplayMode = 'both'
      showFloatLabels = true
      showCriticalPath = true
      enableGrid = false
      autoSchedule = true
      rowHeaderWidth = 220
      setViewMode('day')
      break
    }
    case 'spreadsheet-grid': {
      activeSettingsTab = 'grid'
      enableSemanticZoom = false
      enableTaskCreation = true
      enableBaseline = false
      enableDeadline = true
      enableTimeRanges = true
      enableProgressLine = false
      enableFloat = false
      showCriticalPath = false
      enableGrid = true
      enableGridEdit = true
      pinLeadingColumns = true
      rowHeaderWidth = Math.min(540, getActiveGridTotalWidth())
      setViewMode('day')
      break
    }
    case 'hourly-schedule': {
      activeSettingsTab = 'calendar'
      enableSemanticZoom = false
      enableTaskCreation = true
      enableBaseline = false
      enableDeadline = false
      showCriticalPath = false
      enableGrid = false
      rowHeaderWidth = 200
      setViewMode('hour')
      break
    }
  }

  chart?.resetZoom()
}

const toggleLargeScaleMode = (enabled: boolean) => {
  isLargeScaleMode = enabled
  if (enabled && viewMode === 'hour') {
    viewMode = 'day'
  }
  setViewMode(viewMode)
}

const renderApp = () => {
  const customTheme: Partial<ThemeColorPalette> = {}

  // 時間単位・月単位モードのときは土日・祝日のハイライトを無効化（透明にする）
  if (viewMode === 'hour' || viewMode === 'month') {
    customTheme.saturday = 'transparent'
    customTheme.sunday = 'transparent'
    customTheme.holiday = 'transparent'
  }

  const activeIsHoliday = getActiveHolidayChecker()
  const activeGridColumns = getActiveGridColumns()
  const activeFilterConfig = getActiveFilterConfig()
  const filterEval =
    activeFilterConfig && isFilterConfigActive(activeFilterConfig)
      ? evaluateRowFilter(rows, activeFilterConfig, {
          columns: enableGrid ? activeGridColumns : undefined,
          includeHidden: showHiddenRows,
        })
      : null
  const option: GanttChartOption = {
    bar: {
      height: barHeight,
      margin: barMargin,
      cornerRadius: barCornerRadius,
      labelPosition: barLabelPosition,
      stickyLabel: stickyBarLabel,
    },
    rowHeader: {
      width: rowHeaderWidth,
      resizable: rowHeaderResizable,
      maxWidth: 1600,
      minWidth: 100,
    },
    calendar: {
      start: demoChartStart,
      end: chartEnd,
      pxPerDay,
      pxPerMonth,
      isHoliday: activeIsHoliday,
      calendarMode,
      nonWorkingDays,
      preserveWorkingDaysOnDrag,
      showTime,
      showQuarters,
      quarterStartMonth,
      autoExtend,
      showMonths,
      showDays,
      showWeeks,
      showMonthsRow,
      weekStartDay,
      weekTextAlign,
      weekFormat,
      showCurrentTime,
      showCurrentTimeBadge,
      currentTimeUpdateInterval,
      showCursorLine,
      milestones:
        viewMode == 'day'
          ? [
              {
                id: 'ms-1',
                name: t.alphaRelease,
                start: new Date(chartStart.getFullYear(), chartStart.getMonth(), chartStart.getDate() + 7),
                color: '#8b5cf6',
              },
              {
                id: 'ms-2',
                name: t.betaRelease,
                start: new Date(chartStart.getFullYear(), chartStart.getMonth(), chartStart.getDate() + 14),
                color: '#f59e0b',
              },
              {
                id: 'ms-3',
                name: t.officialRelease,
                start: new Date(chartStart.getFullYear(), chartStart.getMonth(), chartStart.getDate() + 30),
                color: '#10b981',
              },
            ]
          : [],
      timeRanges:
        enableTimeRanges && viewMode === 'day'
          ? [
              {
                id: 'tr-sprint-1',
                name: t.timeRangeSprint1,
                start: new Date(chartStart.getFullYear(), chartStart.getMonth(), chartStart.getDate() + 1),
                end: new Date(chartStart.getFullYear(), chartStart.getMonth(), chartStart.getDate() + 11),
                color: 'rgba(59, 130, 246, 0.08)',
                borderColor: 'rgba(59, 130, 246, 0.45)',
                interactive: true,
              },
              {
                id: 'tr-test',
                name: t.timeRangeSprint2,
                start: new Date(chartStart.getFullYear(), chartStart.getMonth(), chartStart.getDate() + 15),
                end: new Date(chartStart.getFullYear(), chartStart.getMonth(), chartStart.getDate() + 24),
                color: 'rgba(16, 185, 129, 0.08)',
                borderColor: 'rgba(16, 185, 129, 0.45)',
                interactive: true,
              },
              {
                id: 'tr-freeze',
                name: t.timeRangeFreeze,
                start: new Date(chartStart.getFullYear(), chartStart.getMonth(), chartStart.getDate() + 27),
                end: new Date(chartStart.getFullYear(), chartStart.getMonth(), chartStart.getDate() + 31),
                color: 'rgba(239, 68, 68, 0.09)',
                borderColor: 'rgba(239, 68, 68, 0.5)',
                pattern: 'hatched',
                interactive: true,
              },
            ]
          : [],
    },
    readOnly: isReadOnly,
    tooltipDelay,
    tooltip: {
      delay: tooltipDelay,
      position: cursorTooltip ? 'cursor' : 'bar-center',
      showHolidayTooltip: true,
    },
    showDragInfoOverlay,
    theme,
    customTheme,
    enableRowReordering,
    enableCrossRowMove,
    minimap: {
      enabled: showMinimap,
    },
    progress: {
      enabled: enableProgress,
      editable: editableProgress,
      showLabel: showProgressLabel,
      showSummaryLabel: showSummaryProgressLabel,
      snapStep: 5,
    },
    selection: {
      marquee: enableMarquee,
    },
    baseline: {
      enabled: enableBaseline,
      position: baselinePosition,
      highlightDelay,
    },
    deadline: {
      enabled: enableDeadline,
      editable: editableDeadline,
      highlightOverdue,
      showConnector: showDeadlineConnector,
    },
    constraint: {
      enabled: true,
      showDragGuide: showConstraintDragGuide,
      clampOnDrop: clampConstraintOnDrop,
    },
    progressLine: {
      enabled: enableProgressLine,
      baseDate: new Date(chartStart.getFullYear(), chartStart.getMonth(), chartStart.getDate() + 12),
      colorByStatus: true,
      showBaseLine: true,
    },
    float: {
      enabled: enableFloat,
      mode: floatDisplayMode,
      showLabel: showFloatLabels,
      showTooltip: true,
    },
    grid: {
      enabled: enableGrid,
      editable: enableGridEdit,
      columns: activeGridColumns,
    },
    filter: activeFilterConfig,
    tree: {
      enabled: true,
      indentWidth: 16,
      showToggleIcon: true,
      showWbsCode: true,
      autoSummary: true,
    },
    snapDuration,
    showHiddenRows,
    customRendering: enableCustomRendering
      ? {
          barContent: (task) => {
            const progressPercent = (task.id.charCodeAt(task.id.length - 1) * 13) % 100
            return html`
              <div
                style="position: relative; height: 100%; display: flex; align-items: center; justify-content: center; overflow: hidden; padding: 0 4px;"
                title="${task.name}"
              >
                <div
                  style="width: ${progressPercent}%; height: 100%; background-color: rgba(255, 255, 255, 0.3); position: absolute; top: 0; left: 0;"
                ></div>
                <span
                  style="font-weight: bold; font-size: 14px; text-shadow: 1px 1px 2px rgba(0,0,0,0.5); position: relative; z-index: 1;"
                >
                  ${task.name}
                </span>
                <span
                  style="position: absolute; right: 4px; top: 50%; transform: translateY(-50%); font-size: 10px; color: rgba(255, 255, 255, 0.9); font-weight: bold; z-index: 2;"
                >
                  ${progressPercent}%
                </span>
              </div>
            `
          },
          rowHeaderContent: (row) => html`
            <div style="display: flex; flex-direction: column; padding: 8px;">
              <div style="font-weight: bold;">${row.name}</div>
              <div style="font-size: 10px; color: #666;">${row.id}</div>
            </div>
          `,
          tooltip: (task) => html`
            <div style="font-size: 12px; font-weight: bold; margin-bottom: 4px;">${task.name}</div>
            <div style="font-size: 10px;">${task.start.toLocaleDateString()} - ${task.end.toLocaleDateString()}</div>
            <div
              style="font-size: 10px; margin-top: 4px; border-top: 1px solid rgba(255,255,255,0.3); padding-top: 2px;"
            >
              ID: ${task.id}
            </div>
          `,
          dragInfo: (task, newStart, newEnd, targetRow) => {
            const formatDateTime = (d: Date) => {
              const h = d.getHours()
              const m = d.getMinutes()
              if (h === 0 && m === 0) {
                return d.toLocaleDateString()
              }
              return `${d.toLocaleDateString()} ${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
            }
            const period = Math.trunc((newEnd.getTime() - newStart.getTime()) / (1000 * 60 * 60 * 24))
            return html`
              <div style="font-weight: bold; color: #fbbf24; margin-bottom: 4px;">${task.name}</div>
              <div style="font-size: 12px;">${formatDateTime(newStart)} - ${formatDateTime(newEnd)} (${period})</div>
              ${targetRow
                ? html`<div
                    style="font-size: 12px; margin-top: 4px; border-top: 1px solid rgba(255,255,255,0.3); padding-top: 2px;"
                  >
                    ${t.moveTo(targetRow.name)}
                  </div>`
                : ''}
            `
          },
          chartBackground: (ctx) => {
            // 偶数日にストライプパターン、週末にアイコン付き背景を表示するデモ
            const day = ctx.date.getDate()
            const isEvenDay = day % 2 === 0
            const stripeStyle = isEvenDay
              ? 'background: repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(128,128,128,0.08) 3px, rgba(128,128,128,0.08) 6px);'
              : ''
            const weekendOrHoliday = ctx.isSunday || ctx.isSaturday || ctx.isHoliday
            const icon = ctx.isSunday || ctx.isHoliday ? '🔴' : ctx.isSaturday ? '🔵' : ''
            return html`
              <div
                style="width: 100%; height: 100%; ${stripeStyle} display: flex; align-items: flex-end; justify-content: center; padding-bottom: 2px; box-sizing: border-box;"
              >
                ${weekendOrHoliday && ctx.width >= 20
                  ? html`<span style="font-size: 8px; opacity: 0.6; line-height: 1;">${icon}</span>`
                  : ''}
              </div>
            `
          },
        }
      : undefined,
    locale: currentLocale,
    taskCreation: {
      enabled: enableTaskCreation,
      trigger: 'alt-drag-or-dblclick',
    },
    dependency: {
      lineStyle: dependencyLineStyle,
      showConnectors,
      showCriticalPath,
      autoSchedule,
      scheduleMode,
    },
    zoom: {
      enabled: true,
      initialPercent: 100,
      levels: CHROME_ZOOM_LEVELS,
      semanticScale: enableSemanticZoom,
    },
  }

  const systemThemeQuery = window.matchMedia('(prefers-color-scheme: dark)')
  const effectiveTheme = theme || (systemThemeQuery.matches ? 'dark' : 'light')

  // システムテーマ変更時に再レンダリングするリスナーを設定（一度だけ）
  if (!window._systemThemeListenerAdded) {
    systemThemeQuery.addEventListener('change', () => {
      // Auto設定の場合のみ再レンダリング
      if (theme === undefined) {
        renderApp()
      }
    })
    window._systemThemeListenerAdded = true
  }

  // テーマに応じた色定義
  const isDark = effectiveTheme === 'dark'
  const c = {
    bg: isDark ? '#0f172a' : '#ffffff',
    text: isDark ? '#e2e8f0' : '#1e293b',
    textMuted: isDark ? '#94a3b8' : '#64748b',
    cardBg: isDark ? '#1e293b' : '#f8fafc',
    cardBorder: isDark ? '#334155' : '#e2e8f0',
    cardHover: isDark ? '#273548' : '#f1f5f9',
    accent: '#3b82f6',
    accentHover: '#2563eb',
    segBg: isDark ? '#0f172a' : '#e2e8f0',
    segActive: '#3b82f6',
    segText: isDark ? '#94a3b8' : '#64748b',
    segActiveText: '#ffffff',
    toggleBg: isDark ? '#475569' : '#cbd5e1',
    toggleActive: '#3b82f6',
    selectBg: isDark ? '#0f172a' : '#ffffff',
    selectBorder: isDark ? '#475569' : '#d1d5db',
    headerBorder: isDark ? '#334155' : '#e2e8f0',
    exportAmber: '#f59e0b',
    exportRed: '#ef4444',
    exportGreen: '#16a34a',
  }

  const appStyles = `background-color: ${c.bg}; color: ${c.text};`

  const template = html`
    <style>
      @keyframes pop-in {
        0% { opacity: 0; transform: scale(0.5); }
        100% { opacity: 1; transform: scale(1); }
      }
      @keyframes fade-out {
        to { opacity: 0; transform: scale(0.9); }
      }
      * { box-sizing: border-box; }

      /* ── レイアウトシェル (ビューポート自動フィット) ── */
      .demo-shell {
        height: 100vh;
        height: 100dvh;
        min-height: 520px;
        padding: 10px 16px 12px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        overflow: hidden;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }
      .demo-workspace {
        flex: 1 1 0;
        min-height: 280px;
        display: flex;
        gap: 10px;
        align-items: stretch;
        overflow: hidden;
      }
      .demo-chart-area {
        flex: 1 1 0;
        min-width: 0;
        min-height: 0;
        display: flex;
        flex-direction: column;
      }
      @media (max-height: 560px), (max-width: 768px) {
        .demo-shell {
          height: auto;
          min-height: 100vh;
          overflow: visible;
        }
        .demo-workspace {
          height: 72vh;
          min-height: 420px;
        }
      }

      /* ── ベースボタン ── */
      .demo-btn {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 5px 11px; font-size: 12px; font-weight: 500;
        border-radius: 6px; border: none; cursor: pointer;
        background: ${c.accent}; color: #fff;
        transition: background 0.15s, box-shadow 0.15s;
      }
      .demo-btn:hover { background: ${c.accentHover}; box-shadow: 0 2px 8px rgba(59,130,246,0.25); }

      /* ── セグメントコントロール ── */
      .seg-group {
        display: inline-flex; background: ${c.segBg}; border-radius: 7px; padding: 2px; gap: 2px;
      }
      .seg-group label {
        padding: 4px 10px; border-radius: 5px; font-size: 12px; font-weight: 500;
        cursor: pointer; user-select: none; transition: all 0.15s;
        color: ${c.segText}; white-space: nowrap;
      }
      .seg-group label:hover { background: ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'}; }
      .seg-group label.active {
        background: ${c.segActive}; color: ${c.segActiveText};
        box-shadow: 0 1px 3px rgba(59,130,246,0.3);
      }
      .seg-group input[type="radio"] { display: none; }

      /* ── トグルスイッチ ── */
      .toggle-label {
        display: inline-flex; align-items: center; gap: 6px;
        cursor: pointer; font-size: 12.5px; color: ${c.text};
        user-select: none; white-space: nowrap;
      }
      .toggle-label input { display: none; }
      .toggle-track {
        position: relative; width: 32px; height: 18px; border-radius: 9px;
        background: ${c.toggleBg}; transition: background 0.2s; flex-shrink: 0;
      }
      .toggle-track::after {
        content: ''; position: absolute; top: 2px; left: 2px;
        width: 14px; height: 14px; border-radius: 50%;
        background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,0.15);
        transition: transform 0.2s;
      }
      .toggle-label input:checked + .toggle-track {
        background: ${c.toggleActive};
      }
      .toggle-label input:checked + .toggle-track::after {
        transform: translateX(14px);
      }

      /* ── ミニセレクト ── */
      .mini-select {
        font-size: 12px; padding: 3px 7px; border-radius: 6px;
        border: 1px solid ${c.selectBorder}; background: ${c.selectBg};
        color: ${c.text}; cursor: pointer; outline: none;
        transition: border-color 0.15s;
      }
      .mini-select:focus { border-color: ${c.accent}; }
      .select-group {
        display: inline-flex; align-items: center; gap: 5px;
        font-size: 12.5px; color: ${c.text}; white-space: nowrap;
      }

      /* ── ヘッダー ── */
      .demo-header {
        display: flex; align-items: center; justify-content: space-between;
        gap: 8px 12px; flex-wrap: wrap; flex-shrink: 0;
        padding-bottom: 6px;
        border-bottom: 1px solid ${c.headerBorder};
      }
      .demo-header h2 {
        margin: 0; font-size: 18px; font-weight: 700;
        background: linear-gradient(135deg, ${c.accent}, #8b5cf6);
        -webkit-background-clip: text; -webkit-text-fill-color: transparent;
        background-clip: text;
      }
      .header-links {
        display: inline-flex; align-items: center; gap: 6px;
      }
      .header-link {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 4px 8px; font-size: 12px; font-weight: 500;
        text-decoration: none; border-radius: 6px;
        border: 1px solid ${c.cardBorder};
        background: ${c.cardBg};
        color: ${c.text};
        transition: all 0.15s;
      }
      .header-link:hover {
        background: ${c.cardHover};
        border-color: ${c.accent};
        color: ${c.accent};
      }
      .header-link.npm-link:hover {
        border-color: #cb3837;
        color: #cb3837;
      }
      .header-link svg {
        flex-shrink: 0;
      }
      .lang-group {
        display: inline-flex; background: ${c.segBg}; border-radius: 7px; padding: 2px; gap: 2px;
      }
      .lang-group button {
        padding: 4px 10px; border-radius: 5px; font-size: 12px; font-weight: 500;
        border: none; cursor: pointer; transition: all 0.15s;
        background: transparent; color: ${c.segText};
      }
      .lang-group button.active {
        background: ${c.accent}; color: #fff;
        box-shadow: 0 1px 3px rgba(59,130,246,0.3);
      }
      .lang-group button:not(.active):hover {
        background: ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'};
      }
      .export-group {
        display: flex; gap: 5px; align-items: center; flex-wrap: wrap;
      }
      .export-btn {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 4px 10px; font-size: 11.5px; font-weight: 500;
        border-radius: 6px; border: none; cursor: pointer; color: #fff;
        transition: opacity 0.15s, box-shadow 0.15s;
      }
      .export-btn:hover { opacity: 0.9; box-shadow: 0 2px 6px rgba(0,0,0,0.15); }
      .export-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      /* ── ユースケース・プリセットバー (1行スリム) ── */
      .preset-bar {
        display: flex; align-items: center; gap: 6px 8px; flex-wrap: wrap; flex-shrink: 0;
        padding: 5px 10px;
        border-radius: 8px;
        background: ${isDark ? 'linear-gradient(135deg, rgba(30,41,59,0.95), rgba(15,23,42,0.95))' : 'linear-gradient(135deg, #eff6ff, #f8fafc)'};
        border: 1px solid ${isDark ? '#334155' : '#bfdbfe'};
      }
      .preset-pill {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 3px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 600;
        border: 1px solid ${c.cardBorder}; cursor: pointer;
        background: ${isDark ? '#0f172a' : '#ffffff'}; color: ${c.text};
        transition: all 0.15s ease; white-space: nowrap;
      }
      .preset-pill:hover {
        border-color: ${c.accent};
      }
      .preset-pill.active {
        background: ${c.accent}; color: #ffffff; border-color: ${c.accent};
        box-shadow: 0 1px 6px rgba(59,130,246,0.3);
      }
      .preset-desc-inline {
        flex: 1 1 180px; min-width: 0;
        font-size: 11.5px; color: ${c.textMuted};
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        margin-left: 4px;
      }
      .semantic-badge {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700;
        background: ${isDark ? 'rgba(16,185,129,0.18)' : 'rgba(16,185,129,0.12)'};
        color: ${isDark ? '#6ee7b7' : '#047857'};
        border: 1px solid ${isDark ? 'rgba(16,185,129,0.35)' : 'rgba(16,185,129,0.3)'};
        white-space: nowrap;
      }

      /* ── メインツールバー (表示モード + 検索/フィルタ + 詳細設定ボタン) ── */
      .demo-toolbar {
        display: flex; align-items: center; gap: 6px 10px; flex-wrap: wrap; flex-shrink: 0;
        padding: 6px 10px;
        background: ${c.cardBg};
        border: 1px solid ${c.cardBorder};
        border-radius: 8px;
      }
      .toolbar-divider {
        width: 1px; height: 18px; background: ${c.cardBorder}; flex-shrink: 0;
      }
      .settings-toggle-btn {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 5px 11px; border-radius: 6px; font-size: 12px; font-weight: 600;
        cursor: pointer; user-select: none; white-space: nowrap;
        border: 1px solid ${isSettingsOpen ? c.accent : c.selectBorder};
        background: ${isSettingsOpen ? c.accent : c.selectBg};
        color: ${isSettingsOpen ? '#ffffff' : c.text};
        transition: all 0.15s;
      }
      .settings-toggle-btn:hover {
        border-color: ${c.accent};
      }

      /* ── 開閉式タブ設定パネル ── */
      .settings-panel {
        flex-shrink: 0;
        background: ${c.cardBg};
        border: 1px solid ${c.cardBorder};
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 4px 12px ${isDark ? 'rgba(0,0,0,0.28)' : 'rgba(15,23,42,0.06)'};
      }
      .settings-tabs {
        display: flex; align-items: center; gap: 2px;
        padding: 4px 8px 0;
        border-bottom: 1px solid ${c.cardBorder};
        background: ${isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.015)'};
        overflow-x: auto;
      }
      .settings-tab {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 6px 12px; font-size: 12px; font-weight: 600;
        border: none; border-bottom: 2px solid transparent;
        background: transparent; color: ${c.textMuted};
        cursor: pointer; white-space: nowrap; transition: all 0.15s;
      }
      .settings-tab:hover {
        color: ${c.text};
        background: ${isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.025)'};
        border-radius: 6px 6px 0 0;
      }
      .settings-tab.active {
        color: ${c.accent};
        border-bottom-color: ${c.accent};
        background: ${isDark ? 'rgba(59,130,246,0.1)' : 'rgba(59,130,246,0.06)'};
        border-radius: 6px 6px 0 0;
      }
      .settings-close-btn {
        margin-left: auto; margin-bottom: 3px;
        padding: 3px 8px; border-radius: 5px; border: none;
        background: transparent; color: ${c.textMuted};
        cursor: pointer; font-size: 13px; line-height: 1;
      }
      .settings-close-btn:hover {
        background: ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'};
        color: ${c.text};
      }
      .settings-body {
        padding: 9px 12px;
        max-height: 190px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .settings-row {
        display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px;
      }
      .settings-row + .settings-row {
        padding-top: 7px;
        border-top: 1px dashed ${c.cardBorder};
      }
      .settings-sublabel {
        font-size: 11.5px; font-weight: 700; color: ${c.textMuted};
        min-width: 90px; display: inline-flex; align-items: center; gap: 4px;
      }
    </style>
    <div class="demo-shell" style="${appStyles}">
      <!-- 1. スリムヘッダー -->
      <div class="demo-header">
        <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
          <h2>moguchart-core</h2>
          <div class="export-group">
            <button
              class="export-btn"
              style="background: ${c.exportAmber};"
              title="${t.exportPngTitle}"
              ?disabled="${isExporting}"
              @click="${() => handleExport('png')}"
            >
              ${isExporting && exportingFormat === 'png' ? '⏳ PNG...' : '📸 PNG'}
            </button>
            <button
              class="export-btn"
              style="background: ${c.exportRed};"
              title="${t.exportPdfTitle}"
              ?disabled="${isExporting}"
              @click="${() => handleExport('pdf')}"
            >
              ${isExporting && exportingFormat === 'pdf' ? '⏳ PDF...' : '📄 PDF'}
            </button>
            <button
              class="export-btn"
              style="background: ${c.exportGreen};"
              title="${t.exportExcelTitle}"
              ?disabled="${isExporting}"
              @click="${() => handleExport('excel')}"
            >
              ${isExporting && exportingFormat === 'excel' ? '⏳ Excel...' : '📊 Excel'}
            </button>
            <span class="toolbar-divider"></span>
            <button
              class="export-btn"
              style="background: #6366f1;"
              title="${t.collapseAllTitle}"
              @click="${() => {
                const chart = document.getElementById('gantt-chart-instance') as GanttChartElement
                if (chart) {
                  chart.collapseAll()
                }
              }}"
            >
              📁 ${t.collapseAll}
            </button>
            <button
              class="export-btn"
              style="background: #2563eb;"
              title="${t.expandAllTitle}"
              @click="${() => {
                const chart = document.getElementById('gantt-chart-instance') as GanttChartElement
                if (chart) {
                  chart.expandAll()
                }
              }}"
            >
              📂 ${t.expandAll}
            </button>
            <span class="toolbar-divider"></span>
            <button
              class="export-btn"
              style="background: #475569;"
              ?disabled="${!canUndo}"
              title="${t.undoTitle}"
              @click="${() => {
                const chart = document.getElementById('gantt-chart-instance') as GanttChartElement
                if (chart) {
                  chart.undo()
                }
              }}"
            >
              ↩️ Undo
            </button>
            <button
              class="export-btn"
              style="background: #475569;"
              ?disabled="${!canRedo}"
              title="${t.redoTitle}"
              @click="${() => {
                const chart = document.getElementById('gantt-chart-instance') as GanttChartElement
                if (chart) {
                  chart.redo()
                }
              }}"
            >
              ↪️ Redo
            </button>
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <div class="seg-group" title="${t.theme}">
            <label class="${theme === undefined ? 'active' : ''}">
              <input type="radio" name="theme" value="auto" .checked="${theme === undefined}" @change="${() => { theme = undefined; renderApp() }}" />
              Auto
            </label>
            <label class="${theme === 'light' ? 'active' : ''}">
              <input type="radio" name="theme" value="light" .checked="${theme === 'light'}" @change="${() => { theme = 'light'; renderApp() }}" />
              ☀️ Light
            </label>
            <label class="${theme === 'dark' ? 'active' : ''}">
              <input type="radio" name="theme" value="dark" .checked="${theme === 'dark'}" @change="${() => { theme = 'dark'; renderApp() }}" />
              🌙 Dark
            </label>
          </div>
          <div class="header-links">
            <a
              href="https://www.npmjs.com/package/@mogura/moguchart-core"
              target="_blank"
              rel="noopener noreferrer"
              class="header-link npm-link"
              title="npm: @mogura/moguchart-core"
            >
              <svg viewBox="0 0 780 250" style="width: 26px; height: 11px; fill: #cb3837;"><path d="M240,250h100v-110h110v110h500v-250h-710z M340,140v-60h60v60z M450,140v-60h60v60z M560,140v-60h60v60z"></path></svg>
              <span>npm</span>
            </a>
            <a
              href="https://github.com/hiro-murakami/moguchart-core"
              target="_blank"
              rel="noopener noreferrer"
              class="header-link"
              title="GitHub: moguchart-core"
            >
              <svg viewBox="0 0 16 16" style="width: 13px; height: 13px; fill: currentColor;"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"></path></svg>
              <span>GitHub</span>
            </a>
          </div>
          <div class="lang-group">
            <button class="${currentLang === 'ja' ? 'active' : ''}" @click="${() => setLang('ja')}">日本語</button>
            <button class="${currentLang === 'en' ? 'active' : ''}" @click="${() => setLang('en')}">English</button>
          </div>
        </div>
      </div>

      <!-- 2. ユースケース別ワンクリック・プリセットバー (1行スリム) -->
      <div class="preset-bar">
        <span style="font-size: 11.5px; font-weight: 700; color: ${c.accent}; white-space: nowrap;">
          🚀 ${t.presetLabel}:
        </span>
        <button
          type="button"
          class="preset-pill ${activePresetId === 'standard-wbs' ? 'active' : ''}"
          title="${t.presetStandardWbsDesc}"
          @click="${() => applyScenarioPreset('standard-wbs')}"
        >
          📋 ${t.presetStandardWbs}
        </button>
        <button
          type="button"
          class="preset-pill ${activePresetId === 'interactive-ux' ? 'active' : ''}"
          title="${t.presetInteractiveUxDesc}"
          @click="${() => applyScenarioPreset('interactive-ux')}"
        >
          ✨ ${t.presetInteractiveUx}
        </button>
        <button
          type="button"
          class="preset-pill ${activePresetId === 'baseline-cpm' ? 'active' : ''}"
          title="${t.presetBaselineCpmDesc}"
          @click="${() => applyScenarioPreset('baseline-cpm')}"
        >
          🎯 ${t.presetBaselineCpm}
        </button>
        <button
          type="button"
          class="preset-pill ${activePresetId === 'spreadsheet-grid' ? 'active' : ''}"
          title="${t.presetSpreadsheetGridDesc}"
          @click="${() => applyScenarioPreset('spreadsheet-grid')}"
        >
          📑 ${t.presetSpreadsheetGrid}
        </button>
        <button
          type="button"
          class="preset-pill ${activePresetId === 'hourly-schedule' ? 'active' : ''}"
          title="${t.presetHourlyScheduleDesc}"
          @click="${() => applyScenarioPreset('hourly-schedule')}"
        >
          ⏱️ ${t.presetHourlySchedule}
        </button>
        <span
          class="preset-desc-inline"
          title="${activePresetId === 'interactive-ux'
            ? t.presetInteractiveUxDesc
            : activePresetId === 'baseline-cpm'
              ? t.presetBaselineCpmDesc
              : activePresetId === 'spreadsheet-grid'
                ? t.presetSpreadsheetGridDesc
                : activePresetId === 'hourly-schedule'
                  ? t.presetHourlyScheduleDesc
                  : t.presetStandardWbsDesc}"
        >
          💡
          ${activePresetId === 'interactive-ux'
            ? t.presetInteractiveUxDesc
            : activePresetId === 'baseline-cpm'
              ? t.presetBaselineCpmDesc
              : activePresetId === 'spreadsheet-grid'
                ? t.presetSpreadsheetGridDesc
                : activePresetId === 'hourly-schedule'
                  ? t.presetHourlyScheduleDesc
                  : t.presetStandardWbsDesc}
        </span>
      </div>

      <!-- 3. 統合ツールバー (表示モード + WBS検索・フィルタ + 詳細設定ボタン) -->
      <div class="demo-toolbar">
        <div class="seg-group" title="${t.viewMode}">
          <label class="${viewMode === 'day' ? 'active' : ''}">
            <input type="radio" name="viewMode" value="day" .checked="${viewMode === 'day'}" @change="${() => setViewMode('day')}" />
            ${t.dayUnit}
          </label>
          <label class="${viewMode === 'week' ? 'active' : ''}">
            <input type="radio" name="viewMode" value="week" .checked="${viewMode === 'week'}" @change="${() => setViewMode('week')}" />
            ${t.weekUnit}
          </label>
          <label class="${viewMode === 'month' ? 'active' : ''}">
            <input type="radio" name="viewMode" value="month" .checked="${viewMode === 'month'}" @change="${() => setViewMode('month')}" />
            ${t.monthUnit}
          </label>
          <label class="${viewMode === 'hour' ? 'active' : ''}">
            <input type="radio" name="viewMode" value="hour" .checked="${viewMode === 'hour'}" @change="${() => setViewMode('hour')}" />
            ${t.hourUnit}
          </label>
        </div>

        <span class="toolbar-divider"></span>

        <!-- WBS 階層維持検索 & クイックフィルタ -->
        <div style="position: relative; display: flex; align-items: center; flex: 1 1 180px; max-width: 280px;">
          <span style="position: absolute; left: 9px; font-size: 12px; opacity: 0.65; pointer-events: none;">🔍</span>
          <input
            type="search"
            placeholder="${t.searchPlaceholder}"
            .value="${searchQuery}"
            style="
              width: 100%;
              padding: 4px 24px 4px 27px;
              font-size: 12px;
              border-radius: 6px;
              border: 1px solid ${c.selectBorder};
              background: ${c.selectBg};
              color: ${c.text};
              outline: none;
            "
            @input="${(e: Event) => {
              searchQuery = (e.target as HTMLInputElement).value
              renderApp()
            }}"
          />
          ${searchQuery
            ? html`
                <button
                  type="button"
                  title="${t.filterClear}"
                  style="
                    position: absolute;
                    right: 5px;
                    border: none;
                    background: transparent;
                    color: ${c.textMuted};
                    cursor: pointer;
                    font-size: 12px;
                    line-height: 1;
                    padding: 2px 4px;
                  "
                  @click="${() => {
                    searchQuery = ''
                    renderApp()
                  }}"
                >
                  ✕
                </button>
              `
            : ''}
        </div>

        <div class="seg-group">
          ${(
            [
              { id: 'all', label: t.filterAll },
              { id: 'incomplete', label: t.filterIncomplete },
              { id: 'overdue', label: t.filterOverdue },
              { id: 'milestone', label: t.filterMilestones },
            ] as const
          ).map(
            (chip) => html`
              <label class="${quickFilter === chip.id ? 'active' : ''}">
                <input
                  type="radio"
                  name="quickFilter"
                  value="${chip.id}"
                  .checked="${quickFilter === chip.id}"
                  @change="${() => {
                    quickFilter = chip.id
                    renderApp()
                  }}"
                />
                ${chip.label}
              </label>
            `,
          )}
        </div>

        <span class="select-group">
          ${t.filterModeLabel}
          <select
            class="mini-select"
            @change="${(e: Event) => {
              filterMode = (e.target as HTMLSelectElement).value as GanttFilterMode
              renderApp()
            }}"
          >
            <option value="hide" ?selected="${filterMode === 'hide'}">${t.filterModeHide}</option>
            <option value="dim" ?selected="${filterMode === 'dim'}">${t.filterModeDim}</option>
          </select>
        </span>

        ${filterEval
          ? html`
              <span
                style="
                  font-size: 11.5px;
                  font-weight: 600;
                  padding: 2px 8px;
                  border-radius: 999px;
                  background: ${isDark ? 'rgba(59, 130, 246, 0.2)' : 'rgba(59, 130, 246, 0.12)'};
                  color: ${isDark ? '#93c5fd' : '#1d4ed8'};
                  white-space: nowrap;
                "
              >
                ${t.filterCountBadge(filterEval.matchedRowCount, filterEval.totalRowCount)}
              </span>
              <button
                type="button"
                class="export-btn"
                style="background: #64748b; padding: 3px 8px; font-size: 11px;"
                @click="${() => {
                  searchQuery = ''
                  quickFilter = 'all'
                  renderApp()
                }}"
              >
                ✕ ${t.filterClear}
              </button>
            `
          : ''}

        <div style="margin-left: auto; display: flex; align-items: center; gap: 6px;">
          ${enableSemanticZoom
            ? html`<span class="semantic-badge">
                🔍
                ${t.semanticScaleBadge(
                  (currentSemanticScale ?? viewMode) === 'month'
                    ? t.monthUnit
                    : (currentSemanticScale ?? viewMode) === 'week'
                      ? t.weekUnit
                      : (currentSemanticScale ?? viewMode) === 'hour'
                        ? t.hourUnit
                        : t.dayUnit,
                )}
                (${zoomPercent}%)
              </span>`
            : ''}
          ${zoomPercent !== 100
            ? html`<button
                type="button"
                class="export-btn"
                style="background: #0284c7; padding: 3px 8px; font-size: 11px;"
                title="${t.resetZoomTitle}"
                @click="${() => {
                  zoomPercent = 100
                  const chart = document.getElementById('gantt-chart-instance') as GanttChartElement
                  if (chart) {
                    chart.resetZoom()
                  }
                  renderApp()
                }}"
              >
                ↺ ${zoomPercent}%
              </button>`
            : ''}
          <button
            type="button"
            class="settings-toggle-btn"
            aria-expanded="${isSettingsOpen}"
            @click="${() => {
              isSettingsOpen = !isSettingsOpen
              renderApp()
            }}"
          >
            ⚙️ ${t.settingsButton}
            <span style="font-size: 10px; opacity: 0.85;">${isSettingsOpen ? '▴' : '▾'}</span>
          </button>
        </div>
      </div>

      <!-- 4. 開閉式タブ設定パネル -->
      ${isSettingsOpen
        ? html`
            <div class="settings-panel">
              <div class="settings-tabs" role="tablist">
                ${(
                  [
                    { id: 'display', icon: '🎨', label: t.tabDisplaySize },
                    { id: 'calendar', icon: '📅', label: t.tabCalendar },
                    { id: 'behavior', icon: '⚙️', label: t.tabBehavior },
                    { id: 'tracking', icon: '📊', label: t.tabTracking },
                    { id: 'grid', icon: '📋', label: t.tabGrid },
                  ] as const
                ).map(
                  (tab) => html`
                    <button
                      type="button"
                      role="tab"
                      aria-selected="${activeSettingsTab === tab.id}"
                      class="settings-tab ${activeSettingsTab === tab.id ? 'active' : ''}"
                      @click="${() => {
                        activeSettingsTab = tab.id
                        renderApp()
                      }}"
                    >
                      <span>${tab.icon}</span>
                      <span>${tab.label}</span>
                    </button>
                  `,
                )}
                <button
                  type="button"
                  class="settings-close-btn"
                  title="${t.closeSettings}"
                  @click="${() => {
                    isSettingsOpen = false
                    renderApp()
                  }}"
                >
                  ✕
                </button>
              </div>

              <div class="settings-body">
                ${activeSettingsTab === 'display'
                  ? html`
                      <div class="settings-row">
                        <span class="select-group">
                          🔗 ${t.lineStyle}
                          <span class="seg-group">
                            <label class="${dependencyLineStyle === 'curve' ? 'active' : ''}">
                              <input type="radio" name="depLineStyle" value="curve" .checked="${dependencyLineStyle === 'curve'}" @change="${() => { dependencyLineStyle = 'curve'; renderApp() }}" />
                              ${t.lineCurve}
                            </label>
                            <label class="${dependencyLineStyle === 'orthogonal' ? 'active' : ''}">
                              <input type="radio" name="depLineStyle" value="orthogonal" .checked="${dependencyLineStyle === 'orthogonal'}" @change="${() => { dependencyLineStyle = 'orthogonal'; renderApp() }}" />
                              ${t.lineOrthogonal}
                            </label>
                          </span>
                        </span>

                        <span class="select-group">
                          🏷️ ${t.labelPosition}
                          <span class="seg-group">
                            <label class="${barLabelPosition === 'inside' ? 'active' : ''}">
                              <input type="radio" name="barLabelPos" value="inside" .checked="${barLabelPosition === 'inside'}" @change="${() => { barLabelPosition = 'inside'; renderApp() }}" />
                              ${t.labelInside}
                            </label>
                            <label class="${barLabelPosition === 'auto' ? 'active' : ''}">
                              <input type="radio" name="barLabelPos" value="auto" .checked="${barLabelPosition === 'auto'}" @change="${() => { barLabelPosition = 'auto'; renderApp() }}" />
                              ${t.labelAuto}
                            </label>
                            <label class="${barLabelPosition === 'right' ? 'active' : ''}">
                              <input type="radio" name="barLabelPos" value="right" .checked="${barLabelPosition === 'right'}" @change="${() => { barLabelPosition = 'right'; renderApp() }}" />
                              ${t.labelRight}
                            </label>
                            <label class="${barLabelPosition === 'left' ? 'active' : ''}">
                              <input type="radio" name="barLabelPos" value="left" .checked="${barLabelPosition === 'left'}" @change="${() => { barLabelPosition = 'left'; renderApp() }}" />
                              ${t.labelLeft}
                            </label>
                          </span>
                        </span>

                        <label class="toggle-label">
                          <input type="checkbox" .checked="${showMinimap}" @change="${(e: Event) => { showMinimap = (e.target as HTMLInputElement).checked; renderApp() }}" />
                          <span class="toggle-track"></span>
                          ${t.showMinimap}
                        </label>
                        <label class="toggle-label">
                          <input type="checkbox" .checked="${enableCustomRendering}" @change="${(e: Event) => { enableCustomRendering = (e.target as HTMLInputElement).checked; renderApp() }}" />
                          <span class="toggle-track"></span>
                          ${t.customRendering}
                        </label>
                        <label class="toggle-label">
                          <input type="checkbox" .checked="${showHiddenRows}" @change="${(e: Event) => { showHiddenRows = (e.target as HTMLInputElement).checked; renderApp() }}" />
                          <span class="toggle-track"></span>
                          ${t.showHiddenRows}
                        </label>
                        <label class="toggle-label" style="font-weight: 600;">
                          <input
                            type="checkbox"
                            .checked="${isLargeScaleMode}"
                            @change="${(e: Event) => toggleLargeScaleMode((e.target as HTMLInputElement).checked)}"
                          />
                          <span class="toggle-track"></span>
                          🚀 ${t.largeScaleMode}
                        </label>
                      </div>

                      <div class="settings-row">
                        <span class="select-group" style="${viewMode === 'month' ? 'opacity: 0.5;' : ''}">
                          ${t.snapUnit}
                          <select
                            class="mini-select"
                            .disabled="${viewMode === 'month'}"
                            @change="${(e: Event) => { snapDuration = Number((e.target as HTMLSelectElement).value); renderApp() }}"
                          >
                            ${[6, 15, 30, 60, 180, 720, 1440].map(
                              (d) => html`
                                <option value="${d}" ?selected="${snapDuration === d}">
                                  ${d === 1440 ? t.oneDay : d === 43200 ? t.oneMonth : t.minutes(d)}
                                </option>
                              `,
                            )}
                          </select>
                        </span>
                        <span class="select-group">
                          ${t.barHeight}
                          <select
                            class="mini-select"
                            @change="${(e: Event) => { barHeight = Number((e.target as HTMLSelectElement).value); renderApp() }}"
                          >
                            ${[20, 28, 40, 50, 60].map(
                              (h) => html`<option value="${h}" ?selected="${barHeight === h}">${h}px</option>`,
                            )}
                          </select>
                        </span>
                        <span class="select-group">
                          ${viewMode === 'month' ? t.monthWidth : t.dayWidth}
                          <select
                            class="mini-select"
                            @change="${(e: Event) => {
                              const val = Number((e.target as HTMLSelectElement).value)
                              if (viewMode === 'month') { pxPerMonth = val } else { pxPerDay = val }
                              renderApp()
                            }}"
                          >
                            ${viewMode === 'month'
                              ? [24, 48, 64, 128, 256].map(
                                  (w) => html`<option value="${w}" ?selected="${pxPerMonth === w}">${w}px</option>`,
                                )
                              : [12, 24, 48, 96, 144, 240, 480, 720, 960, 1440, 2880].map(
                                  (w) => html`<option value="${w}" ?selected="${pxPerDay === w}">${w}px</option>`,
                                )}
                          </select>
                        </span>
                        <span class="select-group">
                          ${t.rowHeaderWidth}
                          <select
                            class="mini-select"
                            @change="${(e: Event) => { rowHeaderWidth = Number((e.target as HTMLSelectElement).value); renderApp() }}"
                          >
                            ${[150, 200, 250, 300, 400, 500, 600, 700, 800, 1000].map(
                              (w) => html`<option value="${w}" ?selected="${rowHeaderWidth === w}">${w}px</option>`,
                            )}
                            ${![150, 200, 250, 300, 400, 500, 600, 700, 800, 1000].includes(rowHeaderWidth)
                              ? html`<option value="${rowHeaderWidth}" selected>${rowHeaderWidth}px</option>`
                              : ''}
                          </select>
                        </span>
                        <span class="select-group">
                          ${t.zoomLevel}
                          <select
                            class="mini-select"
                            @change="${(e: Event) => {
                              const val = Number((e.target as HTMLSelectElement).value)
                              zoomPercent = val
                              const chart = document.getElementById('gantt-chart-instance') as GanttChartElement
                              if (chart) {
                                chart.zoomToPercent(val)
                              }
                              renderApp()
                            }}"
                          >
                            ${CHROME_ZOOM_LEVELS.map(
                              (lvl) => html`<option value="${lvl}" ?selected="${zoomPercent === lvl}">${lvl}%</option>`,
                            )}
                          </select>
                          <button
                            class="export-btn"
                            style="background: ${zoomPercent === 100 ? '#94a3b8' : '#0284c7'}; padding: 3px 8px; font-size: 11px;"
                            ?disabled="${zoomPercent === 100}"
                            title="${t.resetZoomTitle}"
                            @click="${() => {
                              zoomPercent = 100
                              const chart = document.getElementById('gantt-chart-instance') as GanttChartElement
                              if (chart) {
                                chart.resetZoom()
                              }
                              renderApp()
                            }}"
                          >
                            ↺ ${t.resetZoom}
                          </button>
                        </span>
                        <span class="select-group">
                          ${t.tooltipDelay}
                          <select
                            class="mini-select"
                            @change="${(e: Event) => { tooltipDelay = Number((e.target as HTMLSelectElement).value); renderApp() }}"
                          >
                            ${[0, 500, 1000].map((d) => html`<option value="${d}" ?selected="${tooltipDelay === d}">${d}ms</option>`)}
                          </select>
                        </span>
                        <label class="toggle-label">
                          <input type="checkbox" .checked="${cursorTooltip}" @change="${(e: Event) => { cursorTooltip = (e.target as HTMLInputElement).checked; renderApp() }}" />
                          <span class="toggle-track"></span>
                          ${t.cursorTooltip}
                        </label>
                        <label class="toggle-label">
                          <input type="checkbox" .checked="${stickyBarLabel}" @change="${(e: Event) => { stickyBarLabel = (e.target as HTMLInputElement).checked; renderApp() }}" />
                          <span class="toggle-track"></span>
                          ${t.stickyBarLabel}
                        </label>
                        <button
                          class="export-btn"
                          style="background: #0284c7; padding: 3px 8px; font-size: 11px;"
                          @click="${() => {
                            const chart = document.getElementById('gantt-chart-instance') as GanttChartElement
                            chart?.scrollToToday({ align: 'center', behavior: 'smooth' })
                          }}"
                        >
                          📅 ${t.scrollToToday}
                        </button>
                      </div>
                    `
                  : activeSettingsTab === 'calendar'
                    ? html`
                        <div class="settings-row">
                          <label class="toggle-label">
                            <input type="checkbox" .checked="${showQuarters}" @change="${(e: Event) => { showQuarters = (e.target as HTMLInputElement).checked; renderApp() }}" />
                            <span class="toggle-track"></span>
                            ${t.showQuarters}
                          </label>
                          ${showQuarters
                            ? html`
                                <span class="select-group">
                                  ${t.quarterStartMonthLabel}
                                  <select
                                    class="mini-select"
                                    @change="${(e: Event) => {
                                      quarterStartMonth = Number((e.target as HTMLSelectElement).value) as 1 | 4 | 10
                                      renderApp()
                                    }}"
                                  >
                                    <option value="1" ?selected="${quarterStartMonth === 1}">${t.fiscalYearJan}</option>
                                    <option value="4" ?selected="${quarterStartMonth === 4}">${t.fiscalYearApr}</option>
                                    <option value="10" ?selected="${quarterStartMonth === 10}">${t.fiscalYearOct}</option>
                                  </select>
                                </span>
                              `
                            : ''}
                          <label class="toggle-label">
                            <input type="checkbox" .checked="${showMonths}" @change="${(e: Event) => { showMonths = (e.target as HTMLInputElement).checked; renderApp() }}" />
                            <span class="toggle-track"></span>
                            ${t.showYearMonth}
                          </label>
                          <label class="toggle-label">
                            <input type="checkbox" .checked="${showDays}" @change="${(e: Event) => { showDays = (e.target as HTMLInputElement).checked; renderApp() }}" />
                            <span class="toggle-track"></span>
                            ${t.showDates}
                          </label>
                          <label class="toggle-label">
                            <input type="checkbox" .checked="${showTime}" @change="${(e: Event) => { showTime = (e.target as HTMLInputElement).checked; renderApp() }}" />
                            <span class="toggle-track"></span>
                            ${t.showTime}
                          </label>
                          <label class="toggle-label">
                            <input type="checkbox" .checked="${autoExtend}" @change="${(e: Event) => { autoExtend = (e.target as HTMLInputElement).checked; renderApp() }}" />
                            <span class="toggle-track"></span>
                            ${t.autoExtendTimeline}
                          </label>
                          <label class="toggle-label">
                            <input type="checkbox" .checked="${showCurrentTime}" @change="${(e: Event) => { showCurrentTime = (e.target as HTMLInputElement).checked; renderApp() }}" />
                            <span class="toggle-track"></span>
                            ${t.showCurrentTimeLine}
                          </label>
                          <label class="toggle-label">
                            <input type="checkbox" .checked="${showCurrentTimeBadge}" @change="${(e: Event) => { showCurrentTimeBadge = (e.target as HTMLInputElement).checked; renderApp() }}" />
                            <span class="toggle-track"></span>
                            ${t.showCurrentTimeBadge}
                          </label>
                          <label class="toggle-label">
                            <input type="checkbox" .checked="${currentTimeUpdateInterval > 0}" @change="${(e: Event) => { currentTimeUpdateInterval = (e.target as HTMLInputElement).checked ? 1000 : 0; renderApp() }}" />
                            <span class="toggle-track"></span>
                            ${t.autoUpdateTime}
                          </label>
                          <label class="toggle-label">
                            <input type="checkbox" .checked="${showCursorLine}" @change="${(e: Event) => { showCursorLine = (e.target as HTMLInputElement).checked; renderApp() }}" />
                            <span class="toggle-track"></span>
                            ${t.cursorLine}
                          </label>
                          ${viewMode === 'week'
                            ? html`
                                <span class="select-group">
                                  ${t.weekStartDay}
                                  <select
                                    class="mini-select"
                                    @change="${(e: Event) => {
                                      weekStartDay = Number((e.target as HTMLSelectElement).value) as 0 | 1 | 2 | 3 | 4 | 5 | 6
                                      renderApp()
                                    }}"
                                  >
                                    ${t.dayNames.map(
                                      (name: string, i: number) => html`
                                        <option value="${i}" ?selected="${weekStartDay === i}">${name}</option>
                                      `,
                                    )}
                                  </select>
                                </span>
                              `
                            : ''}
                        </div>

                        <div class="settings-row">
                          <span class="select-group">
                            ${t.calendarModeLabel}
                            <select
                              class="mini-select"
                              @change="${(e: Event) => {
                                calendarMode = (e.target as HTMLSelectElement).value as 'calendar' | 'weekends' | 'weekends-holidays'
                                renderApp()
                              }}"
                            >
                              <option value="calendar" ?selected="${calendarMode === 'calendar'}">${t.calendarModeCalendar}</option>
                              <option value="weekends" ?selected="${calendarMode === 'weekends'}">${t.calendarModeWeekends}</option>
                              <option value="weekends-holidays" ?selected="${calendarMode === 'weekends-holidays'}">${t.calendarModeHolidays}</option>
                            </select>
                          </span>
                          <span class="select-group" style="flex-wrap: wrap;">
                            ${t.nonWorkingDaysLabel}
                            <span style="display: inline-flex; gap: 3px;">
                              ${t.dayNames.map((dayLabel: string, dayIdx: number) => {
                                const isChecked = nonWorkingDays.includes(dayIdx)
                                return html`
                                  <button
                                    type="button"
                                    style="
                                      padding: 2px 7px;
                                      font-size: 11px;
                                      font-weight: 600;
                                      border-radius: 5px;
                                      cursor: pointer;
                                      border: 1px solid ${isChecked ? c.accent : c.selectBorder};
                                      background: ${isChecked ? c.accent : c.selectBg};
                                      color: ${isChecked ? '#ffffff' : c.text};
                                      transition: all 0.15s;
                                    "
                                    @click="${() => {
                                      if (nonWorkingDays.includes(dayIdx)) {
                                        nonWorkingDays = nonWorkingDays.filter((d) => d !== dayIdx)
                                      } else {
                                        nonWorkingDays = [...nonWorkingDays, dayIdx].sort((a, b) => a - b)
                                      }
                                      renderApp()
                                    }}"
                                  >
                                    ${dayLabel.replace('曜', '')}
                                  </button>
                                `
                              })}
                            </span>
                          </span>
                          <label class="toggle-label">
                            <input
                              type="checkbox"
                              .checked="${enableCustomNonWorkingDates}"
                              @change="${(e: Event) => {
                                enableCustomNonWorkingDates = (e.target as HTMLInputElement).checked
                                renderApp()
                              }}"
                            />
                            <span class="toggle-track"></span>
                            ${t.enableCustomNonWorkingDates}
                          </label>
                          <label class="toggle-label">
                            <input type="checkbox" .checked="${preserveWorkingDaysOnDrag}" @change="${(e: Event) => { preserveWorkingDaysOnDrag = (e.target as HTMLInputElement).checked; renderApp() }}" />
                            <span class="toggle-track"></span>
                            ${t.preserveWorkingDaysOnDrag}
                          </label>
                        </div>
                      `
                    : activeSettingsTab === 'behavior'
                      ? html`
                          <div class="settings-row">
                            <label class="toggle-label">
                              <input type="checkbox" .checked="${isReadOnly}" @change="${(e: Event) => { isReadOnly = (e.target as HTMLInputElement).checked; renderApp() }}" />
                              <span class="toggle-track"></span>
                              ${t.readOnlyMode}
                            </label>
                            <label class="toggle-label">
                              <input
                                type="checkbox"
                                .checked="${enableTaskCreation}"
                                @change="${(e: Event) => {
                                  enableTaskCreation = (e.target as HTMLInputElement).checked
                                  renderApp()
                                }}"
                              />
                              <span class="toggle-track"></span>
                              ✨ ${t.enableTaskCreation}
                            </label>
                            <label class="toggle-label">
                              <input
                                type="checkbox"
                                .checked="${enableSemanticZoom}"
                                @change="${(e: Event) => {
                                  enableSemanticZoom = (e.target as HTMLInputElement).checked
                                  if (enableSemanticZoom) {
                                    currentSemanticScale = viewMode
                                    const minSpanMs = 365 * 24 * 60 * 60 * 1000
                                    if (chartEnd.getTime() - demoChartStart.getTime() < minSpanMs) {
                                      chartEnd.setTime(demoChartStart.getTime() + minSpanMs)
                                    }
                                  } else {
                                    currentSemanticScale = undefined
                                  }
                                  renderApp()
                                }}"
                              />
                              <span class="toggle-track"></span>
                              🔍 ${t.enableSemanticZoom}
                            </label>
                            <label class="toggle-label">
                              <input type="checkbox" .checked="${enableMarquee}" @change="${(e: Event) => { enableMarquee = (e.target as HTMLInputElement).checked; renderApp() }}" />
                              <span class="toggle-track"></span>
                              ${t.enableMarqueeSelection}
                            </label>
                            <label class="toggle-label">
                              <input type="checkbox" .checked="${enableRowReordering}" @change="${(e: Event) => { enableRowReordering = (e.target as HTMLInputElement).checked; renderApp() }}" />
                              <span class="toggle-track"></span>
                              ${t.enableRowReorder}
                            </label>
                            <label class="toggle-label">
                              <input type="checkbox" .checked="${enableCrossRowMove}" @change="${(e: Event) => { enableCrossRowMove = (e.target as HTMLInputElement).checked; renderApp() }}" />
                              <span class="toggle-track"></span>
                              ${t.enableCrossRowMove}
                            </label>
                            <label class="toggle-label">
                              <input type="checkbox" .checked="${rowHeaderResizable}" @change="${(e: Event) => { rowHeaderResizable = (e.target as HTMLInputElement).checked; renderApp() }}" />
                              <span class="toggle-track"></span>
                              ${t.rowHeaderResize}
                            </label>
                            <label class="toggle-label">
                              <input type="checkbox" .checked="${showDragInfoOverlay}" @change="${(e: Event) => { showDragInfoOverlay = (e.target as HTMLInputElement).checked; renderApp() }}" />
                              <span class="toggle-track"></span>
                              ${t.showDragInfo}
                            </label>
                          </div>

                          <div class="settings-row">
                            <label class="toggle-label">
                              <input type="checkbox" .checked="${showConnectors}" @change="${(e: Event) => { showConnectors = (e.target as HTMLInputElement).checked; renderApp() }}" />
                              <span class="toggle-track"></span>
                              ${t.showConnectors}
                            </label>
                            <label class="toggle-label">
                              <input type="checkbox" .checked="${showCriticalPath}" @change="${(e: Event) => { showCriticalPath = (e.target as HTMLInputElement).checked; renderApp() }}" />
                              <span class="toggle-track"></span>
                              🔥 ${t.showCriticalPath}
                            </label>
                            <label class="toggle-label">
                              <input type="checkbox" .checked="${autoSchedule}" @change="${(e: Event) => { autoSchedule = (e.target as HTMLInputElement).checked; renderApp() }}" />
                              <span class="toggle-track"></span>
                              ${t.autoScheduleLabel}
                            </label>
                            <span class="select-group" style="${!autoSchedule ? 'opacity: 0.5; pointer-events: none;' : ''}">
                              ${t.scheduleModeLabel}
                              <select
                                class="mini-select"
                                @change="${(e: Event) => { scheduleMode = (e.target as HTMLSelectElement).value as AutoScheduleMode; renderApp() }}"
                              >
                                <option value="push-only" ?selected="${scheduleMode === 'push-only'}">Push Only</option>
                                <option value="strict" ?selected="${scheduleMode === 'strict'}">Strict (ASAP)</option>
                              </select>
                            </span>
                            <label class="toggle-label">
                              <input type="checkbox" .checked="${showConstraintDragGuide}" @change="${(e: Event) => { showConstraintDragGuide = (e.target as HTMLInputElement).checked; renderApp() }}" />
                              <span class="toggle-track"></span>
                              ${t.constraintShadeLabel}
                            </label>
                            <label class="toggle-label">
                              <input type="checkbox" .checked="${clampConstraintOnDrop}" @change="${(e: Event) => { clampConstraintOnDrop = (e.target as HTMLInputElement).checked; renderApp() }}" />
                              <span class="toggle-track"></span>
                              ${t.clampConstraintLabel}
                            </label>
                          </div>
                        `
                      : activeSettingsTab === 'tracking'
                        ? html`
                            <div class="settings-row">
                              <span class="settings-sublabel">📈 ${t.sectionProgress}</span>
                              <label class="toggle-label">
                                <input type="checkbox" .checked="${enableProgress}" @change="${(e: Event) => { enableProgress = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.enableProgress}
                              </label>
                              <label class="toggle-label" style="${!enableProgress ? 'opacity: 0.5; pointer-events: none;' : ''}">
                                <input type="checkbox" .checked="${editableProgress}" @change="${(e: Event) => { editableProgress = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.editableProgress}
                              </label>
                              <label class="toggle-label" style="${!enableProgress ? 'opacity: 0.5; pointer-events: none;' : ''}">
                                <input type="checkbox" .checked="${showProgressLabel}" @change="${(e: Event) => { showProgressLabel = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.showProgressLabel}
                              </label>
                              <label class="toggle-label" style="${!enableProgress ? 'opacity: 0.5; pointer-events: none;' : ''}">
                                <input type="checkbox" .checked="${showSummaryProgressLabel}" @change="${(e: Event) => { showSummaryProgressLabel = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.showSummaryProgressLabel}
                              </label>
                            </div>

                            <div class="settings-row">
                              <span class="settings-sublabel">🏁 ${t.sectionDeadline}</span>
                              <label class="toggle-label">
                                <input type="checkbox" .checked="${enableDeadline}" @change="${(e: Event) => { enableDeadline = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.enableDeadline}
                              </label>
                              <label class="toggle-label" style="${!enableDeadline ? 'opacity: 0.5; pointer-events: none;' : ''}">
                                <input type="checkbox" .checked="${editableDeadline}" @change="${(e: Event) => { editableDeadline = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.editableDeadline}
                              </label>
                              <label class="toggle-label" style="${!enableDeadline ? 'opacity: 0.5; pointer-events: none;' : ''}">
                                <input type="checkbox" .checked="${highlightOverdue}" @change="${(e: Event) => { highlightOverdue = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.highlightOverdue}
                              </label>
                              <label class="toggle-label" style="${!enableDeadline ? 'opacity: 0.5; pointer-events: none;' : ''}">
                                <input type="checkbox" .checked="${showDeadlineConnector}" @change="${(e: Event) => { showDeadlineConnector = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.showDeadlineConnector}
                              </label>
                            </div>

                            <div class="settings-row">
                              <span class="settings-sublabel">📊 ${t.sectionBaseline}</span>
                              <label class="toggle-label">
                                <input type="checkbox" .checked="${enableBaseline}" @change="${(e: Event) => { enableBaseline = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.enableBaseline}
                              </label>
                              <label class="toggle-label" style="${!enableBaseline ? 'opacity: 0.5; pointer-events: none;' : ''}">
                                <input type="checkbox" .checked="${highlightDelay}" @change="${(e: Event) => { highlightDelay = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.highlightDelay}
                              </label>
                              <span class="select-group" style="${!enableBaseline ? 'opacity: 0.5; pointer-events: none;' : ''}">
                                ${t.baselinePosition}
                                <select
                                  class="mini-select"
                                  @change="${(e: Event) => { baselinePosition = (e.target as HTMLSelectElement).value as any; renderApp() }}"
                                >
                                  <option value="bottom" ?selected="${baselinePosition === 'bottom'}">Bottom (下部)</option>
                                  <option value="top" ?selected="${baselinePosition === 'top'}">Top (上部)</option>
                                  <option value="overlay" ?selected="${baselinePosition === 'overlay'}">Overlay (重ね合わせ)</option>
                                </select>
                              </span>
                            </div>

                            <div class="settings-row">
                              <span class="settings-sublabel">🗓️ ${t.sectionTimeRanges}</span>
                              <label class="toggle-label">
                                <input type="checkbox" .checked="${enableTimeRanges}" @change="${(e: Event) => { enableTimeRanges = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.enableTimeRanges}
                              </label>
                            </div>

                            <div class="settings-row">
                              <span class="settings-sublabel">⚡ ${t.sectionProgressLine}</span>
                              <label class="toggle-label">
                                <input type="checkbox" .checked="${enableProgressLine}" @change="${(e: Event) => { enableProgressLine = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.enableProgressLine}
                              </label>
                            </div>

                            <div class="settings-row">
                              <span class="settings-sublabel">📏 ${t.sectionFloat}</span>
                              <label class="toggle-label">
                                <input type="checkbox" .checked="${enableFloat}" @change="${(e: Event) => { enableFloat = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.enableFloat}
                              </label>
                              <span class="select-group" style="${!enableFloat ? 'opacity: 0.5; pointer-events: none;' : ''}">
                                ${t.floatModeLabel}
                                <select
                                  class="mini-select"
                                  @change="${(e: Event) => { floatDisplayMode = (e.target as HTMLSelectElement).value as any; renderApp() }}"
                                >
                                  <option value="total" ?selected="${floatDisplayMode === 'total'}">Total</option>
                                  <option value="free" ?selected="${floatDisplayMode === 'free'}">Free</option>
                                  <option value="both" ?selected="${floatDisplayMode === 'both'}">Both</option>
                                </select>
                              </span>
                              <label class="toggle-label" style="${!enableFloat ? 'opacity: 0.5; pointer-events: none;' : ''}">
                                <input type="checkbox" .checked="${showFloatLabels}" @change="${(e: Event) => { showFloatLabels = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.showFloatLabel}
                              </label>
                            </div>
                          `
                        : html`
                            <div class="settings-row">
                              <label class="toggle-label">
                                <input
                                  type="checkbox"
                                  .checked="${enableGrid}"
                                  @change="${(e: Event) => {
                                    enableGrid = (e.target as HTMLInputElement).checked
                                    rowHeaderWidth = enableGrid ? getActiveGridTotalWidth() : 200
                                    renderApp()
                                  }}"
                                />
                                <span class="toggle-track"></span>
                                ${t.enableGrid}
                              </label>
                              <label class="toggle-label" style="${!enableGrid ? 'opacity: 0.5; pointer-events: none;' : ''}">
                                <input type="checkbox" .checked="${enableGridEdit}" @change="${(e: Event) => { enableGridEdit = (e.target as HTMLInputElement).checked; renderApp() }}" />
                                <span class="toggle-track"></span>
                                ${t.enableGridEdit}
                              </label>
                              <label class="toggle-label" style="${!enableGrid ? 'opacity: 0.5; pointer-events: none;' : ''}">
                                <input
                                  type="checkbox"
                                  .checked="${pinLeadingColumns}"
                                  @change="${(e: Event) => {
                                    pinLeadingColumns = (e.target as HTMLInputElement).checked
                                    if (pinLeadingColumns && enableGrid && rowHeaderWidth > 520) {
                                      rowHeaderWidth = 520
                                    }
                                    renderApp()
                                  }}"
                                />
                                <span class="toggle-track"></span>
                                📌 ${t.pinLeadingColumns}
                              </label>
                              <label class="toggle-label" style="${!enableGrid ? 'opacity: 0.5; pointer-events: none;' : ''}">
                                <input
                                  type="checkbox"
                                  .checked="${showWorkingDaysColumn}"
                                  @change="${(e: Event) => {
                                    showWorkingDaysColumn = (e.target as HTMLInputElement).checked
                                    rowHeaderWidth = getActiveGridTotalWidth()
                                    renderApp()
                                  }}"
                                />
                                <span class="toggle-track"></span>
                                ${t.showWorkingDaysColumn}
                              </label>
                              <label class="toggle-label" style="${!enableGrid ? 'opacity: 0.5; pointer-events: none;' : ''}">
                                <input
                                  type="checkbox"
                                  .checked="${showDeadlineColumn}"
                                  @change="${(e: Event) => {
                                    showDeadlineColumn = (e.target as HTMLInputElement).checked
                                    rowHeaderWidth = getActiveGridTotalWidth()
                                    renderApp()
                                  }}"
                                />
                                <span class="toggle-track"></span>
                                ${t.showDeadlineColumn}
                              </label>
                            </div>
                          `}
              </div>
            </div>
          `
        : ''}

      <!-- 5. チャートワークスペース (ビューポート残り高さいっぱいに伸縮) -->
      <div class="demo-workspace">
        <div class="demo-chart-area">
          <gantt-chart
            style="flex: 1 1 0; min-height: 0; height: 100%;"
            .rows="${rows}"
            .option="${option}"
            .selectedRowIds="${selectedIds}"
            theme="${theme}"
            @calendar-range-change="${(e: CustomEvent<CalendarRangeChangeEventDetail>) => {
              demoChartStart = new Date(e.detail.start)
              chartEnd.setTime(e.detail.end.getTime())
            }}"
            @zoom-change="${(e: CustomEvent<ZoomChangeEventDetail>) => {
              let changed = false
              if (typeof e.detail?.zoomPercent === 'number' && zoomPercent !== e.detail.zoomPercent) {
                zoomPercent = e.detail.zoomPercent
                changed = true
              }
              if (e.detail?.semanticScale !== currentSemanticScale) {
                currentSemanticScale = e.detail?.semanticScale
                changed = true
              }
              if (changed) {
                renderApp()
              }
            }}"
            @task-create="${(e: CustomEvent<TaskCreateEventDetail>) => {
              console.log('Task Created:', e.detail)
            }}"
            @history-change="${(e: CustomEvent<HistoryChangeEventDetail>) => {
              canUndo = e.detail.canUndo
              canRedo = e.detail.canRedo
              renderApp()
            }}"
            @rows-change="${(e: CustomEvent) => {
              rows = e.detail
              renderApp()
            }}"
            @task-update="${handleTaskUpdate}"
            @task-dblclick="${handleTaskDblClick}"
            @task-contextmenu="${handleTaskContextMenu}"
            @task-delete="${handleTaskDelete}"
            @row-header-resize="${handleRowHeaderResize}"
            @column-resize="${(e: CustomEvent<ColumnResizeEventDetail>) => {
              const resizedMap = new Map(e.detail.columns.map((c) => [c.id, c.width]))
              demoGridColumns = demoGridColumns.map((c) =>
                resizedMap.has(c.id) ? { ...c, width: resizedMap.get(c.id) } : c,
              )
            }}"
            @row-toggle-collapse="${(e: CustomEvent<RowToggleCollapseEventDetail>) => {
              const { rowId, collapsed } = e.detail
              rows = rows.map((r) => (r.id === rowId ? { ...r, collapsed } : r))
            }}"
            @row-selection-change="${(e: CustomEvent<RowSelectionChangeEventDetail>) => {
              selectedIds = e.detail.selectedIds
              renderApp()
            }}"
            .selectedTaskIds="${selectedTaskIds}"
            @bar-selection-change="${(e: CustomEvent<BarSelectionChangeEventDetail>) => {
              selectedTaskIds = e.detail.selectedIds
              renderApp()
            }}"
            id="gantt-chart-instance"
            @task-drop="${handleTaskDrop}"
            @row-header-click="${(e: CustomEvent<RowHeaderClickEventDetail>) => {
              console.log('Row header clicked:', e.detail)
            }}"
            @row-header-contextmenu="${(e: CustomEvent<RowHeaderContextMenuEventDetail>) => {
              console.log('Row header context menu:', e.detail)
            }}"
            @dependency-create="${(e: CustomEvent) => {
              console.log('Dependency created:', e.detail)
            }}"
            @dependency-click="${(e: CustomEvent) => {
              console.log('Dependency clicked:', e.detail)
            }}"
            @dependency-select="${(e: CustomEvent<DependencySelectEventDetail>) => {
              console.log('Dependency selected:', e.detail)
            }}"
            @dependency-update="${(e: CustomEvent<DependencyUpdateEventDetail>) => {
              console.log('Dependency updated:', e.detail)
            }}"
            @dependency-delete="${(e: CustomEvent<DependencyDeleteEventDetail>) => {
              console.log('Dependency deleted:', e.detail)
            }}"
            @filter-change="${(e: CustomEvent<FilterChangeEventDetail>) => {
              console.log('Filter changed:', e.detail)
            }}"
            @task-progress-change="${(e: CustomEvent<TaskProgressChangeEventDetail>) => {
              console.log('Task progress changed:', e.detail)
            }}"
            @task-deadline-change="${(e: CustomEvent<TaskDeadlineChangeEventDetail>) => {
              console.log('Task deadline changed:', e.detail)
            }}"
          />
        </div>

        ${showUnassignedTasks
          ? html`
              <div
                style="
                  width: ${isUnassignedTasksOpen ? '220px' : '40px'};
                  padding: ${isUnassignedTasksOpen ? '12px' : '0'};
                  flex-shrink: 0;
                  background: ${c.cardBg};
                  border: 1px solid ${c.cardBorder};
                  border-radius: 8px;
                  height: 100%;
                  min-height: 0;
                  transition: width 0.25s ease, padding 0.25s ease;
                  overflow: hidden;
                  display: flex;
                  flex-direction: column;
                "
              >
                <h3
                  style="
                    margin: 0;
                    padding: ${isUnassignedTasksOpen ? '0' : '10px 6px'};
                    width: 100%;
                    height: ${isUnassignedTasksOpen ? 'auto' : '100%'};
                    box-sizing: border-box;
                    font-size: 14px;
                    cursor: pointer;
                    user-select: none;
                    writing-mode: ${isUnassignedTasksOpen ? 'horizontal-tb' : 'vertical-rl'};
                    transform: none;
                    display: flex;
                    align-items: center;
                    justify-content: flex-start;
                    gap: ${isUnassignedTasksOpen ? '4px' : '8px'};
                  "
                  @click="${() => {
                    isUnassignedTasksOpen = !isUnassignedTasksOpen
                    renderApp()
                  }}"
                >
                  <span>${t.candidateTasks}</span>
                </h3>
                ${isUnassignedTasksOpen
                  ? html` <div
                      style="display: flex; flex-direction: column; gap: 8px; overflow-y: auto; flex-grow: 1; margin-top: 12px;"
                    >
                      ${unassignedTasks.map(
                        (task) => html`
                          <div
                            draggable="true"
                            @dragstart="${(e: DragEvent) => handleTaskDragStart(e, task)}"
                            @dragend="${handleTaskDragEnd}"
                            style="
                              padding: 12px;
                              background: ${isDark ? '#334155' : 'white'};
                              border: 1px solid ${c.selectBorder};
                              border-radius: 6px;
                              cursor: grab;
                              user-select: none;
                              box-shadow: 0 1px 2px rgba(0,0,0,0.1);
                              transition: box-shadow 0.15s;
                            "
                          >
                            <div
                              style="
                                height: 16px;
                                width: ${isMilestoneTask(task) ? '16px' : '100%'};
                                border-radius: 2px;
                                margin-bottom: 8px;
                                transform: ${isMilestoneTask(task) ? 'rotate(45deg)' : 'none'};
                                margin-left: ${isMilestoneTask(task) ? '4px' : '0'};
                                ${task.style || ''};
                                ${getPatternStyle(task.pattern)};
                              "
                            ></div>
                            <div style="font-weight: bold; font-size: 14px; margin-bottom: 4px;">
                              ${isMilestoneTask(task) ? `◆ ${task.name}` : task.deadline ? `🏁 ${task.name}` : task.name}
                            </div>
                            <div style="font-size: 12px; opacity: 0.7;">
                              ${t.duration}
                              ${isMilestoneTask(task)
                                ? 0
                                : Math.trunc(
                                    (task.end.getTime() - task.start.getTime()) /
                                      (viewMode === 'day' ? 1000 * 60 * 60 * 24 : 1000 * 60 * 60),
                                  )}
                              ${viewMode === 'day' ? t.daysUnit : t.hoursUnit}
                            </div>
                          </div>
                        `,
                      )}
                      ${unassignedTasks.length === 0
                        ? html`<div style="opacity: 0.5; font-size: 14px; text-align: center; padding: 20px;">
                            ${t.noTasks}
                          </div>`
                        : ''}
                    </div>`
                  : ''}
              </div>
            `
          : ''}
      </div>
    </div>
  `
  render(template, document.getElementById('app')!)
}

const handleTaskDragStart = (e: DragEvent, task: GanttTask) => {
  if (e.dataTransfer) {
    e.dataTransfer.setData('application/json', JSON.stringify(task))
    e.dataTransfer.effectAllowed = 'copy'

    // ドラッグイメージをカスタマイズ
    const dragImage = document.createElement('div')
    dragImage.id = 'custom-drag-image'
    dragImage.style.cssText = `
      position: absolute;
      top: -9999px;
      left: -9999px;
      width: 180px;
      height: ${barHeight}px;
      border-radius: 4px;
      padding: 0 8px;
      display: flex;
      align-items: center;
      font-size: 12px;
      color: white;
      font-weight: bold;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      background-color: #3b82f6;
      ${task.style || ''};
      ${getPatternStyle(task.pattern)};
    `
    dragImage.textContent = task.name || ''
    document.body.appendChild(dragImage)

    e.dataTransfer.setDragImage(dragImage, 0, 0)
  }
  // チャートコンポーネントにドラッグ中のタスク情報を渡す
  const chart = document.getElementById('gantt-chart-instance') as GanttChartElement
  if (chart) {
    chart.externalDraggingTask = task
  }
}

const handleTaskDragEnd = () => {
  const chart = document.getElementById('gantt-chart-instance') as GanttChartElement
  if (chart) {
    chart.externalDraggingTask = null
  }
  const dragImage = document.getElementById('custom-drag-image')
  if (dragImage) {
    dragImage.remove()
  }
}

const handleTaskDrop = (e: CustomEvent<TaskDropEventDetail>) => {
  const { task, dropDate, targetRowId } = e.detail
  try {
    const newStart = new Date(dropDate)
    const duration = new Date(task.end).getTime() - new Date(task.start).getTime()

    // スナップ処理（簡易）
    if (viewMode === 'day' || viewMode === 'week' || viewMode === 'month') {
      newStart.setHours(0, 0, 0, 0)
    } else {
      const minutes = newStart.getMinutes()
      const snappedMinutes = Math.round(minutes / snapDuration) * snapDuration
      newStart.setMinutes(snappedMinutes, 0, 0)
    }

    const newEnd = isMilestoneTask(task) ? new Date(newStart) : new Date(newStart.getTime() + duration)
    const deadlineOffset = task.deadline
      ? new Date(task.deadline).getTime() - new Date(task.start).getTime()
      : null
    const newDeadline = deadlineOffset !== null ? new Date(newStart.getTime() + deadlineOffset) : undefined

    const newTask: GanttTask = {
      ...task,
      id: `${task.id}-${Date.now()}`,
      start: newStart,
      end: newEnd,
      deadline: newDeadline,
      style: `${task.style || ''}; transform-origin: center; animation: pop-in 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;`,
    }

    rows = rows.map((row) => {
      if (row.id === targetRowId) {
        return { ...row, tasks: [...row.tasks, newTask] }
      }
      return row
    })
    renderApp()

    // アニメーション終了後にスタイルをクリーンアップ
    setTimeout(() => {
      rows = rows.map((row) => {
        if (row.id === targetRowId) {
          return {
            ...row,
            tasks: row.tasks.map((t) => {
              if (t.id === newTask.id) {
                const newStyle = t.style?.replace(/animation:[^;]+;?/g, '') || ''
                return { ...t, style: newStyle }
              }
              return t
            }),
          }
        }
        return row
      })
      renderApp()
    }, 500)
  } catch (err) {
    console.error('Failed to drop task:', err)
  }
}

const handleTaskUpdate = (e: CustomEvent<TaskUpdateEventDetail>) => {
  if (e.detail.isDragging) {
    return
  }
  console.log('Task Update:', e.detail)
}

const handleRowHeaderResize = (e: CustomEvent<RowHeaderResizeEventDetail>) => {
  rowHeaderWidth = e.detail.width
  console.log('Row Header Resized:', e.detail)
}

const handleTaskDblClick = (e: CustomEvent<TaskClickEventDetail>) => {
  const { task } = e.detail
  alert(t.editDetail(task.name || '', task.id))
}

const handleTaskDelete = (e: CustomEvent<TaskDeleteEventDetail>) => {
  const { taskIds } = e.detail
  if (taskIds.length === 0) return

  // フェードアウトアニメーション付き削除（コンテキストメニューの削除と同じロジック）
  rows = rows.map((row) => ({
    ...row,
    tasks: row.tasks.map((taskItem) => {
      if (taskIds.includes(taskItem.id)) {
        return {
          ...taskItem,
          style: `${taskItem.style || ''}; animation: fade-out 0.3s ease-out forwards; pointer-events: none;`,
        }
      }
      return taskItem
    }),
  }))
  renderApp()

  setTimeout(() => {
    rows = rows.map((row) => ({
      ...row,
      tasks: row.tasks.filter((taskItem) => !taskIds.includes(taskItem.id)),
    }))
    selectedTaskIds = selectedTaskIds.filter((id) => !taskIds.includes(id))
    renderApp()
  }, 300)
}

const handleTaskContextMenu = (e: CustomEvent<TaskContextMenuEventDetail>) => {
  const { task, event } = e.detail

  const oldMenu = document.getElementById('custom-context-menu')
  if (oldMenu) {
    oldMenu.remove()
  }

  const menu = document.createElement('div')
  menu.id = 'custom-context-menu'
  menu.style.cssText = `
    position: fixed;
    top: ${event.clientY}px;
    left: ${event.clientX}px;
    background: white;
    border: 1px solid #ccc;
    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    z-index: 9999;
    border-radius: 4px;
    padding: 4px 0;
    min-width: 150px;
  `

  const items = [
    { label: t.edit, action: () => alert(t.editAction(task.name || '')) },
    { label: t.duplicate, action: () => alert(t.duplicateAction(task.name || '')) },
    {
      label: t.delete_,
      action: () => {
        const currentSelectedIds = selectedTaskIds
        const isMultiDelete = currentSelectedIds.includes(task.id)
        const targetIds = isMultiDelete ? currentSelectedIds : [task.id]

        rows = rows.map((row) => ({
          ...row,
          tasks: row.tasks.map((taskItem) => {
            if (targetIds.includes(taskItem.id)) {
              return {
                ...taskItem,
                style: `${taskItem.style || ''}; animation: fade-out 0.3s ease-out forwards; pointer-events: none;`,
              }
            }
            return taskItem
          }),
        }))
        renderApp()

        setTimeout(() => {
          rows = rows.map((row) => ({
            ...row,
            tasks: row.tasks.filter((taskItem) => !targetIds.includes(taskItem.id)),
          }))
          if (isMultiDelete) {
            selectedTaskIds = []
          }
          renderApp()
        }, 300)
      },
      color: 'red',
    },
  ]

  items.forEach((item) => {
    const el = document.createElement('div')
    el.textContent = item.label
    el.style.cssText = `
      padding: 8px 12px;
      cursor: pointer;
      font-size: 13px;
      color: ${item.color || '#333'};
    `
    el.onmouseenter = () => (el.style.background = '#f5f5f5')
    el.onmouseleave = () => (el.style.background = 'transparent')
    el.onclick = () => {
      item.action()
      menu.remove()
    }
    menu.appendChild(el)
  })

  document.body.appendChild(menu)

  const closeMenu = () => {
    menu.remove()
    document.removeEventListener('click', closeMenu)
  }

  requestAnimationFrame(() => {
    document.addEventListener('click', closeMenu)
  })
}

setViewMode('day')
