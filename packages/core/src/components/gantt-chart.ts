import {
  DEFAULT_BAR_MARGIN,
  DEFAULT_ROW_HEADER_WIDTH,
} from '../core/constants.js'
import type {
  BarHoverEventDetail,
  BarSelectionChangeEventDetail,
  GanttChartOption,
  GanttChartOptionZoom,
  GanttRow,
  GanttTask,
  GanttTaskMoveMode,
  RowSelectionChangeEventDetail,
  RowToggleCollapseEventDetail,
  TaskUpdateEventDetail,
  TaskProgressChangeEventDetail,
  TaskDeadlineChangeEventDetail,
  CommandEventDetail,
  HistoryChangeEventDetail,
  GanttColumn,
  ColumnResizeEventDetail,
  ColumnReorderEventDetail,
  ColumnSortEventDetail,
  GridSortDirection,
  GridSortState,
  GridCellRange,
  CalendarRangeChangeEventDetail,
  GanttOverlayRenderContext,
  GanttViewportState,
  GanttDependency,
  GridCellNavigationDirection,
  DependencyType,
  DependencyUpdateInput,
  GanttSemanticZoomScale,
  TimeRangeClickEventDetail,
  ScheduleFloatResult,
  TaskFloatInfo,
  GanttChartOptionFloat,
  GanttChartOptionProgressLine,
  ProgressLineReport,
  ProgressLinePointClickEventDetail,
  GanttChartEventMap,
  ScrollToDateOptions,
  ScrollToRowOptions,
  ExpandToRowOptions,
} from '../core/types.js'
import { getHistoryLocale, jaLocale } from '../core/i18n.js'
import type { GanttFilterConfig, GanttFilterResult } from '../core/filter.js'
import { HistoryManager, type GanttCommand, type GanttCommandType } from '../core/history.js'
import {
  calculateGridFooterSummary,
  getGridFooterCellValue,
  formatGridFooterCellValue,
  isGridColumnPinned,
  partitionGridColumns,
  resolveGridCellRange,
  type GridFooterSummary,
  type ResolvedGridCellRange,
} from '../core/grid.js'
import {
  calculateTaskLanes,
  getThemeColors,
  dateToX,
  xToDate,
  sanitizeCssValue,
  sanitizeInlineStyle,
  throttle,
} from '../core/utils.js'
import { computeCriticalPath } from '../core/critical-path.js'
import { computeScheduleFloats } from '../core/float.js'
import {
  computeAllProgressLines,
  type ResolvedProgressLineSeries,
} from '../core/progress-line.js'
import { resolveVisibleTimeRanges, getTimeRangePatternCss } from '../core/time-ranges.js'
import { renderProgressLineSvg } from './gantt-chart-progress-line-svg.js'
import { propagateAutoSchedule, type AutoScheduleOptions } from '../core/auto-schedule.js'
import { LitElement, html, type PropertyValues } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'
import { repeat } from 'lit/directives/repeat.js'

import './gantt-calendar.js'
import './gantt-row.js'
import type { PrecomputedRowLanes } from './gantt-row.js'
import './gantt-minimap.js'
import type { GanttMinimapElement, MinimapScrollEventDetail } from './gantt-minimap.js'
import { ganttChartStyles, buildThemeVariableStyle } from './gantt-chart-styles.js'
import { PluginManager, type GanttPlugin } from '../core/plugin.js'
import {
  ZoomController,
  TouchController,
  MarqueeController,
  TooltipController,
  type TooltipState,
  KeyboardController,
  DependencyController,
  type ConnectorDragState,
  DragDropController,
  TaskDragController,
  TaskCreateController,
  RowReorderController,
  TreeController,
  GridController,
  ViewportController,
  type DraggingTaskState,
  type DragOverlayInfo,
  type DragPreviewState,
} from './controllers/index.js'
import { renderDependencySvg } from './gantt-chart-dependency-svg.js'
import type { ExportImageOptions } from '../core/types.js'
import {
  computeRowLevels,
  computeRowWbsCodes,
} from '../core/wbs.js'


@customElement('gantt-chart')
export class GanttChartElement extends LitElement {
  /** 型安全なカスタムイベント購読オーバーロード */
  public override addEventListener<K extends keyof GanttChartEventMap>(
    type: K,
    listener: (this: GanttChartElement, ev: GanttChartEventMap[K]) => any,
    options?: boolean | AddEventListenerOptions,
  ): void
  public override addEventListener<K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (this: GanttChartElement, ev: HTMLElementEventMap[K]) => any,
    options?: boolean | AddEventListenerOptions,
  ): void
  public override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void
  public override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void {
    super.addEventListener(type, listener, options)
  }

  /** 型安全なカスタムイベント解除オーバーロード */
  public override removeEventListener<K extends keyof GanttChartEventMap>(
    type: K,
    listener: (this: GanttChartElement, ev: GanttChartEventMap[K]) => any,
    options?: boolean | EventListenerOptions,
  ): void
  public override removeEventListener<K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (this: GanttChartElement, ev: HTMLElementEventMap[K]) => any,
    options?: boolean | EventListenerOptions,
  ): void
  public override removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void
  public override removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void {
    super.removeEventListener(type, listener, options)
  }

  @property({ type: Array }) rows: GanttRow[] = []
  @property({ type: Object }) option!: GanttChartOption
  @property({ type: String, reflect: true })
  theme: 'light' | 'dark' = 'light'

  @property({ type: Array })
  selectedRowIds: string[] = []
  @property({ type: Array })
  selectedTaskIds: string[] = []
  @property({ attribute: false })
  public get selectedDependency(): { sourceTaskId: string; targetTaskId: string } | null {
    return this._dependencyController?.selectedDependency ?? null
  }
  public set selectedDependency(val: { sourceTaskId: string; targetTaskId: string } | null) {
    if (this._dependencyController) {
      this._dependencyController.selectedDependency = val
      this.requestUpdate()
    }
  }
  @property({ attribute: false })
  externalDraggingTask: GanttTask | null = null

  private static readonly EMPTY_STRING_ARRAY: string[] = []
  private static readonly EMPTY_STRING_SET: ReadonlySet<string> = new Set()
  private static readonly VIRTUAL_X_CHUNK_PX = 250

  @state() public selectedRows = new Set<string>()
  @state() public selectedTasks = new Set<string>()
  @state() private lastClickedRowId: string | null = null
  @state() public virtualScrollTop = 0
  @state() private virtualRangeStartX = 0
  @state() private virtualRangeEndX = 2000
  public currentScrollLeft = 0
  public currentScrollTop = 0
  @state() public viewportWidth = 800
  @state() public viewportHeight = 400
  @state() public calendarHeight = 0
  public get tooltip(): TooltipState | null {
    return this._tooltipController?.tooltip ?? null
  }
  public set tooltip(val: TooltipState | null) {
    if (this._tooltipController) {
      this._tooltipController.tooltip = val
    }
  }
  @state() public currentTime = new Date()
  @state() public currentRowHeaderWidth = DEFAULT_ROW_HEADER_WIDTH
  public get isResizingHeader(): boolean {
    return this._gridController?.isResizingHeader ?? false
  }
  public set isResizingHeader(val: boolean) {
    if (this._gridController) {
      this._gridController.isResizingHeader = val
      this.requestUpdate()
    }
  }
  @state() private hoveredMilestoneId: string | null = null
  @state() private hoveredTimeRangeId: string | null = null
  private cursorLineX: number | null = null
  private _cursorLineEl: HTMLElement | null = null
  public get connectorDrag(): ConnectorDragState | null {
    return this._dependencyController?.connectorDrag ?? null
  }
  public set connectorDrag(val: ConnectorDragState | null) {
    if (this._dependencyController) {
      this._dependencyController.connectorDrag = val
    }
  }

  // --- Drag & Drop Controller Delegation Properties ---
  public get draggingTask(): DraggingTaskState | null {
    return this._taskDragController?.draggingTask ?? null
  }
  public set draggingTask(val: DraggingTaskState | null) {
    if (this._taskDragController) {
      this._taskDragController.draggingTask = val
    }
  }

  public get draggingTaskIds(): string[] {
    return this._taskDragController?.draggingTaskIds ?? []
  }
  public set draggingTaskIds(val: string[]) {
    if (this._taskDragController) {
      this._taskDragController.draggingTaskIds = val
    }
  }

  public get multiDragDx(): number {
    return this._taskDragController?.multiDragDx ?? 0
  }
  public set multiDragDx(val: number) {
    if (this._taskDragController) {
      this._taskDragController.multiDragDx = val
    }
  }

  public get multiDragDy(): number {
    return this._taskDragController?.multiDragDy ?? 0
  }
  public set multiDragDy(val: number) {
    if (this._taskDragController) {
      this._taskDragController.multiDragDy = val
    }
  }

  public get multiDragSameRow(): boolean {
    return this._taskDragController?.multiDragSameRow ?? false
  }
  public set multiDragSameRow(val: boolean) {
    if (this._taskDragController) {
      this._taskDragController.multiDragSameRow = val
    }
  }

  public get dragTargetRowIndex(): number | null {
    return this._taskDragController?.dragTargetRowIndex ?? null
  }
  public set dragTargetRowIndex(val: number | null) {
    if (this._taskDragController) {
      this._taskDragController.dragTargetRowIndex = val
    }
  }

  public get dragOverlayInfo(): DragOverlayInfo | null {
    return this._taskDragController?.dragOverlayInfo ?? null
  }
  public set dragOverlayInfo(val: DragOverlayInfo | null) {
    if (this._taskDragController) {
      this._taskDragController.dragOverlayInfo = val
    }
  }

  public get dragOverRowId(): string | null {
    return this._rowReorderController?.dragOverRowId ?? null
  }
  public set dragOverRowId(val: string | null) {
    if (this._rowReorderController) {
      this._rowReorderController.dragOverRowId = val
    }
  }

  public get dragOverPosition(): 'top' | 'bottom' | null {
    return this._rowReorderController?.dragOverPosition ?? null
  }
  public set dragOverPosition(val: 'top' | 'bottom' | null) {
    if (this._rowReorderController) {
      this._rowReorderController.dragOverPosition = val
    }
  }

  public get dragPreview(): DragPreviewState | null {
    return this._taskDragController?.dragPreview ?? null
  }
  public set dragPreview(val: DragPreviewState | null) {
    if (this._taskDragController) {
      this._taskDragController.dragPreview = val
    }
  }

  public get _draggingRowId(): string | null {
    return this._rowReorderController?._draggingRowId ?? null
  }
  public set _draggingRowId(val: string | null) {
    if (this._rowReorderController) {
      this._rowReorderController._draggingRowId = val
    }
  }

  // --- Keyboard Controller Delegation Properties ---
  public get focusedTaskId(): string | null {
    return this._keyboardController?.focusedTaskId ?? null
  }
  public set focusedTaskId(val: string | null) {
    if (this._keyboardController) {
      this._keyboardController.focusedTaskId = val
    }
  }

  public get focusedRowId(): string | null {
    return this._keyboardController?.focusedRowId ?? null
  }
  public set focusedRowId(val: string | null) {
    if (this._keyboardController) {
      this._keyboardController.focusedRowId = val
    }
  }

  // --- Zoom Controller Delegation Properties ---
  public get zoomPercent(): number {
    return this._zoomController?.zoomPercent ?? 100
  }
  public set zoomPercent(val: number) {
    if (this._zoomController) {
      this._zoomController.zoomPercent = val
    }
  }

  @state() public baseRowHeaderWidth: number = DEFAULT_ROW_HEADER_WIDTH

  public get zoomPxPerDay(): number | null {
    return this._zoomController?.zoomPxPerDay ?? null
  }
  public set zoomPxPerDay(val: number | null) {
    if (this._zoomController) {
      this._zoomController.zoomPxPerDay = val
    }
  }

  public get zoomPxPerMonth(): number | null {
    return this._zoomController?.zoomPxPerMonth ?? null
  }
  public set zoomPxPerMonth(val: number | null) {
    if (this._zoomController) {
      this._zoomController.zoomPxPerMonth = val
    }
  }

  // --- Marquee Controller Delegation Properties ---
  public get marqueeSelection() {
    return this._marqueeController?.marqueeSelection ?? null
  }
  public set marqueeSelection(val: any) {
    if (this._marqueeController) {
      this._marqueeController.marqueeSelection = val
    }
  }

  private _systemThemeMediaQuery: MediaQueryList | null = null
  private _pluginManager = new PluginManager(this)
  private _zoomController = new ZoomController(this)
  private _touchController = new TouchController(this, this._zoomController)
  private _marqueeController = new MarqueeController(this)
  private _tooltipController = new TooltipController(this)
  private _keyboardController = new KeyboardController(this)
  private _dependencyController = new DependencyController(this)
  private _taskDragController = new TaskDragController(this)
  private _taskCreateController = new TaskCreateController(this)
  private _rowReorderController = new RowReorderController(this)
  private _treeController = new TreeController(this)
  private _gridController = new GridController(this)
  private _viewportController = new ViewportController(this)
  private _dragDropControllerInstance: DragDropController | null = null
  public get _dragDropController(): DragDropController {
    if (!this._dragDropControllerInstance) {
      this._dragDropControllerInstance = new DragDropController(
        this,
        this._taskDragController,
        this._rowReorderController,
      )
    }
    return this._dragDropControllerInstance
  }
  private _historyManager = new HistoryManager({
    onChange: (state) => {
      this.dispatchEvent(
        new CustomEvent<HistoryChangeEventDetail>('history-change', {
          detail: state,
          bubbles: true,
          composed: true,
        }),
      )
    },
  })
  @state() public isExporting = false

  // --- GridController Delegation Properties ---
  public get currentGridColumns(): GanttColumn[] | null {
    return this._gridController?.currentGridColumns ?? null
  }
  public set currentGridColumns(val: GanttColumn[] | null) {
    if (this._gridController) {
      this._gridController.currentGridColumns = val
      this._gridController.invalidateColumnsCache()
      this.requestUpdate()
    }
  }

  public get currentGridScrollLeft(): number {
    return this._gridController?.currentGridScrollLeft ?? 0
  }
  public set currentGridScrollLeft(val: number) {
    if (this._gridController) {
      this._gridController.currentGridScrollLeft = val
      this.requestUpdate()
    }
  }

  public get columnDropTarget(): { columnId: string; position: 'left' | 'right' } | null {
    return this._gridController?.columnDropTarget ?? null
  }
  public set columnDropTarget(val: { columnId: string; position: 'left' | 'right' } | null) {
    if (this._gridController) {
      this._gridController.columnDropTarget = val
      this.requestUpdate()
    }
  }

  public get currentSortState(): GridSortState | null {
    return this._gridController?.currentSortState ?? null
  }
  public set currentSortState(val: GridSortState | null) {
    if (this._gridController) {
      this._gridController.currentSortState = val
      this._treeController.invalidateCache()
      this._layoutCache = null
      this.requestUpdate()
    }
  }

  public get selectedCellRange(): GridCellRange | null {
    return this._gridController?.selectedCellRange ?? null
  }
  public set selectedCellRange(val: GridCellRange | null) {
    if (this._gridController) {
      this._gridController.selectedCellRange = val
      this.requestUpdate()
    }
  }

  public get _userResizedHeaderWidth(): number | null {
    return this._gridController?._userResizedHeaderWidth ?? null
  }
  public set _userResizedHeaderWidth(val: number | null) {
    if (this._gridController) {
      this._gridController._userResizedHeaderWidth = val
    }
  }

  public get _userColumnWidths(): Map<string, number> {
    return this._gridController._userColumnWidths
  }

  public get _userColumnOrder(): string[] | null {
    return this._gridController?._userColumnOrder ?? null
  }
  public set _userColumnOrder(val: string[] | null) {
    if (this._gridController) {
      this._gridController._userColumnOrder = val
      this._gridController.invalidateColumnsCache()
    }
  }

  public get effectiveGridColumns(): GanttColumn[] | undefined {
    return this._gridController.effectiveGridColumns
  }

  public getEffectiveSortState(): GridSortState | null {
    return this._gridController.currentSortState
  }

  public getGridColumnById(columnId: string): GanttColumn | undefined {
    return this._gridController.getGridColumnById(columnId)
  }

  public getScrollContainer(): HTMLElement | null {
    return this._scrollContainer
  }

  public getAutoScheduleOptions(): AutoScheduleOptions {
    return {
      mode: this.option?.dependency?.scheduleMode,
      respectMovable: this.option?.dependency?.respectMovable,
      calendarMode: this.option?.calendar?.calendarMode,
      isHoliday: this.option?.calendar?.isHoliday,
      nonWorkingDays: this.option?.calendar?.nonWorkingDays,
    }
  }

  private _layoutCache: {
    displayRowsRef: GanttRow[]
    labelWidth: number
    barHeight: number
    barMargin: number
    pxPerDay: number
    pxPerMonth: number | undefined
    startTime: number
    layouts: Array<{ top: number; height: number; laneResult: PrecomputedRowLanes }>
    taskCoords: Map<
      string,
      {
        x: number
        y: number
        width: number
        height: number
        dependencies?: GanttDependency[]
        isSummary?: boolean
        isMilestone?: boolean
      }
    >
    taskToRowId: Map<string, string>
    totalHeight: number
  } | null = null
  private _wbsMetaCache: {
    rowsRef: GanttRow[]
    rowsLen: number
    rowLevels: Map<string, number>
    rowWbsCodes: Map<string, string>
    rowsWithChildren: Set<string>
  } | null = null
  private _footerSummaryCache: {
    rowsRef: GanttRow[]
    rowsLen: number
    calendarMode: any
    isHoliday: any
    nonWorkingDays: any
    floatMapRef: ReadonlyMap<string, TaskFloatInfo> | null
    summary: GridFooterSummary
  } | null = null
  private _resolvedCellRangeCache: {
    displayRowsRef: GanttRow[]
    visibleColsRef: GanttColumn[]
    selectedRangeRef: GridCellRange | null
    result: ResolvedGridCellRange | null
  } | null = null
  private _criticalPathCache: {
    enabled: boolean
    displayRowsRef: GanttRow[]
    taskIdSet: ReadonlySet<string>
    taskIdArray: string[]
  } = {
    enabled: false,
    displayRowsRef: [],
    taskIdSet: GanttChartElement.EMPTY_STRING_SET,
    taskIdArray: GanttChartElement.EMPTY_STRING_ARRAY,
  }
  private _floatCache: {
    rowsRef: GanttRow[]
    rowsLen: number
    calendarMode: string | undefined
    isHoliday: any
    nonWorkingDays: number[] | undefined
    floatOption: GanttChartOptionFloat | undefined
    result: ScheduleFloatResult
  } | null = null
  private _progressLineCache: {
    displayRowsRef: GanttRow[]
    rowLayoutsRef: any
    optionRef: GanttChartOptionProgressLine | undefined
    calStartMs: number
    pxPerDay: number
    pxPerMonth: number | undefined
    barHeight: number
    barMargin: number
    calendarMode: string | undefined
    isHoliday: any
    nonWorkingDays: number[] | undefined
    currentTimeKey: number
    collapsedSize: number
    items: Array<{ series: ResolvedProgressLineSeries; report: ProgressLineReport }>
  } | null = null
  private _cachedDraggingTaskIdsRef: string[] = GanttChartElement.EMPTY_STRING_ARRAY
  private _cachedDraggingTaskIdSet: ReadonlySet<string> = GanttChartElement.EMPTY_STRING_SET
  private resizeObserver: ResizeObserver | null = null
  private _cachedSelectedTaskIds: string[] = GanttChartElement.EMPTY_STRING_ARRAY
  private _cachedSelectedTasksSize = -1
  private _cachedCurrentOption: GanttChartOption | null = null
  private _lastOptionRef: GanttChartOption | null = null
  private _lastLabelWidth: number = -1
  private _lastZoomPercent: number | null = null
  private _lastZoomPxPerDay: number | null = null
  private _lastZoomPxPerMonth: number | null = null
  private _lastSemanticScale: GanttSemanticZoomScale | undefined = undefined
  private _lastSemanticEqPxPerDay: number | null = null
  private _managedAriaLabel = false
  private _lastAutoExtendTime = 0
  private _scrollContainer: HTMLElement | null = null
  private _minimapEl: GanttMinimapElement | null = null
  public get _collapsedRowIds(): Set<string> {
    return this._treeController.collapsedRowIds
  }
  public set _collapsedRowIds(val: Set<string>) {
    this._treeController.collapsedRowIds = val
    this._treeController.invalidateCache()
  }

  private getWbsMetadata() {
    const rows = this.rows
    const cached = this._wbsMetaCache
    if (cached && cached.rowsRef === rows && cached.rowsLen === rows.length) {
      return cached
    }
    const rowLevels = computeRowLevels(rows)
    const rowWbsCodes = computeRowWbsCodes(rows)
    const rowsWithChildren = new Set<string>()
    for (let i = 0; i < rows.length; i++) {
      const pid = rows[i].parentId
      if (pid) rowsWithChildren.add(pid)
    }
    const entry = {
      rowsRef: rows,
      rowsLen: rows.length,
      rowLevels,
      rowWbsCodes,
      rowsWithChildren,
    }
    this._wbsMetaCache = entry
    return entry
  }

  private getFooterSummary(): GridFooterSummary {
    const rows = this.rows
    const cal = this.option?.calendar
    const floatMap = this.getActiveTaskFloatMap()
    const cached = this._footerSummaryCache
    if (
      cached &&
      cached.rowsRef === rows &&
      cached.rowsLen === rows.length &&
      cached.calendarMode === cal?.calendarMode &&
      cached.isHoliday === cal?.isHoliday &&
      cached.nonWorkingDays === cal?.nonWorkingDays &&
      cached.floatMapRef === floatMap
    ) {
      return cached.summary
    }
    const summary = calculateGridFooterSummary(rows, this.getAutoScheduleOptions(), floatMap)
    this._footerSummaryCache = {
      rowsRef: rows,
      rowsLen: rows.length,
      calendarMode: cal?.calendarMode,
      isHoliday: cal?.isHoliday,
      nonWorkingDays: cal?.nonWorkingDays,
      floatMapRef: floatMap,
      summary,
    }
    return summary
  }

  private getResolvedCellRange(
    displayRows: GanttRow[],
    visibleGridCols: GanttColumn[],
  ): ResolvedGridCellRange | null {
    const range = this.selectedCellRange
    if (!range) return null
    const cached = this._resolvedCellRangeCache
    if (
      cached &&
      cached.displayRowsRef === displayRows &&
      cached.visibleColsRef === visibleGridCols &&
      cached.selectedRangeRef === range
    ) {
      return cached.result
    }
    const result = resolveGridCellRange(displayRows, visibleGridCols, range)
    this._resolvedCellRangeCache = {
      displayRowsRef: displayRows,
      visibleColsRef: visibleGridCols,
      selectedRangeRef: range,
      result,
    }
    return result
  }

  private getCriticalPathState(displayRows: GanttRow[]) {
    const enabled = this.option?.dependency?.showCriticalPath === true
    const cached = this._criticalPathCache
    if (cached.enabled === enabled && (!enabled || cached.displayRowsRef === displayRows)) {
      return cached
    }
    if (!enabled) {
      this._criticalPathCache = {
        enabled: false,
        displayRowsRef: displayRows,
        taskIdSet: GanttChartElement.EMPTY_STRING_SET,
        taskIdArray: GanttChartElement.EMPTY_STRING_ARRAY,
      }
      return this._criticalPathCache
    }
    const taskIdSet = computeCriticalPath(displayRows)
    const taskIdArray = taskIdSet.size > 0 ? [...taskIdSet] : GanttChartElement.EMPTY_STRING_ARRAY
    this._criticalPathCache = {
      enabled: true,
      displayRowsRef: displayRows,
      taskIdSet,
      taskIdArray,
    }
    return this._criticalPathCache
  }

  /**
   * 現在のチャートデータ・設定に対する CPM フロート（Total Float / Free Float）を計算・キャッシュして返す
   */
  public getTaskFloats(): ScheduleFloatResult {
    const rows = this.rows
    const cal = this.option?.calendar
    const floatOpt = this.option?.float
    const cached = this._floatCache
    if (
      cached &&
      cached.rowsRef === rows &&
      cached.rowsLen === rows.length &&
      cached.calendarMode === cal?.calendarMode &&
      cached.isHoliday === cal?.isHoliday &&
      cached.nonWorkingDays === cal?.nonWorkingDays &&
      cached.floatOption === floatOpt
    ) {
      return cached.result
    }
    const result = computeScheduleFloats(rows, {
      calendarMode: cal?.calendarMode,
      isHoliday: cal?.isHoliday,
      nonWorkingDays: cal?.nonWorkingDays,
      includeIndependentTasks: floatOpt?.includeIndependentTasks,
      respectConstraints: floatOpt?.respectConstraints,
      respectDeadlines: floatOpt?.respectDeadlines,
      projectEndDate: floatOpt?.projectEndDate,
    })
    this._floatCache = {
      rowsRef: rows,
      rowsLen: rows.length,
      calendarMode: cal?.calendarMode,
      isHoliday: cal?.isHoliday,
      nonWorkingDays: cal?.nonWorkingDays,
      floatOption: floatOpt,
      result,
    }
    return result
  }

  /**
   * 指定タスクIDのフロート情報（Total Float / Free Float 等）を取得する
   */
  public getTaskFloat(taskId: string): TaskFloatInfo | null {
    return this.getTaskFloats().floats.get(taskId) ?? null
  }

  /**
   * フロート可視化またはグリッドのフロート列が有効な場合のみ計算済みマップを返す（未使用時はゼロコスト）
   */
  public getTaskFloatMap(): ReadonlyMap<string, TaskFloatInfo> | null {
    return this.getActiveTaskFloatMap()
  }

  private getActiveTaskFloatMap(): ReadonlyMap<string, TaskFloatInfo> | null {
    const floatEnabled = this.option?.float?.enabled === true
    const hasFloatColumn = Boolean(
      this.option?.grid?.columns?.some(
        (c) => c.visible !== false && (c.id === 'totalFloat' || c.id === 'freeFloat'),
      ),
    )
    if (!floatEnabled && !hasFloatColumn) {
      return null
    }
    return this.getTaskFloats().floats
  }

  private getProgressLineItems(
    displayRows: GanttRow[],
    rowLayouts: any[],
    rowsWithChildren: ReadonlySet<string>,
  ): Array<{ series: ResolvedProgressLineSeries; report: ProgressLineReport }> {
    const plOpt = this.option?.progressLine
    if (!plOpt || plOpt.enabled !== true) {
      return []
    }
    const cal = this.option.calendar
    const calStartMs = cal.start instanceof Date ? cal.start.getTime() : new Date(cal.start).getTime()
    const pxPerDay = this.effectivePxPerDay
    const pxPerMonth = this.effectivePxPerMonth
    const barHeight = this.effectiveBarHeight
    const barMargin = this.option.bar?.margin ?? DEFAULT_BAR_MARGIN
    const currentTimeKey =
      plOpt.alignToDayStart !== false
        ? new Date(
            this.currentTime.getFullYear(),
            this.currentTime.getMonth(),
            this.currentTime.getDate(),
          ).getTime()
        : this.currentTime.getTime()
    const collapsedSize = this._treeController.collapsedRowIds.size

    const cached = this._progressLineCache
    if (
      cached &&
      cached.displayRowsRef === displayRows &&
      cached.rowLayoutsRef === rowLayouts &&
      cached.optionRef === plOpt &&
      cached.calStartMs === calStartMs &&
      cached.pxPerDay === pxPerDay &&
      cached.pxPerMonth === pxPerMonth &&
      cached.barHeight === barHeight &&
      cached.barMargin === barMargin &&
      cached.calendarMode === cal.calendarMode &&
      cached.isHoliday === cal.isHoliday &&
      cached.nonWorkingDays === cal.nonWorkingDays &&
      cached.currentTimeKey === currentTimeKey &&
      cached.collapsedSize === collapsedSize
    ) {
      return cached.items
    }

    const items = computeAllProgressLines(displayRows, rowLayouts, plOpt, {
      calStart: cal.start,
      pxPerDay,
      pxPerMonth,
      barHeight,
      barMargin,
      calendarMode: cal.calendarMode,
      isHoliday: cal.isHoliday,
      nonWorkingDays: cal.nonWorkingDays,
      currentTime: this.currentTime,
      collapsedRowIds: this._treeController.collapsedRowIds,
      rowsWithChildren,
    })

    this._progressLineCache = {
      displayRowsRef: displayRows,
      rowLayoutsRef: rowLayouts,
      optionRef: plOpt,
      calStartMs,
      pxPerDay,
      pxPerMonth,
      barHeight,
      barMargin,
      calendarMode: cal.calendarMode,
      isHoliday: cal.isHoliday,
      nonWorkingDays: cal.nonWorkingDays,
      currentTimeKey,
      collapsedSize,
      items,
    }
    return items
  }

  /**
   * 現在のイナズマ線（進捗線）の全系列レポートを取得する
   */
  public getProgressLineReports(): ProgressLineReport[] {
    if (!this.option?.progressLine?.enabled) return []
    const displayRows = this.displayRows
    const { layouts } = this.calculateLayout()
    const { rowsWithChildren } = this.getWbsMetadata()
    return this.getProgressLineItems(displayRows, layouts, rowsWithChildren).map((item) => item.report)
  }

  /**
   * 指定した系列ID（省略時は先頭系列）のイナズマ線レポートを取得する
   */
  public getProgressLineReport(lineId?: string): ProgressLineReport | null {
    const reports = this.getProgressLineReports()
    if (reports.length === 0) return null
    if (!lineId) return reports[0]
    return reports.find((r) => r.id === lineId) ?? null
  }

  private getDraggingTaskIdSet(draggingTaskIds: string[]): ReadonlySet<string> {
    if (draggingTaskIds.length === 0) {
      return GanttChartElement.EMPTY_STRING_SET
    }
    if (this._cachedDraggingTaskIdsRef === draggingTaskIds) {
      return this._cachedDraggingTaskIdSet
    }
    this._cachedDraggingTaskIdsRef = draggingTaskIds
    this._cachedDraggingTaskIdSet = new Set(draggingTaskIds)
    return this._cachedDraggingTaskIdSet
  }

  public invalidateLayoutCache(): void {
    this._layoutCache = null
  }

  public clearTooltip(): void {
    this._tooltipController.clearTooltip()
  }

  /**
   * 表示中または遅延待機中のツールチップを即時非表示にします。
   */
  public hideTooltip(): void {
    this._tooltipController.hideTooltip()
  }

  public get displayRows(): GanttRow[] {
    return this._treeController.getDisplayRows()
  }

  /**
   * ズームオプションのヘルパー
   */
  public get zoomOption(): GanttChartOptionZoom | undefined {
    return this._zoomController.zoomOption
  }

  public get effectiveZoomScale(): number {
    return this._zoomController.effectiveZoomScale
  }

  public get isScaleCalendarEnabled(): boolean {
    return this._zoomController.isScaleCalendarEnabled
  }

  public get isScaleRowHeaderEnabled(): boolean {
    return this._zoomController.isScaleRowHeaderEnabled
  }

  public get isScaleBarHeightEnabled(): boolean {
    return this._zoomController.isScaleBarHeightEnabled
  }

  public get isScaleFontEnabled(): boolean {
    return this._zoomController.isScaleFontEnabled
  }

  public get effectivePxPerDay(): number {
    return this._zoomController.effectivePxPerDay
  }

  public get effectivePxPerMonth(): number | undefined {
    return this._zoomController.effectivePxPerMonth
  }

  public get effectiveRowHeaderWidth(): number {
    return this._zoomController.effectiveRowHeaderWidth
  }

  public get effectiveBarHeight(): number {
    return this._zoomController.effectiveBarHeight
  }

  public get effectiveFontScale(): number {
    return this._zoomController.effectiveFontScale
  }

  public get activeSemanticScale(): GanttSemanticZoomScale | undefined {
    return this._zoomController.activeSemanticScale
  }

  public get effectiveSnapDuration(): number {
    const semOverrides = this._zoomController.getSemanticCalendarOverrides()
    if (semOverrides?.snapDuration !== undefined) {
      return semOverrides.snapDuration
    }
    return this.option?.snapDuration ?? 1440
  }

  static styles = ganttChartStyles

  protected firstUpdated() {
    this.setupCurrentTimeTimer()

    const calendar = this.shadowRoot?.getElementById('calendar')
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.target === this) {
            if (entry.contentRect.height > 0) this.viewportHeight = entry.contentRect.height
            if (entry.contentRect.width > 0) {
              this.viewportWidth = entry.contentRect.width
              this.syncHorizontalVirtualRange(this.currentScrollLeft)
            }
          } else if (entry.target === calendar) {
            this.calendarHeight = (entry.target as HTMLElement).offsetHeight
          }
        }
      })
      this.resizeObserver.observe(this)
      if (calendar) {
        this.resizeObserver.observe(calendar)
      }
    }

    // wheel イベントは scroll-container に直接登録する
    // ホスト要素に登録するとブラウザのネイティブスクロールが先に処理されてしまう
    this._scrollContainer = this.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null
    if (this._scrollContainer) {
      this.currentScrollLeft = this._scrollContainer.scrollLeft
      this.currentScrollTop = this._scrollContainer.scrollTop
      this.syncHorizontalVirtualRange(this.currentScrollLeft)
    }
    this._scrollContainer?.addEventListener('wheel', this.handleWheel, { passive: false })
    this._touchController.attach(this._scrollContainer)
  }

  connectedCallback(): void {
    super.connectedCallback()
    this._systemThemeMediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
    this._systemThemeMediaQuery?.addEventListener('change', this.handleSystemThemeChange)
    // キーボードフォーカスを受け取れるようにする
    if (!this.hasAttribute('tabindex')) {
      this.setAttribute('tabindex', '0')
    }
    this.syncHostAriaAttributes()
    this.addEventListener('keydown', this.handleKeyDown)
    this.addEventListener('copy', this.handleClipboardCopy as EventListener)
    this.addEventListener('paste', this.handleClipboardPaste as EventListener)
    this.addEventListener('pointerdown', this._handlePointerDownFocus, true)
    this.addEventListener('task-progress-change', this.handleTaskProgressChange as EventListener)
    this.addEventListener('task-deadline-change', this.handleTaskDeadlineChange as EventListener)
    this.addEventListener('zoom-change', this.handleInternalZoomChange as EventListener)
    this.addEventListener('wheel', this.handleWheel, { passive: false })
    // 初期テーマ設定
    if (this.option?.theme === 'system' || (this.option?.theme !== 'light' && this.option?.theme !== 'dark')) {
      this.theme = this._systemThemeMediaQuery?.matches ? 'dark' : 'light'
    } else {
      this.theme = this.option.theme
    }
    window.addEventListener('dragend', this._handleGlobalDragEnd)
    // オプションに定義されたプラグインの自動登録
    if (this.option?.plugins) {
      for (const plugin of this.option.plugins) {
        this.use(plugin)
      }
    }
    // オプションに定義された履歴設定の反映
    if (this.option?.history) {
      this._historyManager.updateOptions({
        enabled: this.option.history.enabled,
        maxDepth: this.option.history.maxDepth,
        onUndo: this.option.history.onUndo,
        onRedo: this.option.history.onRedo,
      })
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.updateScrollTop.cancel()
    this._pluginManager.destroy()
    this._touchController.detach()
    window.removeEventListener('dragend', this._handleGlobalDragEnd)
    this.resizeObserver?.disconnect()
    this.stopCurrentTimeTimer()
    this._systemThemeMediaQuery?.removeEventListener('change', this.handleSystemThemeChange)
    this.removeEventListener('keydown', this.handleKeyDown)
    this.removeEventListener('copy', this.handleClipboardCopy as EventListener)
    this.removeEventListener('paste', this.handleClipboardPaste as EventListener)
    this.removeEventListener('pointerdown', this._handlePointerDownFocus, true)
    this.removeEventListener('task-progress-change', this.handleTaskProgressChange as EventListener)
    this.removeEventListener('task-deadline-change', this.handleTaskDeadlineChange as EventListener)
    this.removeEventListener('zoom-change', this.handleInternalZoomChange as EventListener)
    this.removeEventListener('wheel', this.handleWheel)
    this._scrollContainer?.removeEventListener('wheel', this.handleWheel)
    this._scrollContainer = null
    this._minimapEl = null
    this._cursorLineEl = null
  }

  private _handlePointerDownFocus = (e: PointerEvent) => {
    const path = e.composedPath()
    const target = path[0] as HTMLElement
    if (target?.tagName && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)) return
    if (path.some((el) => (el as HTMLElement)?.classList?.contains?.('dependency-edit-popover'))) return
    if (document.activeElement !== this) {
      this.focus({ preventScroll: true })
    }
  }

  private _handleGlobalDragEnd = () => {
    this._rowReorderController.handleRowDragEnd()
    const container =
      this._scrollContainer ?? (this.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null)
    if (container) {
      container.classList.remove('drag-active-valid', 'drag-active-invalid')
    }
  }

  private handleSystemThemeChange = (e: MediaQueryListEvent) => {
    if (this.option?.theme === 'system' || (this.option?.theme !== 'light' && this.option?.theme !== 'dark')) {
      this.theme = e.matches ? 'dark' : 'light'
    }
  }

  protected willUpdate(changedProperties: PropertyValues): void {
    if (changedProperties.has('option')) {
      if (this.option?.theme === 'light' || this.option?.theme === 'dark') {
        this.theme = this.option.theme
      } else if (this._systemThemeMediaQuery) {
        // 'system' or undefined
        this.theme = this._systemThemeMediaQuery.matches ? 'dark' : 'light'
      }
    }
    if (changedProperties.has('option')) {
      const hadPreviousOption = Boolean(changedProperties.get('option'))
      this.setupCurrentTimeTimer()
      this._gridController.syncWithOption(hadPreviousOption)
      this._treeController.syncFilterWithOption(hadPreviousOption)
      this._zoomController.syncWithOption()
      if (this.option?.history) {
        this._historyManager.updateOptions({
          enabled: this.option.history.enabled,
          maxDepth: this.option.history.maxDepth,
          onUndo: this.option.history.onUndo,
          onRedo: this.option.history.onRedo,
        })
      }
    }
    if (
      changedProperties.has('rows') ||
      changedProperties.has('option') ||
      changedProperties.has('currentRowHeaderWidth') ||
      changedProperties.has('zoomPercent') ||
      changedProperties.has('zoomPxPerDay') ||
      changedProperties.has('zoomPxPerMonth')
    ) {
      this._layoutCache = null
    }

    if (changedProperties.has('rows')) {
      const { rows: updatedRows, hasChanges } = this._treeController.syncCollapsedWithRows(this.rows)
      if (hasChanges) {
        this.rows = updatedRows
      }
    }

    if (changedProperties.has('selectedRowIds')) {
      const newSelectedIds = new Set(this.selectedRowIds)
      if (
        newSelectedIds.size !== this.selectedRows.size ||
        ![...newSelectedIds].every((id) => this.selectedRows.has(id))
      ) {
        this.selectedRows = newSelectedIds
      }
    }

    if (changedProperties.has('selectedTaskIds')) {
      const newSelectedIds = new Set(this.selectedTaskIds)
      if (
        newSelectedIds.size !== this.selectedTasks.size ||
        ![...newSelectedIds].every((id) => this.selectedTasks.has(id))
      ) {
        this.selectedTasks = newSelectedIds
      }
    }

    // selectedTasksが変化した時だけ配列を再生成する（参照が毎回変わると全行が再レンダリングされるため）
    if (changedProperties.has('selectedTasks') || this._cachedSelectedTasksSize !== this.selectedTasks.size) {
      this._cachedSelectedTaskIds =
        this.selectedTasks.size > 0 ? [...this.selectedTasks] : GanttChartElement.EMPTY_STRING_ARRAY
      this._cachedSelectedTasksSize = this.selectedTasks.size
    }

    if (changedProperties.has('rows') || changedProperties.has('option')) {
      this.getCriticalPathState(this.displayRows)
    }
    this.syncHorizontalVirtualRange(this.currentScrollLeft)
    this.syncHostAriaAttributes()
  }

  private setAttributeIfChanged(name: string, value: string): void {
    if (this.getAttribute(name) !== value) {
      this.setAttribute(name, value)
    }
  }

  private syncHostAriaAttributes(): void {
    const isTreeEnabled = this.option?.tree?.enabled !== false
    this.setAttributeIfChanged('role', isTreeEnabled ? 'treegrid' : 'grid')
    this.setAttributeIfChanged('aria-multiselectable', 'true')

    const locale = this.option?.locale ?? jaLocale
    const defaultLabel = locale.aria?.chartLabel ?? 'Gantt Chart'
    if (!this.hasAttribute('aria-label') || this._managedAriaLabel) {
      this.setAttributeIfChanged('aria-label', defaultLabel)
      this._managedAriaLabel = true
    }

    const visibleGridColsCount = this._gridController.visibleGridColumns.length
    this.setAttributeIfChanged('aria-rowcount', String(this.displayRows.length + 1))
    this.setAttributeIfChanged('aria-colcount', String(Math.max(1, visibleGridColsCount) + 1))
  }

  protected updated(changedProperties: PropertyValues): void {
    super.updated(changedProperties)

    if (changedProperties.has('option') && this.option?.plugins) {
      for (const plugin of this.option.plugins) {
        this.use(plugin)
      }
    }

    this._tooltipController.updateTooltipDOM()
    this._taskDragController.syncConstraintGuideDOM()
    this._pluginManager.executeAfterRender()
  }

  public updateDragOverlay(): void {
    this._taskDragController.updateDragOverlay()
  }

  public hideDragOverlay(): void {
    this._taskDragController.hideDragOverlay()
  }

  private currentTimeTimer: number | undefined

  private setupCurrentTimeTimer() {
    this.stopCurrentTimeTimer()
    const interval = this.option?.calendar?.currentTimeUpdateInterval
    if (interval && interval > 0) {
      this.currentTimeTimer = window.setInterval(() => {
        this.currentTime = new Date()
      }, interval)
    }
  }

  private stopCurrentTimeTimer() {
    if (this.currentTimeTimer !== undefined) {
      window.clearInterval(this.currentTimeTimer)
      this.currentTimeTimer = undefined
    }
  }

  private handleHeaderResizeStart = (e: PointerEvent): void => {
    this._gridController.handleHeaderResizeStart(e)
  }

  private handleColumnResize = (e: CustomEvent<ColumnResizeEventDetail>): void => {
    this._gridController.handleColumnResize(e)
  }

  private handleColumnDragOver = (
    e: CustomEvent<{ columnId: string | null; position: 'left' | 'right' | null }>,
  ): void => {
    this._gridController.handleColumnDragOver(e)
  }

  private handleColumnReorder = (e: CustomEvent<ColumnReorderEventDetail>): void => {
    this._gridController.handleColumnReorder(e)
  }

  private handleColumnSort = (e: CustomEvent<ColumnSortEventDetail>): void => {
    this._gridController.handleColumnSort(e)
  }

  /**
   * プログラムから特定カラムのソート状態を設定・解除する
   */
  public sortByColumn(columnId: string | null, direction?: GridSortDirection | null): void {
    this._gridController.sortByColumn(columnId, direction)
  }

  /**
   * 現在のグリッドソート状態を取得する
   */
  public getSortState(): GridSortState | null {
    return this._gridController.getSortState()
  }

  public handleGridWheel = (e: WheelEvent): boolean => {
    return this._gridController.handleGridWheel(e)
  }

  public syncHorizontalVirtualRange(scrollLeft: number): void {
    const timelineViewportW = Math.max(300, this.viewportWidth - this.currentRowHeaderWidth)
    const overscanPx = Math.max(Math.round(timelineViewportW * 0.75), 600)
    const chunkPx = GanttChartElement.VIRTUAL_X_CHUNK_PX
    const nextStartX = Math.max(0, Math.floor((scrollLeft - overscanPx) / chunkPx) * chunkPx)
    const nextEndX = Math.ceil((scrollLeft + timelineViewportW + overscanPx) / chunkPx) * chunkPx
    if (this.virtualRangeStartX !== nextStartX) {
      this.virtualRangeStartX = nextStartX
    }
    if (this.virtualRangeEndX !== nextEndX) {
      this.virtualRangeEndX = nextEndX
    }
  }

  private static findRowIndexAtY(
    rowLayouts: Array<{ top: number; height: number }>,
    y: number,
  ): number {
    let lo = 0
    let hi = rowLayouts.length - 1
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1
      const layout = rowLayouts[mid]
      if (y < layout.top) {
        hi = mid - 1
      } else if (y >= layout.top + layout.height) {
        lo = mid + 1
      } else {
        return mid
      }
    }
    return -1
  }

  private computeVisibleRowIndices(rowLayouts: Array<{ top: number; height: number }>, scrollTop: number): {
    startIndex: number
    endIndex: number
  } {
    const rowCount = rowLayouts.length
    if (rowCount === 0) return { startIndex: 0, endIndex: -1 }
    if (this.isExporting) return { startIndex: 0, endIndex: rowCount - 1 }

    const buffer = 5
    // top + height > scrollTop となる最初のインデックスを二分探索
    let lo = 0
    let hi = rowCount
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (rowLayouts[mid].top + rowLayouts[mid].height <= scrollTop) {
        lo = mid + 1
      } else {
        hi = mid
      }
    }
    const firstVisible = lo < rowCount ? lo : 0
    const startIndex = Math.max(0, firstVisible - buffer)

    // top > scrollTop + viewportHeight となる最初のインデックスを二分探索
    const viewBottom = scrollTop + this.viewportHeight
    lo = startIndex
    hi = rowCount
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (rowLayouts[mid].top <= viewBottom) {
        lo = mid + 1
      } else {
        hi = mid
      }
    }
    const endIndex = lo < rowCount ? Math.min(rowCount - 1, lo + buffer) : rowCount - 1
    return { startIndex, endIndex }
  }

  public getVisibleRowIndexRange(
    rowLayouts: Array<{ top: number; height: number }>,
    scrollTop: number,
  ): { startIndex: number; endIndex: number } {
    return this.computeVisibleRowIndices(rowLayouts, scrollTop)
  }

  public emitViewportChange(): void {
    if (!this._pluginManager.hasViewportChangeHooks()) return
    const viewportState = this.getViewportState()
    this._pluginManager.executeViewportChange(viewportState)
  }

  /**
   * 現在のビューポート状態（スクロール位置・可視範囲・ズーム状態）を取得します。
   */
  public getViewportState(): GanttViewportState {
    return this._viewportController.getViewportState()
  }

  private handleInternalZoomChange = (): void => {
    if (this._scrollContainer) {
      this.currentScrollLeft = this._scrollContainer.scrollLeft
      this.currentScrollTop = this._scrollContainer.scrollTop
    }
    this.syncHorizontalVirtualRange(this.currentScrollLeft)
    this._taskDragController.syncConstraintGuideDOM()
    this.emitViewportChange()
  }

  /**
   * タスクドラッグ・ドロップ時にカレンダー端へ到達した場合、表示期間を自動的に拡張する
   */
  public maybeAutoExtendCalendar(minDate: Date, maxDate: Date, isDragging: boolean): void {
    const autoExtendOpt = this.option?.calendar?.autoExtend
    if (!autoExtendOpt) return
    if (typeof autoExtendOpt === 'object' && autoExtendOpt.enabled === false) return

    if (isDragging) {
      const now = Date.now()
      if (now - this._lastAutoExtendTime < 120) return
    }

    const extendDays = Math.max(1, typeof autoExtendOpt === 'object' ? (autoExtendOpt.extendDays ?? 7) : 7)
    const extendMonths = Math.max(1, typeof autoExtendOpt === 'object' ? (autoExtendOpt.extendMonths ?? 1) : 1)
    const edgeThresholdPx = Math.max(0, typeof autoExtendOpt === 'object' ? (autoExtendOpt.edgeThresholdPx ?? 40) : 40)

    const prevStart = new Date(this.option.calendar.start)
    const prevEnd = new Date(this.option.calendar.end)
    let nextStart = new Date(prevStart)
    let nextEnd = new Date(prevEnd)
    const isMonthMode = this.effectivePxPerMonth !== undefined || this.option.calendar.pxPerMonth !== undefined

    // 未来方向（右端）の拡張判定
    const maxDateX = this.getDateX(maxDate)
    const endX = this.getDateX(prevEnd)
    if (maxDate.getTime() > prevEnd.getTime() || maxDateX >= endX - edgeThresholdPx) {
      const baseEnd = new Date(Math.max(prevEnd.getTime(), maxDate.getTime()))
      if (isMonthMode) {
        const d = new Date(baseEnd)
        d.setMonth(d.getMonth() + extendMonths)
        nextEnd = d
      } else {
        nextEnd = new Date(baseEnd.getTime() + extendDays * 24 * 60 * 60 * 1000)
      }
    }

    // 過去方向（左端）の拡張判定（ドラッグ中の座標原点ズレを防ぐためドロップ確定時に実行）
    if (!isDragging) {
      const minDateX = this.getDateX(minDate)
      if (minDate.getTime() < prevStart.getTime() || minDateX <= edgeThresholdPx) {
        const baseStart = new Date(Math.min(prevStart.getTime(), minDate.getTime()))
        if (isMonthMode) {
          const d = new Date(baseStart)
          d.setMonth(d.getMonth() - extendMonths)
          d.setDate(1)
          d.setHours(0, 0, 0, 0)
          nextStart = d
        } else {
          const d = new Date(baseStart.getTime() - extendDays * 24 * 60 * 60 * 1000)
          d.setHours(0, 0, 0, 0)
          nextStart = d
        }
      }
    }

    const startChanged = nextStart.getTime() !== prevStart.getTime()
    const endChanged = nextEnd.getTime() !== prevEnd.getTime()
    if (!startChanged && !endChanged) return

    if (isDragging) {
      this._lastAutoExtendTime = Date.now()
    }

    const addedLeftPx = startChanged
      ? dateToX(prevStart, nextStart, this.effectivePxPerDay, this.effectivePxPerMonth)
      : 0

    this.option = {
      ...this.option,
      calendar: {
        ...this.option.calendar,
        start: nextStart,
        end: nextEnd,
      },
    }
    this._layoutCache = null

    if (addedLeftPx > 0) {
      const container =
        this._scrollContainer ?? (this.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null)
      if (container) {
        const compensatedLeft = container.scrollLeft + addedLeftPx
        container.scrollLeft = compensatedLeft
        this.currentScrollLeft = compensatedLeft
      }
    }

    this.syncHorizontalVirtualRange(this.currentScrollLeft)

    const direction: CalendarRangeChangeEventDetail['direction'] =
      startChanged && endChanged ? 'both' : startChanged ? 'start' : 'end'

    this.dispatchEvent(
      new CustomEvent<CalendarRangeChangeEventDetail>('calendar-range-change', {
        detail: {
          start: nextStart,
          end: nextEnd,
          previousStart: prevStart,
          previousEnd: prevEnd,
          direction,
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  private syncMinimapScroll(scrollLeft: number, scrollTop: number): void {
    if (this.option?.minimap?.enabled !== true) return
    let minimap = this._minimapEl
    if (!minimap || !minimap.isConnected) {
      minimap = this.shadowRoot?.querySelector('gantt-minimap') as GanttMinimapElement | null
      this._minimapEl = minimap
    }
    minimap?.syncScrollPosition(scrollLeft, scrollTop)
  }

  private handleScroll = (e: Event) => {
    const target = e.target as HTMLElement
    this.currentScrollLeft = target.scrollLeft
    this.currentScrollTop = target.scrollTop
    this.syncHorizontalVirtualRange(target.scrollLeft)
    this.updateScrollTop(target.scrollTop)
    this._tooltipController.hideTooltip()
    this._taskDragController.syncConstraintGuideDOM()
    if (this.option?.minimap?.enabled === true) {
      this.syncMinimapScroll(target.scrollLeft, target.scrollTop)
    }
    if (this._pluginManager.hasOverlayRenderers()) {
      this.requestUpdate()
    }
    this.emitViewportChange()
  }

  private handleMinimapScroll = (e: CustomEvent<MinimapScrollEventDetail>) => {
    const container =
      this._scrollContainer ?? (this.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null)
    if (container) {
      container.scrollLeft = e.detail.scrollLeft
      container.scrollTop = e.detail.scrollTop
      this.currentScrollLeft = e.detail.scrollLeft
      this.currentScrollTop = e.detail.scrollTop
      this.virtualScrollTop = e.detail.scrollTop
      this.syncHorizontalVirtualRange(e.detail.scrollLeft)
      this._taskDragController.syncConstraintGuideDOM()
      if (this.option?.minimap?.enabled === true) {
        this.syncMinimapScroll(e.detail.scrollLeft, e.detail.scrollTop)
      }
      if (this._pluginManager.hasOverlayRenderers()) {
        this.requestUpdate()
      }
      this.emitViewportChange()
    }
  }

  private updateScrollTop = throttle((scrollTop: number) => {
    this.virtualScrollTop = scrollTop
  }, 100)

  private syncCursorLineDOM(): void {
    let el = this._cursorLineEl
    if (!el || !el.isConnected) {
      el = this.shadowRoot?.querySelector('.cursor-line') as HTMLElement | null
      this._cursorLineEl = el
    }
    if (!el) return
    if (this.cursorLineX === null) {
      if (el.style.display !== 'none') {
        el.style.display = 'none'
      }
    } else {
      if (el.style.display !== 'block') {
        el.style.display = 'block'
      }
      el.style.left = `${this.cursorLineX}px`
    }
  }

  private handleContainerMouseMove = (e: MouseEvent) => {
    if (!this.option?.calendar?.showCursorLine) return
    const container =
      this._scrollContainer ?? (this.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null)
    if (!container) return
    const rect = container.getBoundingClientRect()
    // スクロール位置を加味したコンテンツ内X座標
    const x = e.clientX - rect.left + container.scrollLeft
    const labelWidth = this.currentRowHeaderWidth
    // 行ヘッダー領域では非表示
    if (x < labelWidth) {
      if (this.cursorLineX !== null) {
        this.cursorLineX = null
        this.syncCursorLineDOM()
      }
      return
    }
    if (this.cursorLineX !== x) {
      this.cursorLineX = x
      this.syncCursorLineDOM()
    }
  }

  private handleContainerMouseLeave = () => {
    if (this.cursorLineX !== null) {
      this.cursorLineX = null
      this.syncCursorLineDOM()
    }
  }

  public getDateX(date: Date): number {
    return dateToX(
      date,
      this.option.calendar.start,
      this.effectivePxPerDay,
      this.effectivePxPerMonth,
    )
  }

  public calculateLayout() {
    const displayRows = this.displayRows
    const labelWidth = this.currentRowHeaderWidth
    const barHeight = this.effectiveBarHeight
    const barMargin = this.option.bar?.margin ?? DEFAULT_BAR_MARGIN
    const pxPerDay = this.effectivePxPerDay
    const pxPerMonth = this.effectivePxPerMonth
    const startTime = this.option.calendar.start.getTime()

    const cached = this._layoutCache
    if (
      cached &&
      cached.displayRowsRef === displayRows &&
      cached.labelWidth === labelWidth &&
      cached.barHeight === barHeight &&
      cached.barMargin === barMargin &&
      cached.pxPerDay === pxPerDay &&
      cached.pxPerMonth === pxPerMonth &&
      cached.startTime === startTime
    ) {
      return cached
    }

    let top = 0
    const diamondSize = Math.max(12, Math.round(barHeight * 0.72))
    const laneStride = barHeight + barMargin
    const calStart = this.option.calendar.start
    const taskCoords = new Map<
      string,
      {
        x: number
        y: number
        width: number
        height: number
        dependencies?: GanttDependency[]
        isSummary?: boolean
        isMilestone?: boolean
      }
    >()
    const taskToRowId = new Map<string, string>()

    const layouts: Array<{ top: number; height: number; laneResult: PrecomputedRowLanes }> = new Array(
      displayRows.length,
    )
    for (let i = 0; i < displayRows.length; i++) {
      const row = displayRows[i]
      const { tasksWithLanes, laneCount } = calculateTaskLanes(row.tasks)

      for (let j = 0; j < tasksWithLanes.length; j++) {
        const task = tasksWithLanes[j]
        const isMilestone = task.type === 'milestone'
        const rawX = dateToX(task.start, calStart, pxPerDay, pxPerMonth) + labelWidth
        const endX = dateToX(task.end, calStart, pxPerDay, pxPerMonth) + labelWidth
        const x = isMilestone ? rawX - diamondSize / 2 : rawX
        const width = isMilestone ? diamondSize : endX - rawX
        const y = top + task.lane * laneStride + barMargin
        taskCoords.set(task.id, {
          x,
          y,
          width,
          height: barHeight,
          dependencies: task.dependencies,
          isSummary: task.type === 'summary',
          isMilestone,
        })
        taskToRowId.set(task.id, row.id)
      }

      const height = laneCount * laneStride + barMargin
      layouts[i] = {
        top,
        height,
        laneResult: {
          tasksRef: row.tasks,
          tasksWithLanes,
          laneCount,
        },
      }
      top += height
    }

    const result = {
      displayRowsRef: displayRows,
      labelWidth,
      barHeight,
      barMargin,
      pxPerDay,
      pxPerMonth,
      startTime,
      layouts,
      taskCoords,
      taskToRowId,
      totalHeight: top,
    }
    this._layoutCache = result
    return result
  }

  /**
   * 複数バー移動かどうかを判定する。
   * ドラッグ中のバーが選択中バーに含まれ、選択数が2以上の場合にtrue。
   */
  public isMultiDrag(taskId: string): boolean {
    return this._taskDragController.isMultiDrag(taskId)
  }

  public isMultiDragSameRow(): boolean {
    return this._taskDragController.isMultiDragSameRow()
  }

  public handleTaskUpdate = (e: CustomEvent<TaskUpdateEventDetail & { mode?: GanttTaskMoveMode }>): void => {
    this._taskDragController.handleTaskUpdate(e)
  }

  private handleTaskProgressChange = (e: CustomEvent<TaskProgressChangeEventDetail>) => {
    if (e.detail.cancelled) return
    const { task, progress, originalProgress } = e.detail
    if (this.option.readOnly && !task.progressResizable) return
    if (task.progressResizable === false) return

    const origProgress = originalProgress ?? 0
    if (origProgress === progress) return

    let taskFound = false
    const previousRows = this.rows
    const newRows = this.rows.map((row) => {
      const taskIndex = row.tasks.findIndex((t) => t.id === task.id)
      if (taskIndex === -1) return row
      taskFound = true
      const updatedTasks = [...row.tasks]
      updatedTasks[taskIndex] = { ...updatedTasks[taskIndex], progress }
      return { ...row, tasks: updatedTasks }
    })

    if (!taskFound) return

    const historyLocale = getHistoryLocale(this.option?.locale)
    this.applyRowsChangeWithCommand(previousRows, newRows, {
      type: 'task-progress',
      description: historyLocale.taskProgress(progress),
    })
  }

  private handleTaskDeadlineChange = (e: CustomEvent<TaskDeadlineChangeEventDetail>) => {
    if (e.detail.cancelled) return
    const { task, deadline, originalDeadline } = e.detail
    if (this.option.readOnly || this.option.deadline?.editable === false) return
    if (task.movable === 'none' || task.type === 'summary') return
    if (!deadline || Number.isNaN(new Date(deadline).getTime())) return

    const nextDeadline = new Date(deadline)
    if (originalDeadline && new Date(originalDeadline).getTime() === nextDeadline.getTime()) {
      return
    }

    let taskFound = false
    const previousRows = this.rows
    const newRows = this.rows.map((row) => {
      const taskIndex = row.tasks.findIndex((t) => t.id === task.id)
      if (taskIndex === -1) return row
      taskFound = true
      const updatedTasks = [...row.tasks]
      updatedTasks[taskIndex] = { ...updatedTasks[taskIndex], deadline: nextDeadline }
      return { ...row, tasks: updatedTasks }
    })

    if (!taskFound) return

    const historyLocale = getHistoryLocale(this.option?.locale)
    this.applyRowsChangeWithCommand(previousRows, newRows, {
      type: 'task-deadline',
      description: historyLocale.taskDeadline,
    })
  }

  private handleBarMouseEnter(e: CustomEvent<BarHoverEventDetail & { clientX?: number }>) {
    this._tooltipController.handleBarMouseEnter(e.detail)
  }

  private handleBarMouseMove(e: CustomEvent<{ task: GanttTask; clientX: number }>) {
    this._tooltipController.handleBarMouseMove(e.detail)
  }

  private handleBarMouseLeave() {
    this._tooltipController.handleBarMouseLeave()
  }

  private handleHolidayMouseEnter(
    e: CustomEvent<{ name: string; date: Date; x: number; y: number; bottom: number }>,
  ) {
    this._tooltipController.handleHolidayMouseEnter(e.detail)
  }

  private handleHolidayMouseLeave() {
    this._tooltipController.handleHolidayMouseLeave()
  }


  public async reorderRows(sourceIds: string | string[], targetId: string, position: 'top' | 'bottom'): Promise<void> {
    return this._rowReorderController.reorderRows(sourceIds, targetId, position)
  }

  public handleContainerDragOver = (e: DragEvent): void => {
    this._rowReorderController.handleContainerDragOver(e)
  }

  private handleRowDragStart = (e: CustomEvent<{ rowId: string }>): void => {
    this._rowReorderController.handleRowDragStart(e)
  }

  private handleRowDragEnd = (): void => {
    this._rowReorderController.handleRowDragEnd()
  }

  public handleContainerDragLeave = (e: DragEvent): void => {
    this._rowReorderController.handleContainerDragLeave(e)
  }

  public handleContainerDrop = (e: DragEvent): void => {
    this._rowReorderController.handleContainerDrop(e)
  }

  public handleExternalTaskDrop(e: DragEvent, taskJson: string): void {
    this._taskDragController.handleExternalTaskDrop(e, taskJson)
  }

  private handleRowClicked(e: CustomEvent<{ rowId: string; event: MouseEvent }>) {
    const { rowId, event } = e.detail
    const { shiftKey, ctrlKey, metaKey } = event

    if (this.selectedDependency) {
      this.clearDependencySelection()
    }

    const newSelectedRows = new Set(this.selectedRows)

    if (shiftKey && this.lastClickedRowId) {
      const lastIndex = this.rows.findIndex((r) => r.id === this.lastClickedRowId)
      const currentIndex = this.rows.findIndex((r) => r.id === rowId)

      if (lastIndex !== -1 && currentIndex !== -1) {
        const start = Math.min(lastIndex, currentIndex)
        const end = Math.max(lastIndex, currentIndex)
        for (let i = start; i <= end; i++) {
          newSelectedRows.add(this.rows[i].id)
        }
      }
    } else if (ctrlKey || metaKey) {
      if (newSelectedRows.has(rowId)) {
        newSelectedRows.delete(rowId)
      } else {
        newSelectedRows.add(rowId)
      }
      this.lastClickedRowId = rowId
    } else {
      if (newSelectedRows.has(rowId)) {
        this.lastClickedRowId = rowId
        return
      }
      newSelectedRows.clear()
      newSelectedRows.add(rowId)
      this.lastClickedRowId = rowId
    }

    this.selectedRows = newSelectedRows
    this.dispatchEvent(
      new CustomEvent<RowSelectionChangeEventDetail>('row-selection-change', {
        detail: {
          selectedIds: Array.from(this.selectedRows),
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  private handleRowContextMenu(e: CustomEvent<{ rowId: string; event: MouseEvent }>) {
    if (this.selectedRows.has(e.detail.rowId)) {
      return
    }
    this.handleRowClicked(e)
  }

  // --- 矩形範囲選択（Marquee Selection）＆ 新規タスク作成（Task Creation） ---

  private handleContainerPointerDown = (e: PointerEvent): void => {
    if (this._taskCreateController.handlePointerDown(e)) {
      return
    }
    this._marqueeController.handlePointerDown(e)
  }

  private handleContainerDblClick = (e: MouseEvent): void => {
    this._taskCreateController.handleDblClick(e)
  }

  public stopMarqueeAutoScroll(): void {
    this._marqueeController.stopMarqueeAutoScroll()
  }

  private handleContainerClick(e: MouseEvent) {
    if (this._taskCreateController.justFinishedCreate) {
      this._taskCreateController.justFinishedCreate = false
      return
    }
    if (this._marqueeController.justFinishedMarquee) {
      this._marqueeController.justFinishedMarquee = false
      return
    }
    // 行ヘッダーなどのクリックイベントが伝播してきた場合はここで処理しない
    // (gantt-row側でstopPropagationしているはずだが念のため)
    if (e.defaultPrevented) return

    this.clearSelection()
  }

  private handleContainerContextMenu(e: MouseEvent) {
    // 行ヘッダーなどの右クリックはここで処理しない
    if (e.defaultPrevented) return

    e.preventDefault()

    const container =
      this._scrollContainer ?? (this.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null)
    if (!container) return

    const rect = container.getBoundingClientRect()
    const scrollLeft = container.scrollLeft
    const scrollTop = container.scrollTop
    const labelWidth = this.currentRowHeaderWidth
    const yInRows = e.clientY - rect.top + scrollTop - this.calendarHeight

    const { layouts } = this.calculateLayout()
    const hitIdx = GanttChartElement.findRowIndexAtY(layouts, yInRows)
    const targetRowId = hitIdx !== -1 ? this.displayRows[hitIdx].id : undefined

    if (targetRowId) {
      // X座標 -> 日時
      const x = e.clientX - rect.left + scrollLeft - labelWidth
      const pxPerDay = this.effectivePxPerDay
      const pxPerMonth = this.effectivePxPerMonth
      const date = xToDate(x, this.option.calendar.start, pxPerDay, pxPerMonth)

      this.dispatchEvent(
        new CustomEvent('chart-contextmenu', {
          detail: {
            event: e,
            date,
            rowId: targetRowId,
          },
          bubbles: true,
          composed: true,
        }),
      )
    }

    this.clearSelection()
  }

  /**
   * クライアント座標から対応する行IDと日付を返す。
   * コンポーネント外部から呼び出すための公開メソッド。
   */
  public hitTest(clientX: number, clientY: number): { rowId: string; date: Date } | null {
    const container =
      this._scrollContainer ?? (this.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null)
    if (!container) return null

    const rect = container.getBoundingClientRect()
    const scrollLeft = container.scrollLeft
    const scrollTop = container.scrollTop
    const labelWidth = this.currentRowHeaderWidth
    const yInRows = clientY - rect.top + scrollTop - this.calendarHeight

    const { layouts } = this.calculateLayout()
    const hitIdx = GanttChartElement.findRowIndexAtY(layouts, yInRows)
    const targetRowId = hitIdx !== -1 ? this.displayRows[hitIdx].id : undefined

    if (!targetRowId) return null

    const x = clientX - rect.left + scrollLeft - labelWidth
    const pxPerDay = this.effectivePxPerDay
    const pxPerMonth = this.effectivePxPerMonth
    const date = xToDate(x, this.option.calendar.start, pxPerDay, pxPerMonth)

    return { rowId: targetRowId, date }
  }


  /**
   * 各行のY座標（カレンダーヘッダーを含まない、行領域の上端からの相対位置）
   * のレイアウト情報を取得します。
   */
  public getRowPositions(): { top: number; height: number; bottom: number }[] {
    const { layouts } = this.calculateLayout()
    return layouts.map((l) => ({
      top: l.top,
      height: l.height,
      bottom: l.top + l.height,
    }))
  }

  /**
   * プラグインを登録してインストールする。
   * @param plugin 登録するプラグイン
   * @param config プラグインの設定オプション（任意）
   */
  public use<TConfig = any>(plugin: GanttPlugin<TConfig>, config?: TConfig): this {
    this._pluginManager.use(plugin, config)
    return this
  }

  /**
   * 履歴マネージャーのインスタンスを取得する
   */
  public get historyManager(): HistoryManager {
    return this._historyManager
  }

  /**
   * Undo可能かどうか
   */
  public get canUndo(): boolean {
    return this._historyManager.canUndo
  }

  /**
   * Redo可能かどうか
   */
  public get canRedo(): boolean {
    return this._historyManager.canRedo
  }

  /**
   * 直前の操作を元に戻す (Undo)
   */
  public async undo(): Promise<boolean> {
    return this._historyManager.undo()
  }

  /**
   * 直前にUndoした操作をやり直す (Redo)
   */
  public async redo(): Promise<boolean> {
    return this._historyManager.redo()
  }

  /**
   * 操作履歴をすべてクリアする
   */
  public clearHistory(): void {
    this._historyManager.clear()
  }

  /**
   * 外部または内部からコマンドを履歴に登録して command イベントを発行する
   */
  public recordCommand(command: GanttCommand): void {
    if (this.option?.history?.enabled === false) return
    this._historyManager.execute(command)
    this.dispatchEvent(
      new CustomEvent<CommandEventDetail>('command', {
        detail: { command },
        bubbles: true,
        composed: true,
      }),
    )
  }

  /**
   * rowsの更新と同時にUndo/Redoコマンドを生成・登録する内部共通ヘルパー
   */
  public applyRowsChangeWithCommand(
    previousRows: GanttRow[],
    nextRows: GanttRow[],
    commandInfo: {
      type: GanttCommandType
      description: string
    },
  ): void {
    if (document.activeElement !== this) {
      this.focus({ preventScroll: true })
    }
    this.rows = nextRows
    this.dispatchEvent(
      new CustomEvent('rows-change', {
        detail: this.rows,
        bubbles: true,
        composed: true,
      }),
    )

    const command: GanttCommand = {
      id: `cmd-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: commandInfo.type,
      description: commandInfo.description,
      timestamp: Date.now(),
      before: previousRows,
      after: nextRows,
      undo: () => {
        this.clearDependencySelection()
        this.rows = previousRows
        this.dispatchEvent(
          new CustomEvent('rows-change', {
            detail: this.rows,
            bubbles: true,
            composed: true,
          }),
        )
      },
      redo: () => {
        this.clearDependencySelection()
        this.rows = nextRows
        this.dispatchEvent(
          new CustomEvent('rows-change', {
            detail: this.rows,
            bubbles: true,
            composed: true,
          }),
        )
      },
    }
    this.recordCommand(command)
  }

  /**
   * 内部のプラグインマネージャーを取得する。
   */
  public get pluginManager(): PluginManager {
    return this._pluginManager
  }

  /**
   * ガントチャートを画像またはPDFとしてエクスポートする。
   * ※ エクスポート機能を使用するには、`@mogura/moguchart-plugin-export` プラグインの登録が必要です。
   * 例:
   *   import { exportPlugin } from '@mogura/moguchart-plugin-export'
   *   chart.use(exportPlugin())
   *
   * @param format 'png' または 'pdf'
   * @param options エクスポートオプション
   */
  public async exportImage(
    _format: 'png' | 'pdf' = 'png',
    _options: ExportImageOptions = {}
  ): Promise<string | Blob> {
    throw new Error(
      '[Moguchart] chart.exportImage() requires "@mogura/moguchart-plugin-export". ' +
        'Please install "@mogura/moguchart-plugin-export" and register it: chart.use(exportPlugin())',
    )
  }

  // --- ズーム操作（ZoomControllerへの委譲） ---

  public handleWheel = (e: WheelEvent): void => {
    if (this.handleGridWheel(e)) {
      return
    }
    this._zoomController.handleWheel(e, this._scrollContainer)
  }

  public zoomToPercent(percent: number): void {
    this._zoomController.zoomToPercent(percent)
  }

  public zoomToPercentAtPoint(percent: number, clientX: number, anchorUnits?: number): boolean {
    return this._zoomController.zoomToPercentAtPoint(
      percent,
      clientX,
      this._scrollContainer,
      anchorUnits,
    )
  }

  public zoomToScale(scale: number): void {
    this._zoomController.zoomToScale(scale)
  }

  public zoomIn(step?: number): void {
    this._zoomController.zoomIn(step)
  }

  public zoomOut(step?: number): void {
    this._zoomController.zoomOut(step)
  }

  public getZoomPercent(): number {
    return this._zoomController.getZoomPercent()
  }

  public getZoomScale(): number {
    return this._zoomController.getZoomScale()
  }

  public zoomTo(value: number): void {
    this._zoomController.zoomTo(value)
  }

  public zoomToFit(): void {
    this._zoomController.zoomToFit()
  }

  public resetZoom(): void {
    this._zoomController.resetZoom()
  }

  public clearDependencySelection(): void {
    this._dependencyController.clearDependencySelection()
  }

  public selectDependency(sourceTaskId: string, targetTaskId: string): void {
    this._dependencyController.selectDependency(sourceTaskId, targetTaskId)
  }

  public triggerDependencyDelete(sourceTaskId: string, targetTaskId: string, originalEvent?: Event): void {
    this._dependencyController.triggerDependencyDelete(sourceTaskId, targetTaskId, originalEvent)
  }

  public clearSelection() {
    if (
      this.selectedRows.size === 0 &&
      this.selectedTasks.size === 0 &&
      !this.selectedDependency &&
      !this.selectedCellRange
    ) {
      return
    }

    if (this.selectedCellRange) {
      this.selectGridCells(null)
    }

    if (this.selectedRows.size > 0) {
      this.selectedRows = new Set()
      this.dispatchEvent(
        new CustomEvent<RowSelectionChangeEventDetail>('row-selection-change', {
          detail: {
            selectedIds: [],
          },
          bubbles: true,
          composed: true,
        }),
      )
    }

    if (this.selectedTasks.size > 0) {
      this.selectedTasks = new Set()
      this.dispatchEvent(
        new CustomEvent<BarSelectionChangeEventDetail>('bar-selection-change', {
          detail: {
            selectedIds: [],
          },
          bubbles: true,
          composed: true,
        }),
      )
    }

    if (this.selectedDependency) {
      this.clearDependencySelection()
    }
  }

  // --- グリッドセル範囲選択 ＆ TSV コピー＆ペースト（GridControllerへの委譲） ---

  public selectGridCells(range: GridCellRange | null): void {
    this._gridController.selectGridCells(range)
  }

  public getSelectedGridCells(): GridCellRange | null {
    return this._gridController.getSelectedGridCells()
  }

  public moveGridCellSelection(
    dRow: number,
    dCol: number,
    extendRange: boolean,
    wrapRow = false,
  ): boolean {
    return this._gridController.moveGridCellSelection(dRow, dCol, extendRange, wrapRow)
  }

  private handleRowCellPointerDown = (
    e: CustomEvent<{
      rowId: string
      columnId: string
      isNameOrTreeCell: boolean
      event: PointerEvent
    }>,
  ): void => {
    this._gridController.handleRowCellPointerDown(e)
  }

  private handleRowCellPointerEnter = (
    e: CustomEvent<{
      rowId: string
      columnId: string
      event: PointerEvent
    }>,
  ): void => {
    this._gridController.handleRowCellPointerEnter(e)
  }

  public copySelectedCellsToTsv(): string {
    return this._gridController.copySelectedCellsToTsv()
  }

  public pasteTsvToCells(
    tsv: string,
    targetRowId?: string,
    targetColumnId?: string,
  ): number {
    return this._gridController.pasteTsvToCells(tsv, targetRowId, targetColumnId)
  }

  private handleClipboardCopy = (e: ClipboardEvent): void => {
    this._gridController.handleClipboardCopy(e)
  }

  private handleClipboardPaste = (e: ClipboardEvent): void => {
    this._gridController.handleClipboardPaste(e)
  }


  public handleKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this._dependencyController.editingPopover) {
      e.preventDefault()
      e.stopPropagation()
      this._dependencyController.closeEditPopover()
      return
    }
    this._keyboardController.handleKeyDown(e)
  }

  private handleBarClick(e: CustomEvent<{ task: GanttTask; event: MouseEvent; isMultiSelect: boolean }>) {
    e.stopPropagation()
    const { task, isMultiSelect } = e.detail

    // ドラッグ操作がなかった（クリック扱い）場合でも、ドラッグ関連の状態をクリーンアップ
    this._taskDragController.cleanupDragState()

    if (this.selectedDependency) {
      this.clearDependencySelection()
    }
    if (this.selectedCellRange) {
      this.selectGridCells(null)
    }

    let newSelectedTasks: Set<string>

    if (isMultiSelect) {
      // Ctrl/Cmd+クリック: トグル選択
      newSelectedTasks = new Set(this.selectedTasks)
      if (newSelectedTasks.has(task.id)) {
        newSelectedTasks.delete(task.id)
      } else {
        newSelectedTasks.add(task.id)
      }
    } else {
      // 通常クリック: 単一選択
      newSelectedTasks = new Set([task.id])
    }

    this.selectedTasks = newSelectedTasks

    this.dispatchEvent(
      new CustomEvent<BarSelectionChangeEventDetail>('bar-selection-change', {
        detail: {
          selectedIds: [...newSelectedTasks],
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  private handleBarContextMenu(e: CustomEvent<{ task: GanttTask; event: MouseEvent }>) {
    const { task } = e.detail

    // 選択済みバーの右クリックは選択を保持
    if (this.selectedTasks.has(task.id)) {
      return
    }

    // 未選択バーの右クリックは単一選択に切り替え
    this.selectedTasks = new Set([task.id])
    this.dispatchEvent(
      new CustomEvent<BarSelectionChangeEventDetail>('bar-selection-change', {
        detail: {
          selectedIds: [task.id],
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  // --- コネクタードラッグ管理（DependencyControllerへの委譲） ---

  public handleConnectorDragStart = (e: CustomEvent): void => {
    this._dependencyController.handleConnectorDragStart(e)
  }

  public handleConnectorDragMove = (e: CustomEvent): void => {
    this._dependencyController.handleConnectorDragMove(e)
  }

  public handleConnectorDragEnd = (e: CustomEvent): void => {
    this._dependencyController.handleConnectorDragEnd(e)
  }

  public handleDependencyLineClick = (event: MouseEvent, targetTaskId: string, sourceTaskId: string): void => {
    this._dependencyController.handleDependencyLineClick(event, targetTaskId, sourceTaskId)
  }

  /**
   * プログラムから依存関係の種別（FS/SS/FF/SF）またはラグ期間を更新します。
   */
  public updateDependency(
    sourceTaskId: string,
    targetTaskId: string,
    updates: DependencyUpdateInput,
  ): boolean {
    return this._dependencyController.updateDependency(sourceTaskId, targetTaskId, updates)
  }

  /**
   * 指定した依存関係リンクの組み込み編集ポップオーバーを開きます。
   */
  public openDependencyEditPopover(sourceTaskId: string, targetTaskId: string): boolean {
    return this._dependencyController.openEditPopover(sourceTaskId, targetTaskId)
  }

  /**
   * 現在開いている依存関係編集ポップオーバーを閉じます。
   */
  public closeDependencyEditPopover(): void {
    this._dependencyController.closeEditPopover()
  }


  /**
   * 外部からタスクIDを指定してタスクを選択状態にし、
   * 表示範囲外の場合はスクロールして表示する。
   * @param taskId 選択するタスクのID
   * @returns タスクが見つかり選択できた場合はtrue、見つからなかった場合はfalse
   */
  public selectTask(taskId: string): boolean {
    // タスクの存在確認
    let found = false
    for (const row of this.displayRows) {
      if (row.tasks.some((t) => t.id === taskId)) {
        found = true
        break
      }
    }
    if (!found) return false

    // 選択状態の更新
    this.selectedTasks = new Set([taskId])
    this.dispatchEvent(
      new CustomEvent<BarSelectionChangeEventDetail>('bar-selection-change', {
        detail: { selectedIds: [taskId] },
        bubbles: true,
        composed: true,
      }),
    )

    // スクロール位置の調整
    this.scrollToTask(taskId)
    return true
  }

  private handleRowToggleCollapse(e: CustomEvent<RowToggleCollapseEventDetail>) {
    this._treeController.handleRowToggleCollapse(e)
  }

  public toggleRowCollapse(rowId: string, collapsed?: boolean): boolean {
    return this._treeController.toggleRowCollapse(rowId, collapsed)
  }

  public collapseAll(): void {
    this._treeController.collapseAll()
  }

  public expandAll(): void {
    this._treeController.expandAll()
  }

  /**
   * WBS階層維持フィルタリング・検索条件を設定し、再描画および `filter-change` イベントを発火します。
   */
  public setFilter(filter: GanttFilterConfig | null): GanttFilterResult {
    return this._treeController.setFilter(filter)
  }

  /**
   * 現在適用されているフィルタリング条件を解除します。
   */
  public clearFilter(): GanttFilterResult {
    return this._treeController.clearFilter()
  }

  /**
   * 現在適用されているフィルタ設定を取得します。
   */
  public getFilter(): GanttFilterConfig | null {
    return this._treeController.getFilter()
  }

  /**
   * 現在のフィルタ評価結果（一致行数・可視行数・一致IDセット等）を取得します。
   */
  public getFilterResult(): GanttFilterResult {
    return this._treeController.getFilterResult()
  }

  private handleRowCellEdit = (
    e: CustomEvent<{
      rowId: string
      columnId: string
      rawValue: any
      navigationDirection?: GridCellNavigationDirection
    }>,
  ): void => {
    this._gridController.handleRowCellEdit(e)
  }

  /**
   * 依存関係に基づいて後続タスクの日程を自動的に再計算・カスケード更新する
   * @param changedTaskIds 変更の起点となるタスクID配列（省略時は依存関係を持つ全タスクを対象に再計算）
   * @param options 自動スケジューリング設定
   * @returns 日時が更新されたタスクIDの配列
   */
  public autoSchedule(changedTaskIds?: string[], options?: AutoScheduleOptions): string[] {
    const previousRows = this.rows
    const scheduleResult = propagateAutoSchedule(this.rows, changedTaskIds, {
      mode: options?.mode ?? this.option?.dependency?.scheduleMode,
      respectMovable: options?.respectMovable ?? this.option?.dependency?.respectMovable,
      calendarMode: options?.calendarMode ?? this.option?.calendar?.calendarMode,
      isHoliday: options?.isHoliday ?? this.option?.calendar?.isHoliday,
      nonWorkingDays: options?.nonWorkingDays ?? this.option?.calendar?.nonWorkingDays,
    })
    if (!scheduleResult.hasChanges) {
      return []
    }
    const historyLocale = getHistoryLocale(this.option?.locale)
    this.applyRowsChangeWithCommand(previousRows, scheduleResult.rows, {
      type: 'custom',
      description: historyLocale.autoSchedule,
    })
    return scheduleResult.updatedTaskIds
  }

  /**
   * 指定された行とカラムのインライン編集を開始する
   */
  public startCellEdit(rowId: string, columnId: string): boolean {
    return this._gridController.startCellEdit(rowId, columnId)
  }

  /**
   * 指定したセルから隣接する編集可能なセルへ移動してインライン編集を開始する
   */
  public navigateCellEdit(
    fromRowId: string,
    fromColumnId: string,
    direction: GridCellNavigationDirection,
  ): boolean {
    return this._gridController.navigateCellEdit(fromRowId, fromColumnId, direction)
  }

  /**
   * 現在編集中のセルがあれば編集を確定する
   */
  public commitCellEdit(
    overrideValue?: any,
    navigationDirection?: GridCellNavigationDirection,
  ): boolean {
    return this._gridController.commitCellEdit(overrideValue, navigationDirection)
  }

  /**
   * 現在編集中のセルがあれば編集をキャンセルする
   */
  public cancelCellEdit(): void {
    this._gridController.cancelCellEdit()
  }

  /**
   * スクロール位置を左上（0, 0）にリセットします。
   */
  public resetScroll(): void {
    this._viewportController.resetScroll()
  }

  /**
   * 指定したスクロール位置に移動します。
   */
  public scrollToPosition(options: { left?: number; top?: number; behavior?: ScrollBehavior }): void {
    this._viewportController.scrollToPosition(options)
  }

  /**
   * 指定した日時がタイムライン可視領域内に収まるよう水平スクロールします。
   */
  public scrollToDate(date: Date, options?: ScrollToDateOptions): void {
    this._viewportController.scrollToDate(date, options)
  }

  /**
   * 現在日時（chart.currentTime または現在時刻）へ水平スクロールします。
   */
  public scrollToToday(options?: ScrollToDateOptions): void {
    this._viewportController.scrollToToday(options)
  }

  /**
   * 指定した行IDが可視領域内に収まるよう垂直スクロールします。
   */
  public scrollToRow(rowId: string, options?: ScrollToRowOptions): boolean {
    return this._viewportController.scrollToRow(rowId, options)
  }

  /**
   * 指定した行の折りたたまれた祖先行をすべて展開し、必要に応じて対象行へスクロールします。
   */
  public expandToRow(rowId: string, options?: ExpandToRowOptions): boolean {
    return this._viewportController.expandToRow(rowId, options)
  }

  /**
   * 指定タスクが表示範囲外の場合にスクロールして表示する
   */
  public scrollToTask(taskId: string): void {
    this._viewportController.scrollToTask(taskId)
  }

  /**
   * 固定フッター集計行（最小開始日・最大終了日・合計期間・加重平均進捗率）を描画する
   */
  private renderGridFooterRow(
    visibleColumns: GanttColumn[],
    labelWidth: number,
    colors: ReturnType<typeof getThemeColors>,
    footerHeight: number,
  ) {
    const isMonthMode = this.option.calendar.pxPerMonth !== undefined
    const isTimeMode = !!this.option.calendar.showTime
    const gridColLayout = this._gridController.gridColumnLayout
    const pinnedColumns = gridColLayout ? gridColLayout.pinnedColumns : partitionGridColumns(visibleColumns).pinnedColumns
    const scrollableColumns = gridColLayout
      ? gridColLayout.scrollableColumns
      : partitionGridColumns(visibleColumns).scrollableColumns
    const scrollableWidth = gridColLayout
      ? gridColLayout.scrollableWidth
      : partitionGridColumns(visibleColumns).scrollableWidth
    const totalGridWidth = gridColLayout
      ? gridColLayout.totalWidth
      : visibleColumns.reduce((sum, c) => sum + (c.width ?? 100), 0)
    const footerSummary = this.getFooterSummary()
    const cellPadding = this.option.grid?.cellPadding ?? 6
    const showBorder = this.option.grid?.showBorders !== false
    const timelineWidth = (() => {
      if (this.option.calendar.pxPerMonth !== undefined) {
        const e = this.option.calendar.end
        return this.getDateX(new Date(e.getFullYear(), e.getMonth() + 1, 1))
      }
      return this.getDateX(this.option.calendar.end)
    })()

    const summaryBarStartX = footerSummary.start ? this.getDateX(footerSummary.start) : null
    const summaryBarEndX = footerSummary.end ? this.getDateX(footerSummary.end) : null
    const hasSummaryBar =
      summaryBarStartX !== null &&
      summaryBarEndX !== null &&
      summaryBarEndX >= summaryBarStartX
    const barLeft = hasSummaryBar ? summaryBarStartX! : 0
    const barWidth = hasSummaryBar ? Math.max(4, summaryBarEndX! - summaryBarStartX!) : 0
    const barColor =
      this.option?.tree?.summaryColor ??
      (this.theme === 'dark' ? '#475569' : '#64748b')
    const progressColor =
      this.option?.progress?.summaryColor ??
      (this.theme === 'dark' ? '#38bdf8' : '#2563eb')

    const renderFooterCell = (col: GanttColumn) => {
      const isPinned = isGridColumnPinned(col)
      const rawVal = getGridFooterCellValue(
        col,
        this.rows,
        footerSummary,
        this.option.grid?.footerLabel,
        this.option.locale,
      )
      const formatted = formatGridFooterCellValue(
        col,
        rawVal,
        this.rows,
        footerSummary,
        this.option.locale,
        isMonthMode,
        isTimeMode,
      )
      const customContent = col.renderFooterCell
        ? col.renderFooterCell(rawVal, this.rows, col, this.option.locale)
        : null
      return html`
        <div
          class="grid-footer-cell grid-footer-cell-${col.id} ${isPinned ? 'is-pinned-left' : ''}"
          data-column-id="${col.id}"
          data-pinned="${isPinned ? 'left' : ''}"
          style="
            width: ${col.width}px;
            min-width: ${col.minWidth ?? 40}px;
            max-width: ${col.maxWidth ? `${col.maxWidth}px` : 'none'};
            justify-content: ${
              col.align === 'center'
                ? 'center'
                : col.align === 'right'
                  ? 'flex-end'
                  : 'flex-start'
            };
            padding: 0 ${cellPadding}px;
            ${showBorder ? `border-right: 1px solid ${colors.border};` : ''}
          "
        >
          <div
            class="grid-footer-cell-content"
            style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
          >
            ${customContent !== null ? customContent : formatted}
          </div>
        </div>
      `
    }

    return html`
      <div
        class="grid-footer-row"
        part="grid-footer"
        style="
          height: ${footerHeight}px;
          background: ${colors.calendarBg};
          border-top: 2px solid ${colors.border};
          color: ${colors.text};
        "
      >
        <div
          class="grid-footer-header"
          style="
            width: ${labelWidth}px;
            height: 100%;
            background: ${colors.calendarBg};
            border-right: 1px solid ${colors.border};
          "
        >
          ${pinnedColumns.length > 0 && !this.isExporting
            ? html`
                <div
                  class="grid-footer-cells-container has-pinned-columns"
                  style="width: 100%; overflow: hidden;"
                >
                  <div
                    class="grid-pinned-left ${this.currentGridScrollLeft > 0 ? 'has-scroll-shadow' : ''}"
                    style="display: flex; height: 100%; flex-shrink: 0; background: ${colors.calendarBg};"
                  >
                    ${pinnedColumns.map(renderFooterCell)}
                  </div>
                  <div
                    class="grid-scrollable-viewport"
                    style="flex: 1; min-width: 0; height: 100%; overflow: hidden;"
                  >
                    <div
                      class="grid-scrollable-track"
                      style="
                        display: flex;
                        height: 100%;
                        width: ${scrollableWidth}px;
                        min-width: 100%;
                        transform: translateX(-${this.currentGridScrollLeft}px);
                        box-sizing: border-box;
                      "
                    >
                      ${scrollableColumns.map(renderFooterCell)}
                    </div>
                  </div>
                </div>
              `
            : html`
                <div
                  class="grid-footer-cells-container"
                  style="
                    width: ${totalGridWidth}px;
                    min-width: 100%;
                    transform: translateX(-${this.currentGridScrollLeft}px);
                  "
                >
                  ${visibleColumns.map(renderFooterCell)}
                </div>
              `}
        </div>
        <div
          class="grid-footer-timeline"
          style="
            width: ${timelineWidth}px;
            height: 100%;
            background: ${colors.calendarBg};
          "
        >
          ${hasSummaryBar
            ? html`
                <div
                  class="grid-footer-summary-bar"
                  style="
                    left: ${barLeft}px;
                    width: ${barWidth}px;
                    background-color: ${barColor};
                  "
                >
                  <div
                    class="grid-footer-summary-bar-progress"
                    style="
                      width: ${Math.max(0, Math.min(100, footerSummary.progress))}%;
                      background-color: ${progressColor};
                    "
                  ></div>
                </div>
              `
            : ''}
        </div>
      </div>
    `
  }

  private renderDependencyEditPopover() {
    const pop = this._dependencyController.editingPopover
    if (!pop) return ''

    const loc = this.option.locale?.dependencyPopover ?? jaLocale.dependencyPopover!
    const unitLabel = loc.units[pop.unitKey]
    const canDelete = !this.option.readOnly && this.option.dependency?.deletable !== false
    const depTypes: DependencyType[] = ['FS', 'SS', 'FF', 'SF']

    let rawX = pop.anchorClientX
    let rawY = pop.anchorClientY
    const container =
      this._scrollContainer ?? (this.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null)
    if (container) {
      const rect = container.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        rawX = rect.left + (pop.anchorContentX - this.currentScrollLeft)
        rawY = rect.top + this.calendarHeight + (pop.anchorContentY - this.currentScrollTop)
      }
    }
    const winW = typeof window !== 'undefined' && window.innerWidth > 0 ? window.innerWidth : 1200
    const x = Math.max(160, Math.min(winW - 160, rawX ?? 240))
    const baseY = rawY ?? 200
    const placeBelow = baseY < 190
    const y = placeBelow ? baseY + 14 : baseY - 14

    return html`
      <div
        class="dependency-edit-popover"
        role="dialog"
        aria-label="${loc.title}"
        style="
          left: ${x}px;
          top: ${y}px;
          transform: translate(-50%, ${placeBelow ? '0%' : '-100%'});
        "
        @pointerdown="${(e: Event) => e.stopPropagation()}"
        @click="${(e: Event) => e.stopPropagation()}"
        @keydown="${(e: KeyboardEvent) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            this._dependencyController.closeEditPopover()
          } else if (e.key === 'Enter') {
            const target = e.target as HTMLElement | null
            if (target?.tagName !== 'BUTTON') {
              e.preventDefault()
              e.stopPropagation()
              this._dependencyController.commitEditPopover()
            }
          }
        }}"
      >
        <div class="dependency-popover-header">
          <div class="dependency-popover-title-wrap">
            <div class="dependency-popover-title">${loc.title}</div>
            <div class="dependency-popover-route" title="${pop.sourceTaskName} → ${pop.targetTaskName}">
              ${pop.sourceTaskName} → ${pop.targetTaskName}
            </div>
          </div>
          <button
            type="button"
            class="dependency-popover-close"
            title="${loc.cancel}"
            aria-label="${loc.cancel}"
            @click="${() => this._dependencyController.closeEditPopover()}"
          >
            ✕
          </button>
        </div>

        <div class="dependency-popover-row">
          <span class="dependency-popover-label">${loc.typeLabel}</span>
          <div class="dependency-type-segment">
            ${depTypes.map(
              (dt) => html`
                <button
                  type="button"
                  class="dependency-type-btn ${pop.draftType === dt ? 'active' : ''}"
                  data-dep-type="${dt}"
                  title="${loc.types[dt]}"
                  @click="${() => this._dependencyController.setDraftType(dt)}"
                >
                  ${dt}
                </button>
              `,
            )}
          </div>
        </div>

        <div class="dependency-popover-row">
          <span class="dependency-popover-label">${loc.lagLabel(unitLabel)}</span>
          <div class="dependency-lag-controls">
            <button
              type="button"
              class="dependency-lag-step-btn dependency-lag-dec-btn"
              @click="${() => this._dependencyController.stepDraftLag(-1)}"
            >
              -${pop.stepInUnit}
            </button>
            <input
              type="number"
              class="dependency-lag-input"
              step="${pop.stepInUnit}"
              .value="${String(pop.draftLagInUnit)}"
              @input="${(e: Event) => {
                const raw = (e.target as HTMLInputElement).value
                if (raw === '' || raw === '-') return
                const parsed = Number(raw)
                if (!Number.isNaN(parsed)) {
                  this._dependencyController.setDraftLagInUnit(parsed)
                }
              }}"
              @change="${(e: Event) => {
                const parsed = Number((e.target as HTMLInputElement).value)
                if (!Number.isNaN(parsed)) {
                  this._dependencyController.setDraftLagInUnit(parsed)
                }
              }}"
            />
            <button
              type="button"
              class="dependency-lag-step-btn dependency-lag-inc-btn"
              @click="${() => this._dependencyController.stepDraftLag(1)}"
            >
              +${pop.stepInUnit}
            </button>
          </div>
        </div>

        <div class="dependency-popover-actions">
          ${canDelete
            ? html`
                <button
                  type="button"
                  class="dependency-popover-btn dependency-popover-btn-delete"
                  @click="${(e: MouseEvent) => {
                    this.triggerDependencyDelete(pop.sourceTaskId, pop.targetTaskId, e)
                  }}"
                >
                  ${loc.delete}
                </button>
              `
            : ''}
          <div class="dependency-popover-actions-right">
            <button
              type="button"
              class="dependency-popover-btn dependency-popover-btn-cancel"
              @click="${() => this._dependencyController.closeEditPopover()}"
            >
              ${loc.cancel}
            </button>
            <button
              type="button"
              class="dependency-popover-btn dependency-popover-btn-save"
              @click="${() => this._dependencyController.commitEditPopover()}"
            >
              ${loc.save}
            </button>
          </div>
        </div>
      </div>
    `
  }

  render() {
    if (!this.option) {
      return html``
    }
    const colors = getThemeColors(this.theme, this.option.customTheme)
    const displayRows = this.displayRows
    const { layouts: rowLayouts, taskCoords, taskToRowId, totalHeight } = this.calculateLayout()
    const labelWidth = this.currentRowHeaderWidth
    const gridColumnLayout = this._gridController.gridColumnLayout
    const effectiveCols = gridColumnLayout ? gridColumnLayout.columns : undefined
    const visibleGridCols = gridColumnLayout ? gridColumnLayout.visibleColumns : []
    const resolvedCellRange = this.getResolvedCellRange(displayRows, visibleGridCols)
    const showGridFooter = Boolean(
      effectiveCols && visibleGridCols.length > 0 && this.option.grid?.showFooter === true,
    )
    const footerHeight = showGridFooter
      ? Math.max(28, Math.round((this.effectiveBarHeight ?? 20) + 12))
      : 0

    // currentOptionはoption参照、labelWidth、またはズーム値が変わった時だけ再生成
    // 毎回新オブジェクトを作ると全gantt-rowが再レンダリングされる
    const semOverrides = this._zoomController.getSemanticCalendarOverrides()
    const currentSemScale = semOverrides?.scale
    const currentSemEq = this._zoomController.semanticEqPxPerDay
    if (
      this._lastOptionRef !== this.option ||
      this._lastLabelWidth !== labelWidth ||
      this._lastZoomPercent !== this.zoomPercent ||
      this._lastZoomPxPerDay !== this.zoomPxPerDay ||
      this._lastZoomPxPerMonth !== this.zoomPxPerMonth ||
      this._lastSemanticScale !== currentSemScale ||
      this._lastSemanticEqPxPerDay !== currentSemEq
    ) {
      this._cachedCurrentOption = {
        ...this.option,
        ...(semOverrides?.snapDuration !== undefined
          ? { snapDuration: semOverrides.snapDuration }
          : {}),
        rowHeader: {
          ...this.option.rowHeader,
          width: labelWidth,
        },
        calendar: {
          ...this.option.calendar,
          ...(semOverrides?.calendar ?? {}),
          pxPerDay: this.effectivePxPerDay,
          pxPerMonth: this.effectivePxPerMonth,
        },
        bar: {
          ...this.option.bar,
          height: this.effectiveBarHeight,
        },
      }
      this._lastOptionRef = this.option
      this._lastLabelWidth = labelWidth
      this._lastZoomPercent = this.zoomPercent
      this._lastZoomPxPerDay = this.zoomPxPerDay
      this._lastZoomPxPerMonth = this.zoomPxPerMonth
      this._lastSemanticScale = currentSemScale
      this._lastSemanticEqPxPerDay = currentSemEq
    }
    const currentOption = this._cachedCurrentOption!

    const { startIndex, endIndex } = this.computeVisibleRowIndices(rowLayouts, this.virtualScrollTop)

    const visibleRows = displayRows.slice(startIndex, endIndex + 1)
    const { rowLevels, rowWbsCodes, rowsWithChildren } = this.getWbsMetadata()
    const criticalPathState = this.getCriticalPathState(displayRows)
    const activeFloatMap = this.getActiveTaskFloatMap()
    const progressLineItems = this.getProgressLineItems(displayRows, rowLayouts, rowsWithChildren)
    const draggingTask = this.draggingTask
    const draggingTaskIds = this.draggingTaskIds
    const draggingTaskIdSet = this.getDraggingTaskIdSet(draggingTaskIds)
    const focusedTaskId = this.focusedTaskId
    const focusedTaskRowId = focusedTaskId ? taskToRowId.get(focusedTaskId) : undefined
    const draggingTaskRowId = draggingTask ? taskToRowId.get(draggingTask.id) : undefined
    const isMultiDragSameRow =
      this.multiDragSameRow || (this.selectedTasks.size >= 2 && this.isMultiDragSameRow())

    let selectedTaskRowIds: Set<string> | null = null
    if (this.selectedTasks.size > 0) {
      selectedTaskRowIds = new Set<string>()
      for (const id of this.selectedTasks) {
        const rid = taskToRowId.get(id)
        if (rid) selectedTaskRowIds.add(rid)
      }
    }
    let draggingTaskRowIds: Set<string> | null = null
    if (draggingTaskIds.length > 0) {
      draggingTaskRowIds = new Set<string>()
      for (let i = 0; i < draggingTaskIds.length; i++) {
        const rid = taskToRowId.get(draggingTaskIds[i])
        if (rid) draggingTaskRowIds.add(rid)
      }
    }
    let criticalPathRowIds: Set<string> | null = null
    if (criticalPathState.taskIdSet.size > 0) {
      criticalPathRowIds = new Set<string>()
      for (const id of criticalPathState.taskIdSet) {
        const rid = taskToRowId.get(id)
        if (rid) criticalPathRowIds.add(rid)
      }
    }
    const paddingTop = this.isExporting ? 0 : (rowLayouts[startIndex] ? rowLayouts[startIndex].top : 0)
    const lastVisibleRowLayout = rowLayouts[endIndex]
    const renderedBottom = lastVisibleRowLayout ? lastVisibleRowLayout.top + lastVisibleRowLayout.height : 0
    // Windowsの横スクロールバーの重なりを防ぎつつ、余分な余白を最小限にする（17px）
    const paddingBottom = Math.max(0, totalHeight - renderedBottom)

    // コンテンツの高さがビューポートより大きい場合のみ縦スクロールを有効にする
    // 横スクロールバーが表示される場合はその高さ分(17px)を差し引いて判定
    const needsVerticalScroll = totalHeight + footerHeight > this.viewportHeight

    const isVirtualX = !this.isExporting && this.option.calendar.virtualScrollX !== false
    const effectiveVisibleStartX = isVirtualX ? this.virtualRangeStartX : 0
    const effectiveVisibleEndX = isVirtualX ? this.virtualRangeEndX : Number.POSITIVE_INFINITY
    const contentWidth = Math.max(0, this.getDateX(this.option.calendar.end))

    const visibleMilestones = (this.option.calendar.milestones ?? []).filter((ms) => {
      if (!isVirtualX) return true
      const msX = this.getDateX(ms.start)
      return msX >= effectiveVisibleStartX - 20 && msX <= effectiveVisibleEndX + 20
    })

    const visibleTimeRanges =
      this.option.calendar.timeRanges && this.option.calendar.timeRanges.length > 0
        ? resolveVisibleTimeRanges(
            this.option.calendar.timeRanges,
            this.option.calendar.start,
            this.option.calendar.end,
            this.effectivePxPerDay,
            this.effectivePxPerMonth,
            effectiveVisibleStartX,
            effectiveVisibleEndX,
            this.isExporting,
          )
        : []

    const hasPluginOverlays = this._pluginManager.hasOverlayRenderers()
        const overlayRenderContext: GanttOverlayRenderContext<GanttChartElement> | null = hasPluginOverlays
      ? {
          chart: this,
          rows: this.rows,
          displayRows,
          option: currentOption,
          theme: this.theme,
          calendarHeight: this.calendarHeight,
          rowHeaderWidth: labelWidth,
          contentWidth,
          totalHeight,
          scrollLeft: this.currentScrollLeft,
          scrollTop: this.currentScrollTop,
          viewportWidth: this.viewportWidth,
          viewportHeight: this.viewportHeight,
          visibleStartX: effectiveVisibleStartX,
          visibleEndX: effectiveVisibleEndX,
          isExporting: this.isExporting,
          getDateX: (d: Date) => this.getDateX(d),
          xToDate: (x: number) =>
            xToDate(
              x,
              this.option.calendar.start,
              this.effectivePxPerDay,
              this.effectivePxPerMonth,
            ),
          taskCoords,
          rowLayouts,
        }
      : null

    const safeSummaryBarColor = sanitizeCssValue(this.option?.tree?.summaryColor, '')
    const safeSummaryProgressColor = sanitizeCssValue(this.option?.progress?.summaryColor, '')
    const themeVarCss = buildThemeVariableStyle(
      this.theme,
      this.option.customTheme,
      safeSummaryBarColor,
      safeSummaryProgressColor,
      this.effectiveFontScale,
    )

    return html`
      <style>${themeVarCss}</style>
      ${this.isExporting ? html`<style>:host { overflow: visible !important; height: ${this.calendarHeight + totalHeight + footerHeight + 2}px !important; width: max-content !important; min-width: auto !important; border-radius: 0 !important; border: none !important; } * { box-shadow: none !important; }</style>` : ''}
      <div
        class="scroll-container"
        part="scroll-container"
        style="--moguchart-row-header-width: ${labelWidth}px; overflow-x: ${this.isExporting ? 'visible' : 'auto'}; overflow-y: ${this.isExporting ? 'visible' : (needsVerticalScroll ? 'auto' : 'hidden')}; height: ${this.isExporting ? 'auto' : '100%'}; width: ${this.isExporting ? 'max-content' : '100%'}; min-width: auto;"
        @scroll="${this.handleScroll}"
        @pointerdown="${this.handleContainerPointerDown}"
        @dblclick="${this.handleContainerDblClick}"
        @bar-mouseenter="${this.handleBarMouseEnter}"
        @bar-mousemove="${this.handleBarMouseMove}"
        @bar-mouseleave="${this.handleBarMouseLeave}"
        @holiday-mouseenter="${this.handleHolidayMouseEnter}"
        @holiday-mouseleave="${this.handleHolidayMouseLeave}"
        @dragover="${this.handleContainerDragOver}"
        @dragleave="${this.handleContainerDragLeave}"
        @drop="${this.handleContainerDrop}"
        @click="${this.handleContainerClick}"
        @contextmenu="${this.handleContainerContextMenu}"
        @mousemove="${this.handleContainerMouseMove}"
        @mouseleave="${this.handleContainerMouseLeave}"
        @connector-drag-start="${this.handleConnectorDragStart}"
        @connector-drag-move="${this.handleConnectorDragMove}"
        @connector-drag-end="${this.handleConnectorDragEnd}"
      >
        ${this.option.rowHeader?.resizable !== false
        ? html`
              <div
                style="
                  position: sticky;
                  left: ${labelWidth - 2}px;
                  top: 0;
                  width: 0;
                  height: 0;
                  z-index: 510;
                  overflow: visible;
                "
              >
                <div
                  class="header-resizer ${this.isResizingHeader ? 'resizing' : ''}"
                  style="height: ${this.isExporting ? totalHeight + footerHeight : Math.max(totalHeight + footerHeight, this.viewportHeight)}px;"
                  @pointerdown="${this.handleHeaderResizeStart}"
                ></div>
              </div>
            `
        : ''}
        <gantt-calendar
          exportparts="calendar, calendar-header, calendar-cell"
          id="calendar"
          .option="${currentOption}"
          .theme="${this.theme}"
          .currentTime="${this.currentTime}"
          .isExporting="${this.isExporting}"
          .visibleStartX="${effectiveVisibleStartX}"
          .visibleEndX="${effectiveVisibleEndX}"
          .hoveredMilestoneId="${this.hoveredMilestoneId}"
          .hoveredTimeRangeId="${this.hoveredTimeRangeId}"
          .cornerContent="${this.option.customRendering?.cornerContent}"
          .timeRangeLabel="${this.option.customRendering?.timeRangeLabel}"
          .calendarQuarterContent="${this.option.customRendering?.calendarQuarterContent}"
          .calendarMonthContent="${this.option.customRendering?.calendarMonthContent}"
          .calendarDayContent="${this.option.customRendering?.calendarDayContent}"
          .calendarWeekContent="${this.option.customRendering?.calendarWeekContent}"
          .calendarHourContent="${this.option.customRendering?.calendarHourContent}"
          .gridScrollLeft="${this.currentGridScrollLeft}"
          .gridColumns="${effectiveCols}"
          .sortState="${this.currentSortState}"
          @column-resize="${this.handleColumnResize}"
          @column-drag-over="${this.handleColumnDragOver}"
          @column-reorder="${this.handleColumnReorder}"
          @column-sort="${this.handleColumnSort}"
          @milestone-hover-change="${(e: CustomEvent) => {
        this.hoveredMilestoneId = e.detail.milestoneId
      }}"
          @time-range-hover-change="${(e: CustomEvent) => {
        this.hoveredTimeRangeId = e.detail.timeRangeId
      }}"
        ></gantt-calendar>

        ${visibleTimeRanges.map((item) => {
          const { range } = item
          const safeBg = sanitizeCssValue(
            range.color,
            colors.timeRangeBg ?? (this.theme === 'dark' ? 'rgba(96, 165, 250, 0.12)' : 'rgba(59, 130, 246, 0.08)'),
          )
          const safeBorder = sanitizeCssValue(
            range.borderColor,
            colors.timeRangeBorder ?? (this.theme === 'dark' ? 'rgba(96, 165, 250, 0.5)' : 'rgba(59, 130, 246, 0.45)'),
          )
          const safeText = sanitizeCssValue(
            range.textColor,
            range.borderColor
              ? safeBorder
              : (colors.timeRangeText ?? (this.theme === 'dark' ? '#93c5fd' : '#1d4ed8')),
          )
          const borderStyle = range.borderStyle ?? 'dashed'
          const borderLeftCss =
            !item.isClippedLeft && borderStyle !== 'none'
              ? `border-left: 1px ${borderStyle} ${safeBorder};`
              : ''
          const borderRightCss =
            !item.isClippedRight && borderStyle !== 'none'
              ? `border-right: 1px ${borderStyle} ${safeBorder};`
              : ''
          const patternCss = getTimeRangePatternCss(range.pattern, safeBorder)
          const safeCustomStyle = sanitizeInlineStyle(range.style)
          const labelPos = range.labelPosition ?? 'header'
          const showBodyLabel = labelPos === 'body-top' || labelPos === 'both'
          const customLabel =
            showBodyLabel && this.option.customRendering?.timeRangeLabel
              ? this.option.customRendering.timeRangeLabel(range)
              : null
          const bodyLabelContent = customLabel ?? range.name ?? ''
          const isInteractive = range.interactive === true
          const isHovered = this.hoveredTimeRangeId === range.id

          const bodyLabelBg =
            this.theme === 'dark'
              ? `color-mix(in srgb, #0f172a 82%, ${safeBorder})`
              : `color-mix(in srgb, #ffffff 88%, ${safeBorder})`

          return html`
            <div
              class="time-range-band ${isHovered ? 'time-range-hovered' : ''}"
              part="time-range"
              data-time-range-id="${range.id}"
              style="
                top: ${this.calendarHeight}px;
                left: ${item.left + labelWidth}px;
                width: ${item.width}px;
                height: ${totalHeight}px;
                background-color: ${safeBg};
                ${borderLeftCss}
                ${borderRightCss}
                ${patternCss}
                ${safeCustomStyle ? `${safeCustomStyle};` : ''}
              "
            ></div>
            ${showBodyLabel && bodyLabelContent
              ? html`
                  <div
                    class="time-range-body-label-container"
                    data-time-range-label-id="${range.id}"
                    style="
                      top: ${this.calendarHeight}px;
                      left: ${item.left + labelWidth}px;
                      width: ${item.width}px;
                    "
                  >
                    <span
                      class="time-range-body-label ${isInteractive ? 'interactive' : ''}"
                      style="
                        color: ${safeText};
                        background-color: ${this.theme === 'dark' ? '#0f172a' : '#ffffff'};
                        background-color: ${bodyLabelBg};
                        border: 1px solid ${safeBorder};
                      "
                      @mouseenter="${isInteractive
                        ? () => {
                            this.hoveredTimeRangeId = range.id
                          }
                        : undefined}"
                      @mouseleave="${isInteractive
                        ? () => {
                            this.hoveredTimeRangeId = null
                          }
                        : undefined}"
                      @click="${isInteractive
                        ? (e: MouseEvent) => {
                            e.stopPropagation()
                            this.dispatchEvent(
                              new CustomEvent<TimeRangeClickEventDetail>('time-range-click', {
                                detail: { timeRange: range, event: e },
                                bubbles: true,
                                composed: true,
                              }),
                            )
                          }
                        : undefined}"
                      @contextmenu="${isInteractive
                        ? (e: MouseEvent) => {
                            e.preventDefault()
                            e.stopPropagation()
                            this.dispatchEvent(
                              new CustomEvent<TimeRangeClickEventDetail>('time-range-contextmenu', {
                                detail: { timeRange: range, event: e },
                                bubbles: true,
                                composed: true,
                              }),
                            )
                          }
                        : undefined}"
                    >
                      ${bodyLabelContent}
                    </span>
                  </div>
                `
              : ''}
          `
        })}

        ${renderDependencySvg({
          taskCoords,
          displayRows,
          option: this.option,
          effectiveBarHeight: this.effectiveBarHeight,
          selectedDependency: this.selectedDependency,
          connectorDrag: this.connectorDrag,
          scrollContainer: this._scrollContainer,
          calendarHeight: this.calendarHeight,
          totalHeight,
          labelWidth,
          colors,
          criticalPathTaskIds: criticalPathState.taskIdSet,
          visibleStartX: effectiveVisibleStartX,
          visibleEndX: effectiveVisibleEndX,
          visibleStartY: this.virtualScrollTop,
          visibleEndY: this.virtualScrollTop + this.viewportHeight,
          isExporting: this.isExporting,
          getDateX: (d) => this.getDateX(d),
          onDependencyLineClick: (e, tId, sId) => this.handleDependencyLineClick(e, tId, sId),
          onDependencyDelete: (sId, tId, e) => this.triggerDependencyDelete(sId, tId, e),
          onDependencyEdit: (sId, tId, anchor, e) =>
            this._dependencyController.handleDependencyEdit(sId, tId, anchor, e),
        })}

        ${!this.isExporting &&
        this.option.calendar.showCurrentTime &&
        this.currentTime >= this.option.calendar.start &&
        this.currentTime <= this.option.calendar.end
        ? html`
              <div
                class="current-time-line"
                style="
                  top: ${this.calendarHeight}px;
                  left: ${this.getDateX(this.currentTime) + labelWidth}px;
                  height: ${totalHeight}px;
                  background-color: ${colors.currentTimeLine};
                "
              ></div>
              <div
                class="current-time-dot"
                style="
                  top: ${this.calendarHeight + 3}px;
                  left: ${this.getDateX(this.currentTime) + labelWidth + 1}px;
                  background-color: ${colors.currentTimeLine};
                "
              ></div>
            `
        : ''}
        ${visibleMilestones.map((ms) => {
          const safeMsColor = sanitizeCssValue(ms.color, '#8b5cf6')
          const safeMsStyle = sanitizeInlineStyle(ms.style)
          return html`
            <div
              class="milestone-line ${this.hoveredMilestoneId === ms.id ? 'milestone-hovered' : ''}"
              part="milestone"
              style="
                top: ${this.calendarHeight}px;
                left: ${this.getDateX(ms.start) + labelWidth}px;
                height: ${totalHeight}px;
                width: ${ms.width ?? 2}px;
                background-color: ${safeMsColor};
                opacity: ${this.hoveredMilestoneId === ms.id ? 1 : 0.5};
                ${safeMsStyle ? `${safeMsStyle};` : ''}
              "
              @mouseenter="${() => {
              this.hoveredMilestoneId = ms.id
            }}"
              @mouseleave="${() => {
              this.hoveredMilestoneId = null
            }}"
            ></div>
          `
        })}
        ${progressLineItems.length > 0 && this.option.progressLine
          ? renderProgressLineSvg({
              items: progressLineItems,
              option: this.option.progressLine,
              calendarHeight: this.calendarHeight,
              totalHeight,
              contentWidth,
              labelWidth,
              colors,
              visibleStartY: this.virtualScrollTop,
              visibleEndY: this.virtualScrollTop + this.viewportHeight,
              isExporting: this.isExporting,
              onPointMouseEnter: (e, series, point) => {
                this._tooltipController.handleProgressLinePointEnter({
                  x: e.clientX,
                  y: e.clientY,
                  lineLabel: series.label,
                  baseDate: series.baseDate,
                  point,
                })
              },
              onPointMouseLeave: () => {
                this._tooltipController.handleProgressLinePointLeave()
              },
              onPointClick: (e, series, point) => {
                this.dispatchEvent(
                  new CustomEvent<ProgressLinePointClickEventDetail>('progress-line-point-click', {
                    detail: {
                      lineId: series.id,
                      lineLabel: series.label,
                      baseDate: series.baseDate,
                      point,
                      event: e,
                    },
                    bubbles: true,
                    composed: true,
                  }),
                )
              },
            })
          : ''}
        ${!this.isExporting &&
        this.option.constraint?.enabled !== false &&
        this.option.constraint?.showDragGuide !== false
          ? html`
              <div
                class="constraint-drag-guide-layer"
                style="
                  top: ${this.calendarHeight}px;
                  left: ${labelWidth}px;
                  width: ${contentWidth}px;
                  height: ${totalHeight}px;
                "
              ></div>
            `
          : ''}
        ${overlayRenderContext
          ? html`
              <div
                class="plugin-overlay-layer"
                style="
                  top: ${this.calendarHeight}px;
                  left: ${labelWidth}px;
                  width: ${contentWidth}px;
                  height: ${totalHeight}px;
                "
              >
                ${this._pluginManager.renderOverlays(overlayRenderContext)}
              </div>
            `
          : ''}
        ${!this.isExporting && this.option.calendar.showCursorLine
        ? html`
              <div
                class="cursor-line"
                style="
                  display: ${this.cursorLineX !== null ? 'block' : 'none'};
                  left: ${this.cursorLineX ?? 0}px;
                  height: ${this.calendarHeight + (totalHeight || this.viewportHeight)}px;
                  background-color: ${this.option.calendar.cursorLineColor ?? colors.currentTimeLine};
                "
              ></div>
            `
        : ''}

        <div style="height: ${paddingTop}px; width: 1px;"></div>

        ${repeat(
          visibleRows,
          (row) => row.id,
          (row, index) => {
            const originalIndex = startIndex + index
            const rowId = row.id
            const hasSelectedTask = selectedTaskRowIds !== null && selectedTaskRowIds.has(rowId)
            const hasDraggingTask = draggingTaskRowIds !== null && draggingTaskRowIds.has(rowId)
            const hasCriticalTask = criticalPathRowIds !== null && criticalPathRowIds.has(rowId)
            const rowDraggingTask = draggingTaskRowId === rowId ? draggingTask : null
            const rowFocusedTaskId = focusedTaskRowId === rowId ? focusedTaskId : null
            const rowResolvedCellRange =
              resolvedCellRange && resolvedCellRange.rowIdSet.has(rowId) ? resolvedCellRange : null
            const rowLaneResult = rowLayouts[originalIndex]?.laneResult ?? null
            return html`
              <gantt-row
                exportparts="row, row-header, grid-cell, bar, bar-label, progress-bar, baseline-bar, float-bar, deadline-marker, milestone, marker"
                .row="${row}"
                .rowIndex="${originalIndex + 1}"
                .option="${currentOption}"
                .level="${rowLevels.get(rowId) ?? 0}"
                .hasChildren="${rowsWithChildren.has(rowId)}"
                .wbsCode="${rowWbsCodes.get(rowId) ?? ''}"
                .isSelected="${this.selectedRows.has(rowId)}"
                .isDragTarget="${this.dragTargetRowIndex === originalIndex ||
              (this.dragOverRowId === rowId && this.dragOverPosition === null)}"
                .draggingTask="${rowDraggingTask}"
                .draggingTaskIds="${hasDraggingTask ? draggingTaskIds : GanttChartElement.EMPTY_STRING_ARRAY}"
                .draggingTaskIdSet="${hasDraggingTask ? draggingTaskIdSet : GanttChartElement.EMPTY_STRING_SET}"
                .multiDragDx="${hasDraggingTask ? this.multiDragDx : 0}"
                .multiDragDy="${hasDraggingTask ? this.multiDragDy : 0}"
                .multiDragSameRow="${(hasSelectedTask || hasDraggingTask) && isMultiDragSameRow}"
                .theme="${this.theme}"
                .dropPosition="${this.dragOverRowId === rowId ? this.dragOverPosition : null}"
                .externalDragTask="${this.dragPreview?.rowId === rowId
              ? this.dragPreview
              : this._taskCreateController.createPreview?.rowId === rowId
                ? this._taskCreateController.createPreview
                : null}"
                .selectedTaskIds="${hasSelectedTask ? this._cachedSelectedTaskIds : GanttChartElement.EMPTY_STRING_ARRAY}"
                .selectedTaskIdSet="${hasSelectedTask ? this.selectedTasks : GanttChartElement.EMPTY_STRING_SET}"
                .focusedTaskId="${rowFocusedTaskId}"
                .isExporting="${this.isExporting}"
                .visibleStartX="${effectiveVisibleStartX}"
                .visibleEndX="${effectiveVisibleEndX}"
                .criticalPathTaskIds="${hasCriticalTask ? criticalPathState.taskIdArray : GanttChartElement.EMPTY_STRING_ARRAY}"
                .criticalPathTaskIdSet="${hasCriticalTask ? criticalPathState.taskIdSet : GanttChartElement.EMPTY_STRING_SET}"
                .taskFloatMap="${activeFloatMap}"
                .precomputedLaneResult="${rowLaneResult}"
                .gridScrollLeft="${this.currentGridScrollLeft}"
                .gridColumns="${effectiveCols}"
                .gridColumnLayout="${gridColumnLayout}"
                .columnDropTarget="${this.columnDropTarget}"
                .resolvedCellRange="${rowResolvedCellRange}"
                @task-update="${this.handleTaskUpdate}"
                @row-clicked="${this.handleRowClicked}"
                @row-header-contextmenu="${this.handleRowContextMenu}"
                @row-toggle-collapse="${this.handleRowToggleCollapse}"
                @row-dragstart="${this.handleRowDragStart}"
                @row-dragend="${this.handleRowDragEnd}"
                @row-cell-edit="${this.handleRowCellEdit}"
                @row-cell-pointerdown="${this.handleRowCellPointerDown}"
                @row-cell-pointerenter="${this.handleRowCellPointerEnter}"
                @bar-click="${this.handleBarClick}"
                @task-contextmenu="${this.handleBarContextMenu}"
              />
            `
          },
        )}

        <div style="height: ${paddingBottom}px; width: 1px;"></div>

        ${showGridFooter ? this.renderGridFooterRow(visibleGridCols, labelWidth, colors, footerHeight) : ''}

        ${this.marqueeSelection && this.marqueeSelection.active
          ? html`
              <div
                class="marquee-selection-box"
                style="
                  left: ${Math.min(this.marqueeSelection.startX, this.marqueeSelection.currentX)}px;
                  top: ${this.calendarHeight + Math.min(this.marqueeSelection.startY, this.marqueeSelection.currentY)}px;
                  width: ${Math.abs(this.marqueeSelection.currentX - this.marqueeSelection.startX)}px;
                  height: ${Math.abs(this.marqueeSelection.currentY - this.marqueeSelection.startY)}px;
                  ${this.option?.selection?.borderColor ? `border-color: ${this.option.selection.borderColor};` : ''}
                  ${this.option?.selection?.backgroundColor ? `background-color: ${this.option.selection.backgroundColor};` : ''}
                "
              ></div>
            `
          : ''}
      </div>

      ${this.option.showDragInfoOverlay !== false ? html` <div class="drag-info-overlay" part="drag-overlay"></div> ` : ''}
      ${!this.isExporting ? this.renderDependencyEditPopover() : ''}
      ${this.tooltip
        ? html`
            <div
              class="tooltip ${this.tooltip.visible ? 'visible' : ''} ${this.tooltip.below ? 'below' : ''} ${this.tooltip.interactive ? 'interactive' : ''}"
              part="tooltip"
              style="top: ${this.tooltip.below ? this.tooltip.barBottom : this.tooltip.y}px; left: ${this.tooltip.x}px;"
              @mouseenter="${this._tooltipController.handleTooltipMouseEnter}"
              @mouseleave="${this._tooltipController.handleTooltipMouseLeave}"
            />
          `
        : ''}
      ${!this.isExporting && this.option.minimap?.enabled === true
        ? html`
            <gantt-minimap
              exportparts="minimap"
              .rows="${displayRows}"
              .option="${currentOption}"
              .theme="${this.theme}"
              .scrollLeft="${this.currentScrollLeft}"
              .scrollTop="${this.currentScrollTop}"
              .viewportWidth="${Math.max(0, this.viewportWidth - labelWidth)}"
              .viewportHeight="${this.viewportHeight}"
              .contentWidth="${contentWidth}"
              .contentHeight="${totalHeight + this.calendarHeight}"
              .calendarHeight="${this.calendarHeight}"
              .rowHeaderWidth="${0}"
              .currentTime="${this.currentTime}"
              .progressLineItems="${progressLineItems}"
              .precomputedLayouts="${rowLayouts}"
              @minimap-scroll="${this.handleMinimapScroll}"
            ></gantt-minimap>
          `
        : ''}
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gantt-chart': GanttChartElement
  }
}
