# moguchart-core API Reference

[日本語](./API.ja.md)

moguchart-core is a Gantt chart Web Component built with Lit.

## Component

```html
<gantt-chart></gantt-chart>
```

## Properties

Properties that can be passed to the component.

| Property               | Type                                                      | Description                                                                                                                                        |
| :--------------------- | :-------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rows`                 | `GanttRow[]`                                              | Array of row data to display in the Gantt chart. Each row contains tasks.                                                                          |
| `option`               | `GanttChartOption`                                        | Options object for configuring chart appearance and behavior.                                                                                      |
| `theme`                | `'light' \| 'dark'`                                       | (Attribute) Specifies the theme. Serves as the base for CSS variable styling. If `option.theme` is specified, it takes precedence.                 |
| `selectedRowIds`       | `string[]`                                                | Array of row IDs to set as selected.                                                                                                               |
| `selectedTaskIds`      | `string[]`                                                | Array of task IDs to set as selected.                                                                                                              |
| `selectedDependency`   | `{ sourceTaskId: string; targetTaskId: string } \| null`  | Currently selected dependency line info, or `null` when deselected.                                                                                |
| `externalDraggingTask` | `GanttTask \| null`                                       | When dragging a task from outside the component, pass the task information here. This displays a preview (ghost) of the dragged task on the chart. |
| `canUndo`              | `boolean`                                                 | (Readonly) Indicates whether an undo operation can be performed.                                                                                   |
| `canRedo`              | `boolean`                                                 | (Readonly) Indicates whether a redo operation can be performed.                                                                                    |
| `historyManager`       | `IHistoryManager \| undefined`                            | (Readonly) Provides access to the internal history manager instance.                                                                               |
| `activeSemanticScale`  | `GanttSemanticZoomScale \| undefined`                     | (Readonly) Returns the active timeline scale (`'month' \| 'week' \| 'day' \| 'hour'`) when semantic zoom is enabled.                               |
| `effectiveSnapDuration`| `number`                                                  | (Readonly) Returns the effective snap interval (in minutes) accounting for monthly mode and semantic zoom auto-snapping.                           |

## Options (GanttChartOption)

Structure of the object passed to the `option` property.

```typescript
interface GanttChartOption {
  /** Bar (task) style settings */
  bar?: {
    height?: number // Bar height (px)
    margin?: number // Bar top/bottom margin (px)
    cornerRadius?: number // Bar corner radius (px)
    labelPosition?: GanttBarLabelPosition // Task label display position ('inside' | 'right' | 'left' | 'auto', default: 'inside')
    milestoneColor?: string // Default color for milestone tasks (type === 'milestone') (CSS color string, default: '#8b5cf6')
  }
  /** Row header settings */
  rowHeader?: {
    width?: number // Row header width (px)
    backgroundColor?: string // Row header background color
    resizable?: boolean // Enable width resizing (default: true)
    minWidth?: number // Minimum resizable width (default: 50)
    maxWidth?: number // Maximum resizable width (default: unlimited)
  }
  /** Calendar (timeline) settings */
  calendar: {
    start: Date // Display start date
    end: Date // Display end date
    pxPerDay: number // Width per day (px)
    pxPerMonth?: number // Width per month (px). When specified, each month is rendered at a fixed equal width.
    monthFormat?: string // Month display format (e.g., 'MMM YYYY')
    showRowBackground?: boolean // Whether to show row backgrounds
    isHoliday?: GanttHolidayChecker // Custom holiday checker (returning true or { name, color } marks the date as a holiday)
    showTime?: boolean // Whether to show time-unit grid
    showMonths?: boolean // Whether to show year/month headers
    showDays?: boolean // Whether to show date headers
    showCurrentTime?: boolean // Whether to show the current time line (default: false)
    showCurrentTimeBadge?: boolean // Whether to show the current time badge
    currentTimeUpdateInterval?: number // Current time line update interval (ms, default: 0 = no update)
    showWeeks?: boolean // Whether to show week number headers
    weekStartDay?: 0 | 1 | 2 | 3 | 4 | 5 | 6 // First day of the week (0=Sun ~ 6=Sat, default: 1=Mon)
    weekFormat?: (weekNumber: number, startDate: Date) => string // Custom week number format function
    weekTextAlign?: 'left' | 'center' | 'right' // Week cell text alignment (default: 'center')
    showQuarters?: boolean // Whether to show quarter (Q1–Q4) headers (default: false)
    quarterStartMonth?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 // Fiscal year start month (1=Jan ~ 12=Dec, e.g., 4=April fiscal year; default: 1)
    quarterFormat?: (quarter: 1 | 2 | 3 | 4, fiscalYear: number, startDate: Date) => string // Custom quarter label format function
    quarterTextAlign?: 'left' | 'center' | 'right' // Quarter cell text alignment (default: 'center')
    showMonthsRow?: boolean // Enable two-row month view (top=year, bottom=month)
    monthTextAlign?: 'left' | 'center' | 'right' // Month cell text alignment (default: 'center')
    milestones?: GanttChartMilestone[] // Array of milestones
    showCursorLine?: boolean // Whether to show a vertical line that follows the mouse cursor (default: false)
    cursorLineColor?: string // Color of the cursor tracking line (CSS color string; defaults to currentTimeLine color)
    calendarMode?: AutoScheduleCalendarMode // Chart-wide working-day calculation mode ('calendar' | 'weekends' | 'weekends-holidays', default: 'calendar')
    nonWorkingDays?: number[] // Non-working day-of-week indices (0=Sun, 1=Mon, ..., 6=Sat; default: [0, 6])
    preserveWorkingDaysOnDrag?: boolean // Whether dragging a task bar preserves its original working-day duration by stretching/shrinking its end date (default: false)
    virtualScrollX?: boolean // Whether to enable horizontal (X-axis) virtual scrolling for calendar headers and background grid (default: true)
    autoScrollOnDrag?: boolean // Whether to automatically scroll the viewport when dragging a task bar or dependency connector near viewport edges (default: true)
    autoExtend?: boolean | GanttCalendarAutoExtendOption // Whether to automatically extend the calendar range (start / end) when dragging near timeline boundaries (default: false)
  }
  /** Whether the chart is read-only */
  readOnly?: boolean
  /** Whether to show tooltips */
  showTooltip?: boolean // (default: true)
  /** Delay before showing tooltips (ms) */
  tooltipDelay?: number // (default: 500)
  /** Whether to show the drag info overlay */
  showDragInfoOverlay?: boolean // (default: true)
  /** Theme setting ('light', 'dark', 'system') */
  theme?: 'light' | 'dark' | 'system'
  /** Custom theme colors (for overriding specific colors) */
  customTheme?: Partial<ThemeColorPalette>
  /** Enable drag & drop row reordering */
  enableRowReordering?: boolean // (default: false)
  /** Whether to allow dragging tasks across different rows (default: true) */
  enableCrossRowMove?: boolean // (default: true)
  /** Snap interval for task dragging (in minutes). E.g., 60 snaps to 1-hour intervals. */
  snapDuration?: number // (default: 1440 = 1 day)
  /** Whether to show rows with visible: false */
  showHiddenRows?: boolean // (default: false)
  /** Font size scaling factor for the entire chart */
  fontScale?: number // (default: 1)
  /** Locale settings for internationalization (default: Japanese) */
  locale?: MoguchartLocale
  customRendering?: {
    /** Function to render bar content. Can return a string or Lit TemplateResult. */
    barContent?: (task: GanttTask) => string | unknown
    /** Function to render row header content. Can return a string or Lit TemplateResult. */
    rowHeaderContent?: (row: GanttRow) => string | unknown
    /** Function to render tooltip content. Can return a string or Lit TemplateResult. */
    tooltip?: (task: GanttTask) => string | unknown
    /** Function to render drag info overlay content. Can return a string or Lit TemplateResult. */
    dragInfo?: (task: GanttTask, newStart: Date, newEnd: Date, targetRow?: GanttRow) => string | unknown
    /** Function to render the top-left corner cell of the row header. Can return a string or Lit TemplateResult. */
    cornerContent?: () => string | unknown
    /** Function to render calendar quarter cells. Return an HTMLElement or HTML string. */
    calendarQuarterContent?: (context: CalendarQuarterCellContext) => string | unknown
    /** Function to render calendar month cells. Return an HTMLElement or HTML string. */
    calendarMonthContent?: (context: CalendarMonthCellContext) => string | unknown
    /** Function to render calendar day cells. Return an HTMLElement or HTML string. */
    calendarDayContent?: (context: CalendarDayCellContext) => string | unknown
    /** Function to render calendar week cells. Return an HTMLElement or HTML string. */
    calendarWeekContent?: (context: CalendarWeekCellContext) => string | unknown
    /** Function to render calendar hour cells. Return an HTMLElement or HTML string. */
    calendarHourContent?: (context: CalendarHourCellContext) => string | unknown
    /** Function to render Gantt chart background cells. Called for each day cell per row. Return an HTML string or TemplateResult. */
    chartBackground?: (context: ChartBackgroundCellContext) => string | unknown
    /** Function to render row header tooltip content. Called on mouse hover. Can return a string, HTMLElement, or Lit TemplateResult. */
    rowHeaderTooltip?: (row: GanttRow) => string | HTMLElement | unknown
  }
  /** Dependency line settings */
  dependency?: GanttChartOptionDependency
  /** Keyboard operation settings */
  keyboard?: {
    /** Whether to enable keyboard operations (default: true) */
    enabled?: boolean
    /** Task move amount per Shift+Arrow key press (in minutes). Uses snapDuration when omitted */
    moveStep?: number
  }
  /** Zoom feature settings */
  zoom?: GanttChartOptionZoom
  /** Overview Minimap configuration */
  minimap?: GanttChartOptionMinimap
  /** Progress management configuration */
  progress?: GanttChartOptionProgress
  /** Task selection and marquee rubberband selection settings */
  selection?: GanttChartOptionSelection
  /** WBS & hierarchical tree configuration */
  tree?: GanttChartOptionTree
  /** Baseline (plan vs actual) tracking configuration */
  baseline?: GanttChartOptionBaseline
  /** Task deadline (due-date marker) configuration */
  deadline?: GanttChartOptionDeadline
  /** Scheduling constraint (SNET / FNLT) drag guide & boundary clamping configuration */
  constraint?: GanttChartOptionConstraint
  /** Multi-column data grid configuration */
  grid?: GanttChartOptionGrid
  /** WBS-aware filtering & search configuration */
  filter?: GanttFilterConfig | null
  /** Operation history and Undo/Redo configuration */
  history?: GanttChartOptionHistory
  /** Touch device interaction optimization settings */
  touch?: GanttChartOptionTouch
  /** Interactive timeline task creation settings */
  taskCreation?: boolean | GanttChartOptionTaskCreation
  /** Progress line (Inazuma line) configuration */
  progressLine?: GanttChartOptionProgressLine
  /** Schedule float / slack (Total Float & Free Float) calculation and visualization settings */
  float?: GanttChartOptionFloat
  /** Extension plugins */
  plugins?: GanttPlugin[]
}
```

## Events

Custom events dispatched by the component.

| Event Name               | Detail (e.detail)                 | Description                                                                          |
| :----------------------- | :-------------------------------- | :----------------------------------------------------------------------------------- |
| `rows-change`            | `GanttRow[]`                      | Fired when row data changes due to reordering or task movement.                      |
| `row-toggle-collapse`    | `RowToggleCollapseEventDetail`    | Fired when a row's collapse/expand state is toggled.                                 |
| `row-reordered`          | `RowReorderEventDetail`           | Fired when rows are reordered via drag & drop.                                       |
| `row-selection-change`   | `RowSelectionChangeEventDetail`   | Fired when row selection changes via checkbox or header click.                       |
| `bar-selection-change`   | `BarSelectionChangeEventDetail`   | Fired when task bar selection changes.                                               |
| `bar-hover`              | `BarHoverEventDetail`             | Fired when a task bar is hovered over.                                               |
| `row-clicked`            | `RowClickedEventDetail`           | Fired when a row header is clicked.                                                  |
| `task-create`            | `TaskCreateEventDetail`           | Fired when a new task is created interactively on the timeline (`option.taskCreation`). |
| `task-update`            | `TaskUpdateEventDetail`           | Fired when a task is updated via drag & drop or resize.                              |
| `task-progress-change`   | `TaskProgressChangeEventDetail`   | Fired when progress drag editing is completed (or cancelled via Esc key).           |
| `task-deadline-change`   | `TaskDeadlineChangeEventDetail`   | Fired when deadline marker drag editing is completed (or cancelled via Esc key).    |
| `minimap-resize`         | `MinimapResizeEventDetail`        | Fired when the minimap is resized by user dragging.                                  |
| `minimap-move`           | `MinimapMoveEventDetail`          | Fired when the minimap is dragged/moved by user.                                     |
| `minimap-collapse`       | `MinimapCollapseEventDetail`      | Fired when the minimap is collapsed or expanded.                                     |
| `task-drop`              | `TaskDropEventDetail`             | Fired when an external element is dropped. Can be used for creating new tasks.       |
| `row-header-resize`      | `RowHeaderResizeEventDetail`      | Fired when the row header (or grid area) width is resized.                            |
| `column-resize`          | `ColumnResizeEventDetail`         | Fired when a multi-column grid column width is resized by dragging.                  |
| `column-reorder`         | `ColumnReorderEventDetail`        | Fired when a multi-column grid column is reordered via drag & drop.                  |
| `column-sort`            | `ColumnSortEventDetail`           | Fired when a multi-column grid column sort state changes or is cleared.              |
| `cell-selection-change`  | `CellSelectionChangeEventDetail`  | Fired when the multi-column grid cell selection range changes or is cleared.         |
| `cell-copy`              | `CellCopyEventDetail`             | Fired when the selected grid cell range is copied as TSV.                            |
| `cell-paste`             | `CellPasteEventDetail`            | Fired when TSV data is pasted into multi-column grid cells.                          |
| `cell-edit`              | `CellEditEventDetail`             | Fired when an inline cell edit in the multi-column grid is committed.                |
| `calendar-range-change`  | `CalendarRangeChangeEventDetail`  | Fired when the calendar display range is automatically extended during drag operations (`calendar.autoExtend`). |
| `filter-change`          | `FilterChangeEventDetail`         | Fired when row/task filtering configuration is applied, updated, or cleared.         |
| `row-header-click`       | `RowHeaderClickEventDetail`       | Fired when a row header is clicked.                                                  |
| `row-header-dblclick`    | `RowHeaderDblClickEventDetail`    | Fired when a row header is double-clicked.                                           |
| `row-header-contextmenu` | `RowHeaderContextMenuEventDetail` | Fired when a row header is right-clicked. Use for implementing custom context menus. |
| `task-dblclick`          | `TaskClickEventDetail`            | Fired when a task bar is double-clicked.                                             |
| `task-contextmenu`       | `TaskContextMenuEventDetail`      | Fired when a task bar is right-clicked. Use for implementing custom context menus.   |
| `chart-contextmenu`      | `ChartContextMenuEventDetail`     | Fired when the chart background (area without tasks) is right-clicked.               |
| `dependency-create`      | `DependencyCreateEventDetail`     | Fired when a dependency is created via drag & drop from a task bar connector.        |
| `dependency-click`       | `DependencyClickEventDetail`      | Fired when a dependency line is clicked, double-clicked, or right-clicked.           |
| `dependency-edit`        | `DependencyEditEventDetail`       | Fired when a dependency edit action is triggered (via on-line edit button or double-click; cancelable via `preventDefault()`). |
| `dependency-update`      | `DependencyUpdateEventDetail`     | Fired when a dependency's type or lag is updated via the built-in popover or `updateDependency()`. |
| `dependency-select`      | `DependencySelectEventDetail`     | Fired when a dependency line is selected or deselected.                              |
| `dependency-delete`      | `DependencyDeleteEventDetail`     | Fired when a dependency line is deleted (via Delete key, button, or method).         |
| `task-delete`            | `TaskDeleteEventDetail`           | Fired when Delete / Backspace key is pressed while tasks are selected.               |
| `zoom-change`            | `ZoomChangeEventDetail`           | Fired when the zoom level changes (via shortcut, wheel, or method call).             |
| `command`                | `CommandEventDetail`              | Fired when an edit command is executed and recorded in the history stack.            |
| `history-change`         | `HistoryChangeEventDetail`        | Fired when undo/redo availability or history stack state changes.                    |
| `marker-dblclick`        | `MarkerDblClickEventDetail`       | Fired when a marker is double-clicked.                                               |
| `marker-contextmenu`     | `MarkerContextMenuEventDetail`    | Fired when a marker is right-clicked. Use for implementing custom context menus.     |
| `time-range-click`       | `TimeRangeClickEventDetail`       | Fired when an `interactive: true` timeline Time Range label is clicked.              |
| `time-range-contextmenu` | `TimeRangeClickEventDetail`       | Fired when an `interactive: true` timeline Time Range label is right-clicked.        |
| `progress-line-point-click` | `ProgressLinePointClickEventDetail` | Fired when a progress line bend vertex marker is clicked.                          |

## Methods

Public methods that can be called on the component instance.

| Method                    | Signature                                                                                                   | Description                                                                                                                                                                                     |
| :------------------------ | :---------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `undo`                    | `() => Promise<boolean>`                                                                                    | Reverts the most recent user operation (Undo). Returns `true` on success.                                                                                                                       |
| `redo`                    | `() => Promise<boolean>`                                                                                    | Re-executes the most recently undone operation (Redo). Returns `true` on success.                                                                                                               |
| `clearHistory`            | `() => void`                                                                                                | Clears the entire operation history stack.                                                                                                                                                      |
| `recordCommand`           | `(command: GanttCommand) => void`                                                                           | Manually records a custom command to the history stack and dispatches the `command` event.                                                                                                      |
| `zoomToPercent`           | `(percent: number) => void`                                                                                 | Sets the zoom magnification percentage (e.g. `100` = 100%, clamped to `minPercent`..`maxPercent`). Synchronizes calendar width, row header, bar height, and font scale.                         |
| `zoomToPercentAtPoint`    | `(percent: number, clientX: number, anchorUnits?: number) => boolean`                                       | Zooms to the specified percentage while keeping the timeline point under `clientX` (e.g. cursor or pinch center) anchored in place. Returns `true` if zoom changed.                             |
| `zoomToScale`             | `(scale: number) => void`                                                                                   | Sets the zoom magnification scale factor (e.g. `1.0` = 100%, `0.75` = 75%).                                                                                                              |
| `zoomIn`                  | `(step?: number) => void`                                                                                   | Zooms in by one preset level or specified custom delta.                                                                                                                                         |
| `zoomOut`                 | `(step?: number) => void`                                                                                   | Zooms out by one preset level or specified custom delta.                                                                                                                                        |
| `getZoomPercent`          | `() => number`                                                                                              | Returns the current zoom percentage (e.g. `100`).                                                                                                                                               |
| `getZoomScale`            | `() => number`                                                                                              | Returns the current effective zoom scale factor (e.g. `1.0`).                                                                                                                                   |
| `zoomTo`                  | `(value: number) => void`                                                                                   | Sets the zoom to the specified pxPerDay (or pxPerMonth in monthly mode) (backward compatibility).                                                                                               |
| `zoomToFit`               | `() => void`                                                                                                | Automatically adjusts the zoom level so that all tasks fit within the visible area. Scrolls to the task start position.                                                                          |
| `resetZoom`               | `() => void`                                                                                                | Resets zoom back to 100% standard magnification.                                                                                                                                                |
| `triggerDependencyDelete` | `(sourceTaskId: string, targetTaskId: string) => boolean`                                                   | Programmatically deletes the dependency connection between two tasks, emitting `dependency-delete` and recording the undoable command.                                                         |
| `updateDependency`        | `(sourceTaskId: string, targetTaskId: string, updates: DependencyUpdateInput) => boolean`                   | Updates a dependency link's relationship `type` or `lag` / `lagDays`, emitting `dependency-update` and recording an undoable `'dependency-update'` command (with auto-scheduling cascade if enabled). |
| `openDependencyEditPopover`| `(sourceTaskId: string, targetTaskId: string) => boolean`                                                  | Programmatically opens the built-in dependency edit popover for the specified link.                                                                                                             |
| `closeDependencyEditPopover`| `() => void`                                                                                              | Closes the currently open built-in dependency edit popover.                                                                                                                                     |
| `clearDependencySelection`| `() => void`                                                                                                | Clears the currently selected dependency line and closes any open dependency edit popover.                                                                                                      |
| `autoSchedule`            | `(changedTaskIds?: string[], options?: AutoScheduleOptions) => string[]`                                    | Recalculates and cascades successor task dates in topological order based on dependency constraints and lag. Records an undoable command if changes occur and returns updated task IDs.         |
| `selectTask`              | `(taskId: string) => boolean`                                                                               | Selects the task with the specified ID. If the task is off-screen, it auto-scrolls to show it. Returns `true` if the task was found, `false` otherwise.                                         |
| `clearSelection`          | `() => void`                                                                                                | Clears all active selections across task bars, rows, dependency lines, and grid cells.                                                                                                          |
| `use`                     | `<TConfig = any>(plugin: GanttPlugin<TConfig>, config?: TConfig) => this`                                   | Registers and initializes an extension plugin (such as the export plugin). Chainable.                                                                                                           |
| `hitTest`                 | `(clientX: number, clientY: number) => { rowId: string; date: Date } \| null`                               | Returns the corresponding Gantt chart row ID and date from client coordinates (pixel position on screen). Returns `null` if the coordinates are outside the chart area.                         |
| `exportImage`             | `(format: 'png' \| 'pdf' = 'png', options?: ExportImageOptions) => Promise<string \| Blob>`                 | Exports the entire Gantt chart as an image or PDF (**requires `@mogura/moguchart-plugin-export`**). Returns a Data URL (string) for PNG, or a Blob for PDF. If `options.download: true` is specified, it automatically starts the file download. |
| `exportExcel`             | `(options?: ExportExcelOptions) => Promise<void>`                                                           | Exports the Gantt chart into a styled Excel (`.xlsx`) file (**requires `@mogura/moguchart-plugin-excel`**). Supports multi-language output (`ja`, `en`, `zh`, custom locales) and auto-download. |
| `getRowPositions`         | `() => { top: number; height: number; bottom: number }[]`                                                   | Returns Y-coordinate layout information for each row (relative to the top of the row area, excluding the calendar header). Useful for calculating split positions during export.                 |
| `toggleRowCollapse`       | `(rowId: string, collapsed?: boolean) => boolean`                                                           | Toggles or sets the collapse/expand state for a specified row (forces state if `collapsed` is provided). Returns `true` if the state changed, or `false` if the row does not exist.             |
| `collapseAll`             | `() => void`                                                                                                | Collapses all parent rows with children in a single operation.                                                                                                                                   |
| `expandAll`               | `() => void`                                                                                                | Expands all rows in a single operation.                                                                                                                                                          |
| `setFilter`               | `(filter: GanttFilterConfig \| null) => GanttFilterResult`                                                  | Applies (or clears when `null`) WBS-aware row/task filtering and returns the computed `GanttFilterResult` (dispatches `filter-change`).                                                         |
| `clearFilter`             | `() => GanttFilterResult`                                                                                   | Clears the active filter and returns the reset `GanttFilterResult`.                                                                                                                             |
| `getFilter`               | `() => GanttFilterConfig \| null`                                                                           | Returns the currently active filter configuration, or `null` if none.                                                                                                                           |
| `getFilterResult`         | `() => GanttFilterResult`                                                                                   | Returns the latest filter evaluation result (`matchedRowIds`, `visibleRowIds`, counts, etc.).                                                                                                    |
| `resetScroll`             | `() => void`                                                                                                | Resets the Gantt chart scroll position to the top-left (0, 0).                                                                                                                                   |
| `scrollToPosition`        | `(options: { left?: number; top?: number; behavior?: ScrollBehavior }) => void`                             | Scrolls to the specified coordinates (left, top).                                                                                                                                                |
| `scrollToTask`            | `(taskId: string) => void`                                                                                  | Smoothly scrolls the chart to ensure the specified task is visible within the viewport (centered vertically, and adjusted horizontally with row header width and margin).                       |
| `startCellEdit`           | `(rowId: string, columnId: string) => boolean`                                                              | Programmatically starts inline editing for the specified grid cell. Returns `true` if editing started.                                                                                          |
| `commitCellEdit`          | `(overrideValue?: any, navigationDirection?: GridCellNavigationDirection) => boolean`                       | Commits and closes the currently active inline cell edit. When `navigationDirection` (`'next' \| 'prev' \| 'down' \| 'up'`) is passed, automatically advances to the adjacent editable cell.    |
| `cancelCellEdit`          | `() => void`                                                                                                | Cancels the currently active inline cell edit without saving changes.                                                                                                                           |
| `navigateCellEdit`        | `(fromRowId: string, fromColumnId: string, direction: GridCellNavigationDirection) => boolean`              | Finds the next editable cell from `(fromRowId, fromColumnId)` in `direction` (`'next' \| 'prev' \| 'down' \| 'up'`) and opens its inline editor. Returns `true` if a target cell was activated. |
| `sortByColumn`            | `(columnId: string \| null, direction?: GridSortDirection \| null) => void`                                 | Sorts the multi-column grid hierarchically by `columnId` (or clears sorting when `null`). Cycles `asc` → `desc` → `none` when `direction` is omitted.                                           |
| `getSortState`            | `() => GridSortState \| null`                                                                               | Returns the current grid sort state.                                                                                                                                                            |
| `selectGridCells`         | `(range: GridCellRange \| null) => void`                                                                    | Programmatically selects a grid cell range (or clears selection when `null`).                                                                                                                   |
| `getSelectedGridCells`    | `() => GridCellRange \| null`                                                                               | Returns the currently selected grid cell range.                                                                                                                                                 |
| `moveGridCellSelection`   | `(dRow: number, dCol: number, extendRange: boolean, wrapRow?: boolean) => boolean`                          | Moves (or extends when `extendRange: true`) the active grid cell selection by row/column deltas.                                                                                                |
| `getTaskFloats`           | `() => ScheduleFloatResult`                                                                                 | Returns the cached CPM forward/backward pass result containing Total Float and Free Float for all evaluated tasks.                                                                              |
| `getTaskFloat`            | `(taskId: string) => TaskFloatInfo \| null`                                                                 | Returns the computed `TaskFloatInfo` for a specific task ID, or `null` if unavailable.                                                                                                          |
| `getProgressLineReport`   | `(lineId?: string) => ProgressLineReport \| null`                                                           | Returns the computed progress line vertices and delay/ahead summary for the specified series (defaults to the first series).                                                                    |
| `getProgressLineReports`  | `() => ProgressLineReport[]`                                                                                | Returns computed progress line reports for all configured series.                                                                                                                               |
| `copySelectedCellsToTsv`  | `() => string`                                                                                              | Converts the currently selected grid cell range into a TSV string (also dispatching `cell-copy`).                                                                                               |
| `pasteTsvToCells`         | `(tsv: string, targetRowId?: string, targetColumnId?: string) => number`                                    | Pastes a TSV string starting at the target cell (or current selection start) and returns the number of updated cells (recorded in Undo/Redo history).                                           |

### Usage Examples

#### selectTask

```javascript
const chart = document.querySelector('gantt-chart')

// Select a task and scroll to its position
const success = chart.selectTask('task-1')

if (!success) {
  console.warn('Specified task not found')
}
```

> **Note:** Calling `selectTask` also fires the `bar-selection-change` event.

#### hitTest

```javascript
const chart = document.querySelector('gantt-chart')

// Get the row and date from mouse coordinates on the Gantt chart
document.addEventListener('mousemove', (e) => {
  const result = chart.hitTest(e.clientX, e.clientY)
  if (result) {
    console.log(`Row: ${result.rowId}, Date: ${result.date}`)
  }
})
```

> **Note:** `hitTest` calculates the accurate date by considering scroll position and calendar settings. It's useful for implementing operations based on mouse position, such as paste via keyboard shortcuts.

#### use (Plugin Registration)

```javascript
import { ExportPlugin } from '@mogura/moguchart-plugin-export'

const chart = document.querySelector('gantt-chart')

// Register the export plugin
chart.use(new ExportPlugin())

// Chaining is supported
chart.use(new ExportPlugin()).use(anotherPlugin)
```

> **Note:** Plugins can also be registered declaratively via `option.plugins = [new ExportPlugin()]`.

#### exportImage

> **Note:** Calling `exportImage` requires installing and registering `@mogura/moguchart-plugin-export` (via `chart.use(new ExportPlugin())` or `option.plugins = [new ExportPlugin()]`).

```javascript
import { ExportPlugin } from '@mogura/moguchart-plugin-export'

const chart = document.querySelector('gantt-chart')
chart.use(new ExportPlugin())

// Get PNG data URL
const pngDataUrl = await chart.exportImage('png')

// Download as PDF
await chart.exportImage('pdf', {
  filename: 'my-gantt', // Default: 'gantt-chart'
  download: true, // Starts file download if true
})

// Embed PNG in an img tag
const img = document.createElement('img')
img.src = await chart.exportImage('png')
document.body.appendChild(img)
```

**ExportImageOptions**

```typescript
interface ExportImageOptions {
  /** Filename for download (without extension). Default: 'gantt-chart' */
  filename?: string
  /** If true, automatically starts file download. Default: false */
  download?: boolean
  /** Scale factor for PNG export (higher resolution). Default: 2 */
  scale?: number
  /** Splits the image vertically at the specified pixel height and inserts a calendar (header) at each split position. Unspecified means no split. */
  splitHeight?: number
}
```

> **Note:** `exportImage` exports the entire chart (all scrollable area) regardless of current scroll position. Shadow DOM styles are automatically collected. However, external fonts or images might not render correctly if they are cross-origin.

#### exportExcel

> **Note:** Calling `exportExcel` requires installing and registering `@mogura/moguchart-plugin-excel` (via `chart.use(excelPlugin())` or `option.plugins = [excelPlugin()]`).

```javascript
import { excelPlugin } from '@mogura/moguchart-plugin-excel'

const chart = document.querySelector('gantt-chart')
chart.use(excelPlugin({
  themeColor: '#3B82F6',
  defaultFilename: 'project-schedule.xlsx',
}))

// Export with default settings
await chart.exportExcel()

// Export specifying English locale and filename
await chart.exportExcel({
  locale: 'en',
  filename: 'project-schedule.xlsx',
})
```

Or dynamically load the plugin on-demand via Dynamic Import:

```javascript
const { exportExcel } = await import('@mogura/moguchart-plugin-excel')
await exportExcel(chart, { filename: 'schedule.xlsx', locale: 'en' })
```

#### zoomTo / zoomToFit / resetZoom

```javascript
const chart = document.querySelector('gantt-chart')

// Enable zoom (requires option configuration)
chart.option = {
  ...chart.option,
  zoom: { enabled: true, min: 5, max: 200, step: 1.2 }
}

// Zoom to a specific pxPerDay
chart.zoomTo(100)

// Auto-fit all tasks into the viewport
chart.zoomToFit()

// Reset to original scale
chart.resetZoom()

// Listen for zoom change events
chart.addEventListener('zoom-change', (e) => {
  console.log(`pxPerDay: ${e.detail.pxPerDay}`)
  // Optionally sync option.calendar.pxPerDay
})
```

> **Note:** Zoom can also be controlled via `Ctrl+mouse wheel` (Mac: `Cmd+wheel`). During zoom, the scroll position is automatically adjusted to keep the date under the cursor in place. Setting `option` to a new object resets the zoom.

#### toggleRowCollapse / collapseAll / expandAll

```javascript
const chart = document.querySelector('gantt-chart')

// Toggle collapse state for a specific row
chart.toggleRowCollapse('row-1')

// Explicitly collapse or expand
chart.toggleRowCollapse('row-1', true) // Collapse
chart.toggleRowCollapse('row-1', false) // Expand

// Batch operations
chart.collapseAll() // Collapse all parent rows with children
chart.expandAll() // Expand all rows

// Listen for collapse toggle events
chart.addEventListener('row-toggle-collapse', (e) => {
  const { rowId, collapsed, row } = e.detail
  console.log(`Row ${row.name} (${rowId}) was ${collapsed ? 'collapsed' : 'expanded'}`)
})
```

#### resetScroll / scrollToPosition

```javascript
const chart = document.querySelector('gantt-chart')

// Reset scroll position to top-left (0, 0)
chart.resetScroll()

// Scroll to arbitrary position
chart.scrollToPosition({ left: 300, top: 100, behavior: 'smooth' })
```

#### scrollToTask

Smoothly scrolls the Gantt chart container to make the specified task visible within the viewport if it is currently outside view.
Vertically, the task is centered within the container viewport. Horizontally, scrolling accounts for row header width and an extra 40px margin so the task's start position is clearly visible (axes already in view are not scrolled).

```javascript
const chart = document.querySelector('gantt-chart')

// Smoothly scroll to the task with ID 'task-102'
chart.scrollToTask('task-102')
```

## Type Definitions

Key type definitions used in event details and other interfaces.

### GanttRow

```typescript
interface GanttRow {
  id: string // Unique row ID
  name: string // Label displayed in the row header
  tasks: GanttTask[] // Array of tasks in this row
  markers?: GanttMarker[] // Array of markers displayed in this row
  selectedMarkerId?: string // Currently selected (editing) marker ID
  visible?: boolean // Whether to show the row (default: true)
  parentId?: string | null // Parent row ID (null or undefined for root-level rows)
  collapsed?: boolean // Whether row is collapsed (hides all descendant rows when true)
  isSummary?: boolean // Whether this is a summary (group) row
  summaryColor?: string // Custom color for summary task bar (CSS color string). Falls back to option.tree.summaryColor or default
  wbsCode?: string // WBS code (e.g., "1.2.1")
}
```

### GanttTask / GanttDependencyLink

```typescript
type DependencyType = 'FS' | 'SS' | 'FF' | 'SF'

interface GanttDependencyLink {
  taskId: string // Predecessor (source) task ID
  type?: DependencyType // Dependency type ('FS' | 'SS' | 'FF' | 'SF', default: 'FS')
  lag?: number // Lag (delay) or lead (negative) duration in minutes (default: 0)
}

type GanttDependency = string | GanttDependencyLink

type AutoScheduleMode = 'push-only' | 'strict'

/**
 * Working-day (holiday exclusion) calculation mode
 * - 'calendar': Treat all calendar days (including weekends & holidays) as working days (default)
 * - 'weekends': Exclude non-working days of the week (nonWorkingDays, default: Sat/Sun [0, 6]) as non-working days
 * - 'weekends-holidays': Exclude non-working days of the week and custom holidays (via isHoliday) as non-working days
 */
type AutoScheduleCalendarMode = 'calendar' | 'weekends' | 'weekends-holidays'

/**
 * Task bar label (task name) display position
 * - 'inside': Render inside the bar (default for normal tasks)
 * - 'right': Render outside to the right of the bar (default for milestone tasks)
 * - 'left': Render outside to the left of the bar
 * - 'auto': Render outside to the right automatically only when the bar is too narrow to fit the text
 */
type GanttBarLabelPosition = 'inside' | 'right' | 'left' | 'auto'

interface GanttHolidayMeta {
  /** Optional holiday name / label */
  name?: string
  /** Optional per-holiday custom background color on calendar & row backgrounds (falls back to theme.holiday color) */
  color?: string
}

type GanttHolidayResult = boolean | GanttHolidayMeta | null | undefined

type GanttHolidayChecker = (date: Date) => GanttHolidayResult

interface AutoScheduleOptions {
  /** Scheduling constraint mode (default: 'push-only') */
  mode?: AutoScheduleMode
  /** Whether to exclude tasks with movable === 'none' or 'y' from automatic movement (default: true) */
  respectMovable?: boolean
  /** Working-day / non-working-day calculation mode (default: 'calendar') */
  calendarMode?: AutoScheduleCalendarMode
  /** Holiday checker function used when calendarMode === 'weekends-holidays' */
  isHoliday?: GanttHolidayChecker
  /** Non-working day-of-week indices (0=Sun, 1=Mon, ..., 6=Sat; default: [0, 6]) */
  nonWorkingDays?: number[]
}

interface AutoScheduleResult {
  /** Updated rows array (same reference as input if no tasks changed) */
  rows: GanttRow[]
  /** Array of task IDs whose schedules were updated */
  updatedTaskIds: string[]
  /** Whether one or more tasks were updated */
  hasChanges: boolean
}

type TaskConstraintType = 'SNET' | 'FNLT' // 'SNET': Start No Earlier Than, 'FNLT': Finish No Later Than

interface GanttTask {
  id: string // Unique task ID
  name?: string // Task display name
  start: Date // Start date/time
  end: Date // End date/time
  type?: 'task' | 'summary' | 'milestone' // Task kind ('task': normal, 'summary': parent aggregate bar, 'milestone': diamond milestone)
  style?: string // Custom bar style (CSS string)
  labelStyle?: string // Custom bar label style (CSS string)
  labelPosition?: GanttBarLabelPosition // Bar label display position (falls back to option.bar.labelPosition, or 'right' for milestones)
  pattern?: GanttTaskPattern // Bar fill pattern
  dependencies?: GanttDependency[] // Predecessor task IDs or GanttDependencyLink objects
  movable?: 'both' | 'x' | 'y' | 'none' // Movement permission ('both': both axes, 'x': horizontal only, 'y': vertical only, 'none': disabled)
  resizable?: boolean // Whether resizing is allowed (defaults to movable setting when unset)
  progress?: number // Progress percentage (0 - 100)
  progressColor?: string // Custom progress bar color (CSS color string)
  progressStyle?: string // Custom progress bar CSS style string
  progressResizable?: boolean // Whether progress drag editing is enabled for this task
  baseline?: GanttTaskBaseline // Original planned schedule (baseline)
  deadline?: Date // Task due-date / deadline timestamp
  constraintType?: TaskConstraintType // Auto-scheduling constraint type ('SNET' | 'FNLT')
  constraintDate?: Date // Reference timestamp for the scheduling constraint
}
```

### GanttTaskBaseline

```typescript
interface GanttTaskBaseline {
  start: Date // Planned start date/time
  end: Date // Planned end date/time
  progress?: number // Planned progress (0 - 100, optional)
  style?: string // Custom baseline bar CSS style string
  color?: string // Custom baseline bar color (CSS color string)
  name?: string // Baseline name or note
}
```

### GanttTaskPattern

```typescript
interface GanttTaskPattern {
  // Pattern type
  // Available values: 'diagonal-stripe' | 'diagonal-stripe-thin' | 'diagonal-stripe-thick' | 'diagonal-stripe-reverse' | 'vertical-stripe' | 'horizontal-stripe' | 'checkerboard' | 'dots' | 'dots-dense' | 'triangle' | 'circle' | 'grid' | 'diagonal-grid'
  type: BarPattern
  color?: string // Pattern color
}
```

### GanttChartOptionCustomRendering

Type definition for the object passed to `option.customRendering`.

```typescript
interface GanttChartOptionCustomRendering {
  /** Function to render bar content. Can return a string or Lit TemplateResult. */
  barContent?: (task: GanttTask) => string | unknown
  /** Function to render row header content. Can return a string or Lit TemplateResult. */
  rowHeaderContent?: (row: GanttRow) => string | unknown
  /** Function to render tooltip content. Can return a string or Lit TemplateResult. */
  tooltip?: (task: GanttTask) => string | unknown
  /** Function to render drag info overlay content. Can return a string or Lit TemplateResult. */
  dragInfo?: (task: GanttTask, newStart: Date, newEnd: Date, targetRow?: GanttRow) => string | unknown
  /** Function to render the top-left corner cell of the row header. Can return a string or Lit TemplateResult (when `option.grid` is enabled, renders in a 2-tier layout with `cornerContent` in the upper row and grid column headers in the lower row). */
  cornerContent?: () => string | unknown
  /** Function to render calendar quarter cells. Return an HTMLElement or HTML string. */
  calendarQuarterContent?: (context: CalendarQuarterCellContext) => string | unknown
  /** Function to render calendar month cells. Return an HTMLElement or HTML string. */
  calendarMonthContent?: (context: CalendarMonthCellContext) => string | unknown
  /** Function to render calendar day cells. Return an HTMLElement or HTML string. */
  calendarDayContent?: (context: CalendarDayCellContext) => string | unknown
  /** Function to render calendar week cells. Return an HTMLElement or HTML string. */
  calendarWeekContent?: (context: CalendarWeekCellContext) => string | unknown
  /** Function to render calendar hour cells. Return an HTMLElement or HTML string. */
  calendarHourContent?: (context: CalendarHourCellContext) => string | unknown
  /** Function to render Gantt chart background cells. Called for each day cell per row. Return an HTML string or TemplateResult. */
  chartBackground?: (context: ChartBackgroundCellContext) => string | unknown
  /** Function to render row header tooltip content. Called on mouse hover. Can return a string, HTMLElement, or Lit TemplateResult. */
  rowHeaderTooltip?: (row: GanttRow) => string | HTMLElement | unknown
}
```

### CalendarQuarterCellContext

Context passed when custom rendering calendar quarter cells.

```typescript
interface CalendarQuarterCellContext {
  quarter: 1 | 2 | 3 | 4 // Quarter number (1–4)
  fiscalYear: number // Fiscal year
  startDate: Date // Start date of this quarter segment
  width: number // Cell width (px)
  defaultLabel: string // Default label text (e.g., "Q1" or "2026 Q1")
}
```

### CalendarMonthCellContext

Context passed when custom rendering calendar month cells.

```typescript
interface CalendarMonthCellContext {
  year: number // Year
  month: number // Month (0-11)
  width: number // Cell width (px)
  defaultLabel: string // Default label text
}
```

### CalendarDayCellContext

Context passed when custom rendering calendar day cells.

```typescript
interface CalendarDayCellContext {
  date: Date // Date
  width: number // Cell width (px)
  isSaturday: boolean // Whether it is Saturday
  isSunday: boolean // Whether it is Sunday
  isHoliday: boolean // Whether it is a holiday
  defaultLabel: string // Default label text
}
```

### CalendarWeekCellContext

Context passed when custom rendering calendar week cells.

```typescript
interface CalendarWeekCellContext {
  weekNumber: number // Week number
  startDate: Date // Start date of the week
  width: number // Cell width (px)
  defaultLabel: string // Default label text
}
```

### CalendarHourCellContext

Context passed when custom rendering calendar hour cells.

```typescript
interface CalendarHourCellContext {
  hour: number // Hour (0-23)
  width: number // Cell width (px)
  date: Date // Corresponding date
}
```

### ChartBackgroundCellContext

Context passed when custom rendering Gantt chart background cells. Called for each day cell in each row.

```typescript
interface ChartBackgroundCellContext {
  date: Date // Date
  width: number // Cell width (px)
  height: number // Cell height (px)
  rowId: string // Row ID
  isSaturday: boolean // Whether it is Saturday
  isSunday: boolean // Whether it is Sunday
  isHoliday: boolean // Whether it is a holiday
  defaultColor: string // Default background color
  index: number // Column index (0-based)
}
```

#### cornerContent Usage Example

```javascript
const option = {
  customRendering: {
    // Example: placing a custom button in the top-left corner cell of the row header
    cornerContent: () => {
      const btn = document.createElement('button')
      btn.textContent = 'Filter'
      btn.style.cssText = 'border: none; background: transparent; cursor: pointer; padding: 4px 8px;'
      btn.addEventListener('click', () => {
        console.log('Filter button clicked')
      })
      return btn
    },
    // Custom bar rendering
    barContent: (task) => {
      const div = document.createElement('div')
      div.style.padding = '2px 8px'
      div.textContent = task.name || ''
      return div
    },
  },
}
```

#### Calendar Custom Rendering Usage Example

```javascript
const option = {
  customRendering: {
    // Add an icon to month cells
    calendarMonthContent: (ctx) => {
      const el = document.createElement('div')
      el.style.display = 'flex'
      el.style.alignItems = 'center'
      el.style.gap = '4px'
      el.innerHTML = `<span>📅</span><span>${ctx.defaultLabel}</span>`
      return el
    },

    // Make holidays and Sundays red in day cells
    calendarDayContent: (ctx) => {
      const el = document.createElement('div')
      if (ctx.isSunday || ctx.isHoliday) {
        el.style.color = 'red'
        el.style.fontWeight = 'bold'
      }
      el.textContent = ctx.defaultLabel
      return el
    },

    // Custom week cell format
    calendarWeekContent: (ctx) => {
      return `<strong>Week ${ctx.weekNumber}</strong>`
    },

    // Custom hour cell format
    calendarHourContent: (ctx) => {
      return `${String(ctx.hour).padStart(2, '0')}:00`
    },
  },
}
```

#### chartBackground (Chart Background) Usage Example

```javascript
const option = {
  customRendering: {
    // Show stripe pattern on even days, icons on weekends
    chartBackground: (ctx) => {
      const isEvenDay = ctx.date.getDate() % 2 === 0
      const stripeStyle = isEvenDay
        ? 'background: repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(128,128,128,0.08) 3px, rgba(128,128,128,0.08) 6px);'
        : ''
      const icon = ctx.isSunday || ctx.isHoliday ? '🔴' : ctx.isSaturday ? '🔵' : ''
      return html`
        <div
          style="width: 100%; height: 100%; ${stripeStyle} display: flex; align-items: flex-end; justify-content: center; padding-bottom: 2px;"
        >
          ${icon ? html`<span style="font-size: 8px; opacity: 0.6;">${icon}</span>` : ''}
        </div>
      `
    },
  },
}
```

> **Note:** `chartBackground` renders as an overlay on top of the default background colors (weekend/holiday color coding). The default background color can be accessed via the `defaultColor` property. You can also use `rowId` to display different backgrounds per row.

> **Note:** Custom rendering functions can return an `HTMLElement` or an HTML string. HTMLElements are appended directly to the DOM, while strings are set as `innerHTML`. When a custom rendering function is set, the default text content is hidden.

#### rowHeaderTooltip Usage Example

Display a tooltip when hovering over a row header. Setting a function on `customRendering.rowHeaderTooltip` will show a tooltip with a delay (shares the `tooltipDelay` setting).

```javascript
const option = {
  customRendering: {
    // Return a string
    rowHeaderTooltip: (row) => {
      return `${row.name} (Tasks: ${row.tasks.length})`
    },
  },
}
```

```javascript
const option = {
  customRendering: {
    // Return an HTMLElement (rich tooltip)
    rowHeaderTooltip: (row) => {
      const container = document.createElement('div')
      container.style.maxWidth = '300px'

      const title = document.createElement('div')
      title.style.fontWeight = 'bold'
      title.textContent = row.name
      container.appendChild(title)

      const info = document.createElement('div')
      info.style.fontSize = '11px'
      info.style.marginTop = '4px'
      info.textContent = `Tasks: ${row.tasks.length}`
      container.appendChild(info)

      return container
    },
  },
}
```

> **Note:** If `rowHeaderTooltip` returns `null` or `undefined`, no tooltip is displayed. The display delay shares `option.tooltipDelay` (default: 500ms). The tooltip appears to the right of the row header, with automatic repositioning at screen edges.

### GanttChartMilestone

```typescript
interface GanttChartMilestone {
  id: string // Unique milestone ID
  name: string // Milestone display name
  start: Date // Milestone date/time
  color: string // Milestone color (CSS color string)
  width?: number // Line width (px, default: 2)
  style?: string // Custom style (CSS string)
}
```

### MarkerType

```typescript
type MarkerType = 'triangle-up' | 'triangle-down' | 'triangle-left' | 'triangle-right' | 'diamond' | 'square'
```

### MarkerFontSize

```typescript
type MarkerFontSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
```

| Value | Font Size       |
| :---- | :-------------- |
| `xs`  | 8px (extra small) |
| `sm`  | 10px (small)    |
| `md`  | 12px (medium)   |
| `lg`  | 14px (large)    |
| `xl`  | 18px (extra large) |

### AnchorType

```typescript
type AnchorType = 'start' | 'end' | 'center'
```

### GanttMarker

```typescript
interface GanttMarker {
  id: string // Unique marker ID
  name?: string // Marker display name (text displayed next to or below the icon)
  date: Date // Marker date/time
  anchor?: AnchorType // Anchor position ('start': date is marker's left edge, 'end': date is marker's right edge, 'center': date is marker's center + label below, unset: center)
  type: MarkerType // Marker shape
  color?: string // Marker color (CSS color string)
  fontSize?: MarkerFontSize // Marker label font size (default: 'sm' = 10px)
  style?: string // Custom marker style (CSS string)
}
```

### RowReorderEventDetail

```typescript
interface RowReorderEventDetail {
  sourceId: string // Source row ID (single selection)
  sourceIds?: string[] // Source row IDs (multi-selection)
  targetId: string // Drop target row ID
  position?: 'top' | 'bottom' // Position relative to the target
  rows: GanttRow[] // New row data array after reordering
}
```

### RowToggleCollapseEventDetail

```typescript
interface RowToggleCollapseEventDetail {
  rowId: string // Target row ID
  collapsed: boolean // New collapse state (true: collapsed, false: expanded)
  row: GanttRow // Target row data
}
```

### TaskUpdateEventDetail

```typescript
interface TaskUpdateEventDetail extends GanttTask {
  dx?: number // Horizontal movement amount (px)
  dy: number // Vertical movement amount (px)
  isDragging: boolean // Whether currently dragging
  targetRowId?: string // Target row ID (for cross-row moves)
  x?: number // Mouse X coordinate (during drag only)
  y?: number // Mouse Y coordinate (during drag only)
  barX?: number // Task bar center X coordinate (during drag only)
  barTop?: number // Task bar top edge Y coordinate (during drag only)
  barBottom?: number // Task bar bottom edge Y coordinate (during drag only)
  mode: GanttTaskMoveMode // Move mode ('move' | 'copy')
  selectedTaskIds?: string[] // Target task IDs for multi-selection drag
  isOutside?: boolean // Whether the cursor is outside the Gantt chart area
  isCancel?: boolean // Whether the drag operation was canceled
}
```

### TaskProgressChangeEventDetail

Fired with the `task-progress-change` event when a progress drag edit finishes (or is cancelled via Esc key).

```typescript
interface TaskProgressChangeEventDetail {
  task: GanttTask // Target task data
  progress: number // New progress percentage (0 - 100)
  originalProgress?: number // Progress percentage before change
  cancelled?: boolean // Whether the operation was cancelled (e.g. via Esc key)
}
```

### TaskDropEventDetail

```typescript
interface TaskDropEventDetail {
  task: GanttTask // Original data of the dropped task
  dropDate: Date // Date corresponding to the drop position
  targetRowId: string // Target row ID
}
```

### RowHeaderResizeEventDetail

```typescript
interface RowHeaderResizeEventDetail {
  width: number // New width after resizing
}
```

### TaskClickEventDetail

```typescript
interface TaskClickEventDetail {
  task: GanttTask // Clicked task data
  event: MouseEvent // Original click event
}
```

### TaskContextMenuEventDetail

```typescript
interface TaskContextMenuEventDetail {
  task: GanttTask // Target task data
  event: MouseEvent // Original context menu event (use for coordinates, etc.)
}
```

### RowSelectionChangeEventDetail

```typescript
interface RowSelectionChangeEventDetail {
  selectedIds: string[] // Array of all currently selected row IDs
}
```

### BarSelectionChangeEventDetail

```typescript
interface BarSelectionChangeEventDetail {
  selectedIds: string[] // Array of all currently selected task IDs
}
```

### BarHoverEventDetail

```typescript
interface BarHoverEventDetail {
  task: GanttTask // Target task data
  x: number // Mouse X coordinate
  y: number // Mouse Y coordinate (bar top edge)
  barBottom: number // Bar bottom edge Y coordinate
}
```

### RowClickedEventDetail

```typescript
// Detail for the row-clicked event (fired from gantt-row)
interface RowClickedEventDetail {
  rowId: string // Clicked row ID
  event: MouseEvent // Original click event
}
```

### RowHeaderClickEventDetail

```typescript
interface RowHeaderClickEventDetail {
  rowId: string // Clicked row ID
  row: GanttRow // Clicked row data
  event: MouseEvent // Original click event
  target: HTMLElement // Clicked header element
}
```

### RowHeaderDblClickEventDetail

```typescript
interface RowHeaderDblClickEventDetail {
  rowId: string // Double-clicked row ID
  row: GanttRow // Double-clicked row data
  event: MouseEvent // Original double-click event
  target: HTMLElement // Double-clicked row header element (.row-header)
  contentTarget?: HTMLElement // Row name content element (excluding indent spacers and toggle icons: .row-header-content)
}
```

> **Tip:** When positioning an inline rename input (`<input>`) or floating popover over the row name, refer to `detail.contentTarget.getBoundingClientRect()` to accurately align with the text content regardless of tree indentation width or toggle buttons.


### RowHeaderContextMenuEventDetail

```typescript
interface RowHeaderContextMenuEventDetail {
  rowId: string // Right-clicked row ID
  row: GanttRow // Right-clicked row data
  event: MouseEvent // Original context menu event
  target: HTMLElement // Right-clicked header element
}
```

### ChartContextMenuEventDetail

```typescript
interface ChartContextMenuEventDetail {
  event: MouseEvent // Original context menu event
  date: Date // Date corresponding to the clicked position
  rowId: string // Clicked row ID
}
```

### ThemeColorPalette

Key definitions used for customizing theme colors.

```typescript
interface ThemeColorPalette {
  bg: string // Background color
  text: string // Text color
  border: string // Border color
  gridLine: string // Grid line color
  subGridLine: string // Sub-grid line color (snap units, etc.)
  monthGridLine?: string // Monthly vertical grid line color (optional)
  yearGridLine?: string // Yearly vertical grid line color (optional)
  showTimeDateLine?: string // Date separator line color in time-unit mode (optional). Falls back to monthGridLine → border when unset
  dragTarget: string // Drag target background color
  tooltipBg: string // Tooltip background color
  tooltipText: string // Tooltip text color
  dragOverlayBg: string // Drag overlay background color
  dragOverlayText: string // Drag overlay text color
  dragOverlaySubText: string // Drag overlay sub-text color
  dragOverlayDivider: string // Drag overlay divider color
  dependencyLine: string // Dependency line color
  calendarBg: string // Calendar area background color
  saturday: string // Saturday background color
  sunday: string // Sunday background color
  holiday: string // Holiday background color
  rowHeaderBg: string // Row header background color
  rowSelected: string // Selected row background color
  rowSelectedHeader: string // Selected row header background color
  rowHiddenBg: string // Hidden row background color
  currentTimeLine: string // Current time line color
  currentTimeLineText: string // Current time line badge text color
  monday?: string // Monday background color (optional)
  tuesday?: string // Tuesday background color (optional)
  wednesday?: string // Wednesday background color (optional)
  thursday?: string // Thursday background color (optional)
  friday?: string // Friday background color (optional)
  criticalPath?: string // Critical path highlight color (optional)
  minimapBg?: string // Minimap background color (optional)
  minimapBorder?: string // Minimap border color (optional)
  minimapViewport?: string // Minimap viewport background color (optional)
  minimapViewportBorder?: string // Minimap viewport border color (optional)
  minimapTask?: string // Minimap task bar color (optional)
  taskProgress?: string // Task progress bar color (optional)
  taskProgressHandle?: string // Task progress drag handle color (optional)
  selectionMarqueeBorder?: string // Marquee selection border color (optional)
  selectionMarqueeBg?: string // Marquee selection background color (optional)
}
```

### GanttTaskMoveMode

```typescript
type GanttTaskMoveMode = 'copy' | 'move'
```

### DependencyLineStyle

```typescript
type DependencyLineStyle = 'curve' | 'orthogonal'
```

### DependencyEndpoint

```typescript
type DependencyEndpoint = 'start' | 'end'
```

### GanttChartOptionDependency

```typescript
interface GanttChartOptionDependency {
  /** Whether to show arrows (default: true) */
  showArrows?: boolean
  /** Arrow size in px (default: 8) */
  arrowSize?: number
  /**
   * Connection line style (default: 'orthogonal')
   * - 'curve': Bezier curve
   * - 'orthogonal': Orthogonal segmented line with rounded corners
   */
  lineStyle?: DependencyLineStyle
  /** Corner radius in px for orthogonal style (default: 8) */
  cornerRadius?: number
  /** Whether to show connector points (circles) on task bars (default: true) */
  showConnectors?: boolean
  /** Whether to show the critical path (default: false). Automatically calculates the longest chain in the dependency graph and highlights relevant task bars and lines */
  showCriticalPath?: boolean
  /** Whether creating dependencies via drag-and-drop is allowed (default: true) */
  creatable?: boolean
  /** Whether deleting dependencies is allowed (default: true) */
  deletable?: boolean
  /** Whether to show the delete "×" button on selected line (default: true) */
  showDeleteButton?: boolean
  /** Whether to automatically cascade date updates to successor tasks when a predecessor changes (default: false) */
  autoSchedule?: boolean
  /**
   * Auto-scheduling constraint mode (default: 'push-only')
   * - 'push-only': Shifts successor tasks forward only when dependency constraints are violated
   * - 'strict': Strictly aligns successor tasks with predecessor dates and lag in both directions
   */
  scheduleMode?: AutoScheduleMode
  /** Whether auto-scheduling respects task.movable ('none' | 'y') and excludes locked tasks (default: true) */
  respectMovable?: boolean
  /** Whether to enable the built-in dependency edit popover (default: true; disabled when readOnly) */
  enableEditPopover?: boolean
  /**
   * Whether to show the edit (pencil) button on selected dependency lines (default: enableEditPopover !== false; disabled when readOnly).
   * Combine enableEditPopover: false with showEditButton: true to open a custom edit dialog via dependency-edit without showing the built-in popover.
   */
  showEditButton?: boolean
  /** Trigger action on a dependency line to fire dependency-edit / open the popover (default: 'dblclick') */
  editPopoverTrigger?: 'dblclick' | 'click'
}
```

> **Note:** The default `lineStyle` is `'orthogonal'`. For reverse-direction (right-to-left) dependencies, it automatically calculates a U-turn bypass route. If `'curve'` is specified, it draws a Bezier curve as before. Auto-scheduling uses `option.calendar` (`calendarMode`, `nonWorkingDays`, `isHoliday`) for working-day, non-working weekday, and holiday exclusion rules.

### DependencyCreateEventDetail

```typescript
interface DependencyCreateEventDetail {
  sourceTaskId: string // Source task ID
  sourceEndpoint: DependencyEndpoint // Source endpoint (start=left edge, end=right edge)
  targetTaskId: string // Target task ID
  targetEndpoint: DependencyEndpoint // Target endpoint (start=left edge, end=right edge)
  type?: DependencyType // Inferred dependency type ('FS' | 'SS' | 'FF' | 'SF')
}
```

### DependencyClickEventDetail

```typescript
interface DependencyClickEventDetail {
  sourceTaskId: string // Source (dependency) task ID
  targetTaskId: string // Target (dependent) task ID
  event: MouseEvent // Original mouse event ('click' | 'dblclick' | 'contextmenu')
}
```

### DependencySelectEventDetail

```typescript
interface DependencySelectEventDetail {
  /** Selected dependency info, or null when deselected */
  selected: {
    sourceTaskId: string
    targetTaskId: string
  } | null
}
```

### DependencyDeleteEventDetail

```typescript
interface DependencyDeleteEventDetail {
  sourceTaskId: string // Source task ID
  targetTaskId: string // Target task ID
  originalEvent?: Event // Original triggering event (e.g. KeyboardEvent for Delete key, MouseEvent for button click)
}
```

### DependencyEditEventDetail / DependencyUpdateInput / DependencyUpdateEventDetail

```typescript
interface DependencyEditEventDetail {
  sourceTaskId: string // Source task ID
  targetTaskId: string // Target task ID
  event?: MouseEvent // Original mouse event
}

interface DependencyUpdateInput {
  type?: DependencyType // Updated dependency relationship ('FS' | 'SS' | 'FF' | 'SF')
  lag?: number // Updated lag duration in minutes (1 day = 1440)
  lagDays?: number // Shorthand lag in days (converted to lagDays * 1440 when lag is omitted)
}

interface DependencyUpdateEventDetail {
  sourceTaskId: string // Predecessor (source) task ID
  targetTaskId: string // Successor (target) task ID
  dependency: Required<GanttDependencyLink> // Normalized updated dependency link
  previousDependency: Required<GanttDependencyLink> // Normalized previous dependency link
  affectedTasks?: Array<{
    task: GanttTask
    rowId: string
    oldStart: Date
    oldEnd: Date
  }>
}
```

### GanttChartOptionTaskCreation / TaskCreateEventDetail

Configuration and event detail payload for interactive task creation directly on empty timeline areas.

```typescript
type GanttTaskCreationTrigger = 'alt-drag-or-dblclick' | 'alt-drag' | 'dblclick' | 'drag'

interface GanttChartOptionTaskCreation {
  /** Whether interactive task creation is enabled (default: false; true when taskCreation: true) */
  enabled?: boolean
  /** Interaction trigger (default: 'alt-drag-or-dblclick') */
  trigger?: GanttTaskCreationTrigger
  /** Default duration in minutes for double-click creation or minimum drag fallback (auto-resolved to 1440 min for day+ views or 60 min for hourly view) */
  defaultDurationMinutes?: number
  /** Default name for newly created tasks (falls back to locale taskCreation.defaultName) */
  defaultTaskName?: string
  /** Default bar background color (CSS color string) */
  defaultBarColor?: string
  /** Whether to allow task creation on summary (parent) rows (default: false) */
  allowOnSummaryRow?: boolean
  /** Optional factory to customize initial task fields or custom IDs before creation */
  createTask?: (context: { row: GanttRow; start: Date; end: Date }) => Partial<GanttTask>
}

interface TaskCreateEventDetail {
  task: GanttTask // Newly created task
  rowId: string // Target row ID
  row: GanttRow // Updated target row data
  source: 'drag' | 'dblclick' // Creation trigger source
}
```

### TaskDeleteEventDetail

```typescript
interface TaskDeleteEventDetail {
  taskIds: string[] // Array of task IDs to be deleted
  event: KeyboardEvent // Original keyboard event
}
```

### ZoomChangeEventDetail

```typescript
interface ZoomChangeEventDetail {
  pxPerDay: number // pxPerDay after zoom
  pxPerMonth?: number // pxPerMonth after zoom (only in monthly mode)
  zoomScale: number // Zoom magnification scale (1.0 = 100%)
  zoomPercent: number // Zoom magnification percentage
  semanticScale?: GanttSemanticZoomScale // Active display scale when semantic zoom is enabled
}
```

### GanttChartOptionZoom

```typescript
interface GanttChartOptionZoom {
  /** Whether to enable zoom (default: false) */
  enabled?: boolean
  /** Minimum zoom percentage (default: 50) */
  minPercent?: number
  /** Maximum zoom percentage (default: 200) */
  maxPercent?: number
  /** Initial zoom percentage (default: 100) */
  initialPercent?: number
  /** Zoom level presets (e.g., [50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200]) */
  levels?: readonly number[] | number[]
  /** Zoom multiplier per wheel tick (default: 1.1) */
  step?: number
  /** Granular synchronization options for zoom scaling (default: all true) */
  scaleElements?: {
    /** Calendar column width (pxPerDay / pxPerMonth) (default: true) */
    calendar?: boolean
    /** Row header width (default: true) */
    rowHeader?: boolean
    /** Bar height (default: true) */
    barHeight?: boolean
    /** Font scale (default: true) */
    fontScale?: boolean
  }
  /** Whether keyboard shortcuts (Ctrl+0 / Cmd+0 reset etc.) are enabled (default: true) */
  shortcuts?: boolean
  /** Minimum pxPerDay (default: 2). Acts as minimum pxPerMonth in monthly mode (backward compatibility) */
  min?: number
  /** Maximum pxPerDay (default: 200). Acts as maximum pxPerMonth in monthly mode (backward compatibility) */
  max?: number
  /** Semantic zoom configuration for continuous Month ⇄ Week ⇄ Day ⇄ Hour scale transitions */
  semanticScale?: boolean | GanttSemanticZoomConfig
}

type GanttSemanticZoomScale = 'month' | 'week' | 'day' | 'hour'

interface GanttSemanticZoomConfig {
  /** Whether semantic zoom is enabled (default: true) */
  enabled?: boolean
  /** Permitted timeline scales in transition order (default: ['month', 'week', 'day', 'hour']) */
  scales?: GanttSemanticZoomScale[]
  /** Transition thresholds in equivalent pixels per day */
  thresholds?: {
    monthToWeekPxPerDay?: number // default: 7
    weekToDayPxPerDay?: number // default: 22
    dayToHourPxPerDay?: number // default: 180
  }
  /** Minimum zoom-out equivalent px/day (default: 1.5 ≈ pxPerMonth: 45) */
  minEquivalentPxPerDay?: number
  /** Maximum zoom-in equivalent px/day (default: 1440 = 60px/hour) */
  maxEquivalentPxPerDay?: number
  /** Automatically adjust snapDuration with scale transitions (default: true — 1440 min for Month/Week/Day, 60 min for Hour) */
  autoSnapDuration?: boolean
}
```

### GanttChartOptionHistory

```typescript
interface GanttChartOptionHistory {
  /** Whether history tracking is enabled (default: true) */
  enabled?: boolean
  /** Maximum history stack depth (default: 50) */
  maxDepth?: number
  /** Whether keyboard shortcuts (Cmd+Z, Ctrl+Z, Cmd+Shift+Z, Ctrl+Y) are enabled (default: true) */
  keyboard?: boolean
  /** Intercept hook before undo execution. Return false to cancel */
  onUndo?: (command: GanttCommand) => Promise<boolean | void> | boolean | void
  /** Intercept hook before redo execution. Return false to cancel */
  onRedo?: (command: GanttCommand) => Promise<boolean | void> | boolean | void
}
```

### CommandEventDetail

```typescript
interface CommandEventDetail {
  /** Executed command */
  command: GanttCommand
}
```

### HistoryChangeEventDetail

```typescript
interface HistoryChangeEventDetail {
  canUndo: boolean // Whether undo is available
  canRedo: boolean // Whether redo is available
  historyLength: number // Current history stack depth
  currentIndex: number // Current history pointer index
}
```

### MarkerDblClickEventDetail

```typescript
interface MarkerDblClickEventDetail {
  marker: GanttMarker // Target marker
  rowId: string // Row ID the marker belongs to
  event: MouseEvent // Original mouse event
}
```

### MarkerContextMenuEventDetail

```typescript
interface MarkerContextMenuEventDetail {
  marker: GanttMarker // Target marker
  rowId: string // Row ID the marker belongs to
  event: MouseEvent // Original mouse event
}
```

### GanttChartOptionMinimap

```typescript
interface GanttChartOptionMinimap {
  enabled?: boolean // Whether to enable minimap (default: false)
  width?: number // Width of the minimap in px (default: 200)
  height?: number // Height of the minimap in px (default: 120)
  maxHeight?: number // Maximum height when preserving aspect ratio in px (default: height or 120)
  preserveAspectRatio?: boolean // Whether to preserve the chart content aspect ratio (default: true)
  resizable?: boolean // Whether to allow drag resizing by user (default: true)
  minWidth?: number // Minimum width during resize in px (default: 120)
  maxWidth?: number // Maximum width during resize in px (default: 600)
  minHeight?: number // Minimum height during resize in px (default: 60)
  collapsible?: boolean // Whether to show collapse button (default: true)
  collapsed?: boolean // Whether initially collapsed (default: false)
  showMilestones?: boolean // Whether to display milestones on minimap (default: true)
  showCurrentTime?: boolean // Whether to display current time line on minimap (default: true)
  position?: MinimapPosition // Initial position of minimap relative to parent container bottom-right in px
  opacity?: number // Opacity of minimap (0.1 to 1.0, default: 1.0)
}
```

### MinimapPosition

```typescript
interface MinimapPosition {
  right: number // Distance from parent container right edge (px)
  bottom: number // Distance from parent container bottom edge (px)
}
```

### MinimapResizeEventDetail

```typescript
interface MinimapResizeEventDetail {
  width: number // New width after resize (px)
  height: number // New height after resize (px)
  position?: MinimapPosition // Position update resulting from resize (px)
}
```

### MinimapMoveEventDetail

```typescript
interface MinimapMoveEventDetail {
  right: number // Distance from parent container right edge (px)
  bottom: number // Distance from parent container bottom edge (px)
}
```

### MinimapCollapseEventDetail

```typescript
interface MinimapCollapseEventDetail {
  collapsed: boolean // Whether the minimap is collapsed
}
```

### GanttChartOptionProgress

```typescript
interface GanttChartOptionProgress {
  /** Whether to enable progress display (default: true) */
  enabled?: boolean
  /** Whether progress can be adjusted by dragging (default: false) */
  editable?: boolean
  /** Default progress bar color (CSS color string) */
  color?: string
  /** Custom progress bar color for summary tasks (CSS color string) */
  summaryColor?: string
  /** Whether to show progress label text (e.g. '50%') (default: false) */
  showLabel?: boolean
  /** Whether to show progress label for summary tasks (default: true - synced when showLabel is enabled) */
  showSummaryLabel?: boolean
  /** Progress label position ('inside' | 'right' | 'left' | 'center') (default: 'inside') */
  labelPosition?: 'inside' | 'right' | 'left' | 'center'
  /** Custom progress label formatter function */
  labelFormatter?: (progress: number, task: GanttTask) => string
  /** Progress snap step during drag editing (default: 1) */
  snapStep?: number
  /** Progress indicator display style ('full' | 'bottom' | 'top') (default: 'full') */
  indicatorPosition?: 'full' | 'bottom' | 'top'
}
```

### GanttChartOptionSelection

```typescript
interface GanttChartOptionSelection {
  /** Whether to enable rectangular marquee selection (rubberband selection) (default: true) */
  marquee?: boolean
  /** Marquee selection border color (CSS color string). Defaults to theme color */
  borderColor?: string
  /** Marquee selection background color (CSS color string). Defaults to theme color */
  backgroundColor?: string
}
```

### GanttChartOptionTree

```typescript
interface GanttChartOptionTree {
  /** Whether to enable tree view (default: true) */
  enabled?: boolean
  /** Indent width per hierarchy level in px (default: 16) */
  indentWidth?: number
  /** Whether to show collapse/expand toggle icon (▶/▼) (default: true) */
  showToggleIcon?: boolean
  /** Whether to automatically display WBS codes ("1", "1.1") in row headers (default: false) */
  showWbsCode?: boolean
  /** Whether to automatically calculate parent summary tasks from child tasks (default: true) */
  autoSummary?: boolean
  /** Default summary task bar color (CSS color string, default: '#334155') */
  summaryColor?: string
}
```

### GanttChartOptionBaseline

Configures baseline (plan vs. actual) tracking and schedule variance visualization.

```typescript
interface GanttChartOptionBaseline {
  /** Whether to enable baseline tracking display (default: false) */
  enabled?: boolean
  /**
   * Placement position of baseline bars relative to actual task bars:
   * - 'bottom': Render below actual task bars (default)
   * - 'top': Render above actual task bars
   * - 'overlay': Render directly behind actual task bars
   */
  position?: 'bottom' | 'top' | 'overlay'
  /** Height of baseline bars in px. Defaults to automatic calculation (~6px for bottom/top, full barHeight for overlay) */
  height?: number
  /** Default baseline bar color (CSS color string, default: '#94a3b8') */
  color?: string
  /** Corner radius for baseline bars in px (default: 2) */
  cornerRadius?: number
  /** Whether to visually highlight delayed tasks (actual end > baseline end) (default: true) */
  highlightDelay?: boolean
  /** Color for delay highlights (CSS color string, default: '#ef4444') */
  delayColor?: string
  /** Whether to show baseline timeline and delay/ahead badges in tooltips (default: true) */
  showTooltip?: boolean
  /** Whether to automatically aggregate parent summary task baselines from child tasks (default: true) */
  autoSummary?: boolean
}
```

### GanttChartOptionDeadline / TaskDeadlineChangeEventDetail

Configuration and event detail payload for task deadline markers, interactive drag editing, and overdue highlighting.

```typescript
interface GanttChartOptionDeadline {
  /** Whether to enable deadline marker rendering (default: true) */
  enabled?: boolean
  /** Normal deadline marker color (CSS color string, default: '#f59e0b') */
  color?: string
  /** Overdue highlight color (CSS color string, default: '#ef4444') */
  overdueColor?: string
  /** Whether to highlight overdue tasks where end > deadline (default: true) */
  highlightOverdue?: boolean
  /** Whether to show dashed connector lines between task bars and deadline markers (default: true) */
  showConnector?: boolean
  /** Whether to show overdue day badges (+Xd) when overdue (default: true) */
  showOverdueBadge?: boolean
  /** Whether to display deadline info in tooltips (default: true) */
  showTooltip?: boolean
  /** Whether to allow dragging deadline markers on the timeline (default: true; disabled when readOnly) */
  editable?: boolean
}

interface TaskDeadlineChangeEventDetail {
  /** Target task */
  task: GanttTask
  /** Updated deadline timestamp */
  deadline: Date
  /** Previous deadline timestamp */
  originalDeadline?: Date
  /** Whether the drag operation was cancelled */
  cancelled?: boolean
}
```

### GanttChartOptionConstraint

Configuration for out-of-bounds shade overlays, boundary lines, floating label badges, and automatic boundary clamping when dragging or resizing tasks with `SNET` (Start No Earlier Than) or `FNLT` (Finish No Later Than) constraints (works standalone even when `option.dependency.autoSchedule` is disabled).

```typescript
interface GanttChartOptionConstraint {
  /** Whether to enable SNET / FNLT guide rendering and boundary clamping (default: true) */
  enabled?: boolean
  /** Whether to display out-of-bounds shade, boundary line, and label badge during drag/resize (default: true) */
  showDragGuide?: boolean
  /** Whether to automatically clamp dates within SNET / FNLT boundaries on drop/resize and keyboard move (default: true) */
  clampOnDrop?: boolean
  /** Whether to display SNET / FNLT constraint info in tooltips (default: true) */
  showTooltip?: boolean
}
```

### GanttChartOptionGrid

Configuration for displaying the left header area as a multi-column data table (WBS Data Grid).

```typescript
interface GanttChartOptionGrid {
  /** Whether to enable multi-column grid display (default: true if columns is defined) */
  enabled?: boolean
  /** Array of column definitions */
  columns?: GanttColumn[]
  /** Total display width of the grid area (px). Defaults to sum of visible column widths or rowHeader.width */
  width?: number
  /** Whether to allow resizing the grid area width via the splitter (default: true) */
  splitterResizable?: boolean
  /** Whether to allow reordering columns via header drag & drop (default: true) */
  reorderable?: boolean
  /** Whether to allow hierarchical sorting when clicking column headers (default: true) */
  sortable?: boolean
  /** Current column sort state (for controlled mode or initial state) */
  sortState?: GridSortState | null
  /** Whether to display a sticky summary footer row at the bottom of the grid (default: false) */
  showFooter?: boolean
  /** Custom label text for the summary footer row (defaults to locale footerLabel or 'Summary') */
  footerLabel?: string
  /** Whether to enable cell range selection and TSV copy/paste (default: true) */
  cellSelection?: boolean
  /** Whether to show cell borders (default: true) */
  showBorders?: boolean
  /** Cell horizontal padding (px). Default: 4 */
  cellPadding?: number
  /** Whether to enable inline cell editing across the grid (default: false) */
  editable?: boolean
  /** User action that triggers inline editing (default: 'dblclick') */
  editTrigger?: 'dblclick' | 'click'
}
```

#### GanttColumn

Definition for each grid column. Built-in column presets (`wbs`, `name`, `startDate`, `endDate`, `startMonth`, `endMonth`, `startDateTime`, `endDateTime`, `duration`, `workingDays`, `progress`, `deadline`) are supported alongside arbitrary custom columns.

```typescript
type GanttColumnEditorType = 'text' | 'number' | 'date' | 'datetime' | 'month' | 'select'

/** Keyboard navigation direction during inline cell editing */
type GridCellNavigationDirection = 'next' | 'prev' | 'down' | 'up'

interface GanttColumnSelectOption {
  label: string
  value: any
}

interface GanttCellEditorContext<TRow = GanttRow, TTask = GanttTask> {
  /** Current cell value */
  value: any
  /** Target row object */
  row: TRow
  /** Tasks belonging to the target row */
  tasks: TTask[]
  /** Column definition */
  column: GanttColumn<TRow, TTask>
  /** Callback to commit the edited value (passing navigationDirection advances to the adjacent editable cell) */
  commit: (newValue: any, navigationDirection?: GridCellNavigationDirection) => void
  /** Callback to cancel editing */
  cancel: () => void
}

interface GanttColumn<TRow = GanttRow, TTask = GanttTask> {
  /** Column identifier ('wbs' | 'name' | 'startDate' | 'endDate' | 'startMonth' | 'endMonth' | 'startDateTime' | 'endDateTime' | 'duration' | 'workingDays' | 'progress' | 'deadline' or custom string) */
  id: string
  /** Header display title (defaults to locale dictionary or column id; startDate/endDate/deadline automatically adapt to monthly/hourly view modes) */
  title?: string
  /** Column width in px */
  width?: number
  /** Minimum resizable width in px (default: 40) */
  minWidth?: number
  /** Maximum resizable width in px */
  maxWidth?: number
  /** Horizontal alignment ('left' | 'center' | 'right') */
  align?: 'left' | 'center' | 'right'
  /** Whether to allow user dragging to resize column width (default: true) */
  resizable?: boolean
  /** Whether to allow user dragging of the column header to reorder columns (default: true) */
  reorderable?: boolean
  /** Whether to pin (freeze) this column on the left side during horizontal grid scrolling ('left' or true) */
  pinned?: 'left' | boolean
  /** Whether the column is visible (default: true) */
  visible?: boolean
  /** Whether to place the hierarchy tree indent and expand/collapse toggle in this column (default: 'name' column) */
  isTreeColumn?: boolean
  /** Property name in row object to extract value from (for custom columns) */
  field?: string
  /** Custom getter function to resolve cell value */
  valueGetter?: (row: TRow, tasks: TTask[], wbsCode?: string) => any
  /** Formatter function to format cell value into string */
  formatter?: (value: any, row: TRow, tasks: TTask[], locale?: MoguchartLocale) => string
  /** Custom renderer function returning an HTMLElement or HTML string */
  renderCell?: (value: any, row: TRow, tasks: TTask[], locale?: MoguchartLocale) => HTMLElement | string
  /**
   * Whether inline editing is allowed for this column (or a predicate function per row).
   * - When `grid.editable: true`, built-in columns (except `wbs`) and columns with `field` or `valueSetter` are editable by default (date, duration, workingDays, and progress cells on summary rows and multi-task rows are automatically non-editable).
   * - On single-task rows, date/duration/workingDays columns also respect `task.resizable !== false` and `task.movable !== 'none'`, and the progress column respects `task.progressResizable !== false` (for milestone tasks `type === 'milestone'`, `duration` / `workingDays` / `progress` are automatically read-only, and editing `startDate` or `endDate` syncs both timestamps together).
   * - Editable cells receive `.grid-cell-editable` and read-only cells receive `.grid-cell-readonly` for visual distinction.
   */
  editable?: boolean | ((row: TRow, tasks: TTask[]) => boolean)
  /**
   * Built-in cell editor type or custom editor factory function.
   * - If omitted, automatically inferred from column id ('name'->'text', 'startDate'/'endDate'->'date' | 'month' | 'datetime' depending on view mode, 'duration'/'workingDays'/'progress'->'number').
   */
  editor?: GanttColumnEditorType | ((context: GanttCellEditorContext<TRow, TTask>) => HTMLElement)
  /** Options list (or dynamic resolver per row) when `editor: 'select'` */
  editorOptions?: GanttColumnSelectOption[] | ((row: TRow, tasks: TTask[]) => GanttColumnSelectOption[])
  /** Minimum value when `editor: 'number'` */
  editorMin?: number
  /** Maximum value when `editor: 'number'` */
  editorMax?: number
  /** Step increment when `editor: 'number'` */
  editorStep?: number
  /**
   * Custom setter function to update row/task data when editing is committed.
   * - Returning an updated `TRow` replaces the row; returning `false` cancels the edit.
   */
  valueSetter?: (row: TRow, newValue: any, tasks: TTask[], column: GanttColumn<TRow, TTask>) => TRow | boolean | void
  /** Whether to allow sorting by clicking this column header (default: true) */
  sortable?: boolean
  /** Custom sort comparator (negative: a first, positive: b first, 0: equal) */
  comparator?: (aValue: any, bValue: any, rowA: TRow, rowB: TRow, direction?: GridSortDirection) => number
  /** Custom value getter for the sticky summary footer row */
  footerValueGetter?: (rows: TRow[], column: GanttColumn<TRow, TTask>) => any
  /** Custom string formatter for the sticky summary footer row */
  footerFormatter?: (value: any, rows: TRow[], column: GanttColumn<TRow, TTask>, locale?: MoguchartLocale) => string
  /** Custom HTML/DOM renderer for the sticky summary footer row */
  renderFooterCell?: (value: any, rows: TRow[], column: GanttColumn<TRow, TTask>, locale?: MoguchartLocale) => HTMLElement | string | unknown
}
```

#### ColumnResizeEventDetail / ColumnReorderEventDetail / ColumnSortEventDetail / CellSelectionChangeEventDetail / CellCopyEventDetail / CellPasteEventDetail / CellEditEventDetail

```typescript
type GridSortDirection = 'asc' | 'desc'

interface GridSortState {
  columnId: string
  direction: GridSortDirection
}

interface GridCellCoord {
  rowId: string
  columnId: string
}

interface GridCellRange {
  start: GridCellCoord
  end: GridCellCoord
}

interface ColumnSortEventDetail {
  columnId: string | null
  direction: GridSortDirection | null
  sortState: GridSortState | null
  column?: GanttColumn
}

interface CellSelectionChangeEventDetail {
  range: GridCellRange | null
  rowIds: string[]
  columnIds: string[]
}

interface CellCopyEventDetail {
  range: GridCellRange
  tsv: string
  rowIds: string[]
  columnIds: string[]
}

interface CellPasteEventDetail<TRow = GanttRow> {
  start: GridCellCoord
  tsv: string
  changes: Array<{ rowId: string; columnId: string; oldValue: any; newValue: any }>
  rows: TRow[]
}
interface ColumnResizeEventDetail {
  /** Resized column ID */
  columnId: string
  /** New column width in px */
  width: number
  /** Previous column width in px (included on final commit) */
  previousWidth?: number
  /** Updated array of all column definitions */
  columns: GanttColumn[]
  /** Whether the drag resize operation is finalized (mouseup) */
  isFinal?: boolean
}

interface ColumnReorderEventDetail {
  /** Dragged source column ID */
  columnId: string
  /** Drop target column ID */
  targetColumnId: string
  /** Drop position relative to target column */
  position: 'left' | 'right'
  /** Updated array of all column definitions after reordering */
  columns: GanttColumn[]
  /** Ordered array of column IDs after reordering */
  columnIds: string[]
}

interface CellEditEventDetail<TRow = GanttRow, TTask = GanttTask> {
  /** Edited row ID */
  rowId: string
  /** Edited column ID */
  columnId: string
  /** Column definition */
  column: GanttColumn<TRow, TTask>
  /** Value before editing */
  oldValue: any
  /** Committed new value */
  newValue: any
  /** Updated row data */
  row: TRow
  /** Snapshot of row data before editing */
  previousRow: TRow
  /** Target task (when editing task-linked columns) */
  task?: TTask
  /** Updated array of all rows */
  rows: TRow[]
}
```

### GanttFilterConfig / GanttFilterResult / FilterChangeEventDetail

Configuration and evaluation result interfaces for WBS-aware row and task filtering.

```typescript
type GanttFilterMode = 'hide' | 'dim'
type GanttFilterStatus = 'all' | 'incomplete' | 'completed' | 'overdue' | 'inProgress'

interface GanttFilterRowContext {
  row: GanttRow
  tasks: GanttTask[]
  depth: number
  ancestorIds: string[]
  wbsCode?: string
}

interface GanttFilterConfig {
  /** Case-insensitive substring text search across row names, task names, WBS codes, visible grid columns, and extra fields */
  query?: string
  /** Additional GanttRow / GanttTask property keys to include in query search */
  fields?: string[]
  /** Built-in status filter (default: 'all') */
  status?: GanttFilterStatus
  /** Task kind filter */
  taskTypes?: Array<'task' | 'milestone' | 'summary'>
  /** Filter to rows containing tasks overlapping the specified date range */
  dateRange?: { start?: Date; end?: Date }
  /** Custom row predicate combined via logical AND with built-in filters */
  predicate?: (ctx: GanttFilterRowContext) => boolean
  /** Display mode for non-matching rows ('hide': preserve WBS ancestors & hide non-matches, 'dim': dim non-matches in place; default: 'hide') */
  mode?: GanttFilterMode
  /** Automatically expand collapsed parent rows containing matched descendants in 'hide' mode (default: true) */
  autoExpandMatches?: boolean
  /** Include all descendant rows when a parent row itself matches (default: false) */
  includeDescendantsOfMatchedParent?: boolean
}

interface GanttFilterResult {
  active: boolean
  mode: GanttFilterMode
  matchedRowIds: Set<string>
  visibleRowIds: Set<string>
  matchedTaskIds: Set<string>
  totalRowCount: number
  matchedRowCount: number
  visibleRowCount: number
}

interface FilterChangeEventDetail {
  filter: GanttFilterConfig | null
  result: GanttFilterResult
}
```

### GanttCalendarAutoExtendOption / CalendarRangeChangeEventDetail

Configuration and event detail payload for automatic calendar range extension when dragging near the start or end boundaries of the timeline.

```typescript
interface GanttCalendarAutoExtendOption {
  /** Whether automatic range extension is enabled (default: true) */
  enabled?: boolean
  /** Number of days to extend per step in day/time view modes (default: 14) */
  extendDays?: number
  /** Number of months to extend per step in monthly view mode (default: 3) */
  extendMonths?: number
  /** Distance in px from the timeline edge within which auto-extension triggers (default: 60) */
  edgeThresholdPx?: number
}

interface CalendarRangeChangeEventDetail {
  /** New extended start date */
  start: Date
  /** New extended end date */
  end: Date
  /** Previous start date before extension */
  previousStart: Date
  /** Previous end date before extension */
  previousEnd: Date
  /** Direction in which the calendar range was extended ('start' | 'end' | 'both') */
  direction: 'start' | 'end' | 'both'
}
```

### GanttChartOptionTouch

Touch device interaction optimization settings for tablets and smartphones.

```typescript
interface GanttChartOptionTouch {
  /** Whether touch optimization is enabled (default: true) */
  enabled?: boolean
  /** Long-press hold duration (ms) to distinguish drag/contextmenu from single-finger scrolling (default: 250) */
  longPressDelay?: number
  /** Movement tolerance (px) before long-press is cancelled as a scroll gesture (default: 8) */
  moveSlop?: number
  /** Whether two-finger pinch-to-zoom is enabled (default: true) */
  pinchZoom?: boolean
  /** Whether to trigger haptic vibration feedback (navigator.vibrate) on long-press activation (default: true) */
  hapticFeedback?: boolean
}
```

### GanttPlugin / GanttOverlayRenderContext / GanttViewportState

Plugin architecture interface definitions, providing lifecycle hooks (including pre-action cancellation and payload mutation) and a custom chart overlay rendering slot.

```typescript
interface GanttViewportState {
  scrollLeft: number
  scrollTop: number
  viewportWidth: number
  viewportHeight: number
  zoomPercent: number
  zoomScale: number
  pxPerDay: number
}

interface GanttOverlayRenderContext<TChart = any> {
  chart: TChart
  rows: GanttRow[]
  displayRows: GanttRow[]
  option: GanttChartOption
  viewport: GanttViewportState
}

interface BeforeCellEditHookDetail<TRow = GanttRow, TTask = GanttTask> {
  rowId: string
  columnId: string
  column: GanttColumn<TRow, TTask>
  row: TRow
  tasks: TTask[]
  oldValue: any
  rawInputValue: any
}

interface GanttPlugin<TConfig = any, TChart = any> {
  /** Unique plugin identifier */
  readonly name: string
  /** Optional version string */
  readonly version?: string
  /** Called when registered via chart.use(plugin, config) or option.plugins */
  install(chart: TChart, config?: TConfig): void
  /** Optional cleanup called when the chart disconnects or plugins are re-initialized */
  uninstall?(chart: TChart): void
  /** Custom overlay rendered above the chart area (can return a Lit TemplateResult, HTMLElement, SVGElement, etc.) */
  renderOverlay?(context: GanttOverlayRenderContext<TChart>): unknown
  /** Lifecycle hooks */
  hooks?: {
    beforeTaskCreate?: (detail: BeforeTaskCreateHookDetail) => boolean | void | Promise<boolean | void>
    afterTaskCreate?: (detail: TaskCreateEventDetail) => void
    beforeTaskUpdate?: (detail: TaskUpdateEventDetail) => boolean | void | Partial<TaskUpdateEventDetail> | Promise<boolean | void>
    afterTaskUpdate?: (detail: TaskUpdateEventDetail) => void
    beforeDependencyCreate?: (detail: DependencyCreateEventDetail) => boolean | void | Partial<DependencyCreateEventDetail> | Promise<boolean | void>
    afterDependencyCreate?: (detail: DependencyCreateEventDetail) => void
    beforeDependencyDelete?: (detail: DependencyDeleteEventDetail) => boolean | void | Promise<boolean | void>
    afterDependencyDelete?: (detail: DependencyDeleteEventDetail) => void
    beforeDependencyUpdate?: (detail: BeforeDependencyUpdateHookDetail) => boolean | void | Promise<boolean | void>
    afterDependencyUpdate?: (detail: DependencyUpdateEventDetail) => void
    beforeCellEdit?: (detail: BeforeCellEditHookDetail) => boolean | void | { rawInputValue?: any } | Promise<boolean | void>
    afterCellEdit?: (detail: CellEditEventDetail) => void
    onViewportChange?: (viewport: GanttViewportState) => void
    onZoomChange?: (detail: ZoomChangeEventDetail) => void
    onCommand?: (command: GanttCommand) => void
    renderOverlay?: (context: GanttOverlayRenderContext<TChart>) => unknown
  }
}
```

### MoguchartLocale

Allows customizing display strings for tooltips, the drag overlay, date formatting, and grid column headers. Built-in locales `jaLocale` (Japanese, default) and `enLocale` (English) are provided.

```typescript
interface MoguchartLocale {
  /** Default month display format (dayjs-compatible format string) */
  monthFormat: string
  /** Month display format for monthly view mode (e.g., 'MMM') */
  monthRowFormat: string
  /** Date format function (e.g., "1/15/2024") */
  dateFormat: (date: Date) => string
  /** Date format function for time-unit mode (e.g., "Jan 15, 2024") */
  timeUnitDateFormat: (date: Date) => string
  /** Date-time format function (used when time is not 00:00) */
  dateTimeFormat: (date: Date) => string
  /** Year-month format function (used in tooltips, drag overlays, and grid for monthly view) */
  yearMonthFormat: (date: Date) => string
  /** Duration formatting */
  duration: {
    /** Days format (e.g., 3 → "3 days") */
    days: (n: number) => string
    /** Hours format (e.g., 2 → "2 hours") */
    hours: (n: number) => string
    /** Minutes format (e.g., 30 → "30 minutes") */
    minutes: (n: number) => string
    /** Display when duration is zero */
    zero: string
  }
  /** Default tooltip strings */
  tooltip: {
    /** Duration display (e.g., 5 → "Duration: 5 days") */
    duration: (days: number) => string
    /** Duration display including working days (e.g., (5, 3) → "Duration: 5 days (3 working days)") (optional) */
    workingDays?: (days: number, workingDays: number) => string
    /** Progress percentage display (e.g., 75 → "Progress: 75%") (optional) */
    progress?: (percent: number) => string
    /** Baseline schedule display (optional) */
    baseline?: (startStr: string, endStr: string, days: number) => string
    /** Schedule delay status display (optional) */
    delay?: (days: number) => string
    /** Ahead-of-schedule status display (optional) */
    ahead?: (days: number) => string
    /** On-schedule status display (optional) */
    onSchedule?: string
  }
  /** Drag overlay strings */
  dragOverlay: {
    /** Fallback when title is not set */
    noTitle: string
    /** Move target display (e.g., "Move to: Row1") */
    moveTo: (name: string) => string
    /** Multi-task move display (e.g., "Moving 3 tasks") */
    movingTasks: (count: number) => string
  }
  /** Multi-column grid localized strings */
  grid?: {
    columns: {
      wbs: string // WBS column header (e.g., 'WBS')
      name: string // Task name column header (e.g., 'Task Name')
      startDate: string // Start date column header (e.g., 'Start')
      endDate: string // End date column header (e.g., 'End')
      startMonth?: string // Start month header in monthly view mode (e.g., 'Start Month')
      endMonth?: string // End month header in monthly view mode (e.g., 'End Month')
      startDateTime?: string // Start date-time header in hourly view mode (e.g., 'Start Time')
      endDateTime?: string // End date-time header in hourly view mode (e.g., 'End Time')
      duration: string // Duration column header (e.g., 'Duration')
      workingDays?: string // Working days column header (e.g., 'Working Days')
      progress: string // Progress column header (e.g., 'Progress')
      deadline?: string // Deadline column header (e.g., 'Deadline')
    }
    footerLabel?: string // Sticky summary footer row label (e.g., 'Summary')
  }
  /** Built-in dependency edit popover strings */
  dependencyPopover?: {
    title: string
    typeLabel: string
    lagLabel: (unit: string) => string
    units: { days: string; hours: string; minutes: string; months: string }
    types: { FS: string; SS: string; FF: string; SF: string }
    save: string
    delete: string
    cancel: string
    editButtonTitle: string
    deleteButtonTitle: string
  }
  /** Interactive timeline task creation strings */
  taskCreation?: {
    defaultName: string
    commandDescription: string
  }
  /** WAI-ARIA accessibility strings */
  aria?: {
    chartLabel: string
    toggleExpand: string
    toggleCollapse: string
    taskBarLabel: (name: string, startStr: string, endStr: string, progress?: number) => string
  }
}
```

#### Usage Example

```javascript
import { enLocale } from '@mogura/moguchart-core'

const option = {
  locale: enLocale,
  // ...
}
```

To create a custom locale, implement the `MoguchartLocale` interface:

```typescript
import type { MoguchartLocale } from '@mogura/moguchart-core'

const frLocale: MoguchartLocale = {
  monthFormat: 'MMM YYYY',
  monthRowFormat: 'MMM',
  dateFormat: (d) => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`,
  dateTimeFormat: (d) => {
    const date = `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
    const h = d.getHours()
    const m = d.getMinutes()
    if (h === 0 && m === 0) return date
    return `${date} ${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
  },
  yearMonthFormat: (d) => `${d.getFullYear()}/${d.getMonth() + 1}`,
  duration: {
    days: (n) => `${n} jour${n > 1 ? 's' : ''}`,
    hours: (n) => `${n} heure${n > 1 ? 's' : ''}`,
    minutes: (n) => `${n} minute${n > 1 ? 's' : ''}`,
    zero: '0 minute',
  },
  tooltip: { duration: (d) => `Durée: ${d} jour${d > 1 ? 's' : ''}` },
  dragOverlay: {
    noTitle: 'Sans titre',
    moveTo: (name) => `Déplacer vers: ${name}`,
    movingTasks: (c) => `Déplacement de ${c} tâche${c > 1 ? 's' : ''}`,
  },
}
```

## Multi-Task Selection and Dragging

Hold `Ctrl` (Mac: `Cmd`) and click task bars to select multiple tasks. Selection state is communicated via the `bar-selection-change` event.

### Drag Behavior with Multi-Selection

When multiple task bars are selected and one of them is dragged, all selected bars move together.

- **Horizontal movement only**: Multi-selection drag is restricted to horizontal (date direction) movement only. Cross-row (vertical) movement is not available.
- **Ghost display**: While dragging, selected bars other than the one being directly dragged are displayed as semi-transparent ghosts, moving in sync with the same horizontal movement.
- **`task-update` event**: The `task-update` event fired on drop includes all selected task IDs in the `selectedTaskIds` field. The consumer should reference this ID list to apply the same `dx` to all selected tasks.

### Usage Example

```javascript
const chart = document.querySelector('gantt-chart')

chart.addEventListener('task-update', (e) => {
  const detail = e.detail

  if (!detail.isDragging && detail.selectedTaskIds?.length > 1) {
    // Multi-selection drag drop: apply same dx to all selected tasks
    for (const taskId of detail.selectedTaskIds) {
      applyDxToTask(taskId, detail.dx)
    }
  }
})
```

### Rectangular Marquee Selection (Rubberband Selection)

Drag across the chart background (date grid area) to select multiple task bars at once within a bounding box.

- **Real-Time Intersection Detection**: While dragging, all tasks intersecting the marquee rectangle are highlighted and selected in real time.
- **Additive Selection with Modifier Keys**: Holding `Shift`, `Ctrl`, or `Cmd` while dragging retains existing selections and adds newly enclosed tasks. Dragging without modifier keys clears previous selections and selects only tasks in the new marquee.
- **Autoscroll**: When the cursor reaches the edge of the chart while dragging, the viewport automatically scrolls.
- **Background Click Distinction**: Minor mouse movements (< 4px) are treated as clicks (deselecting tasks), preventing conflict between clicking and marquee dragging.
- **Batch Operations**: Selected tasks can be dragged collectively, moved via keyboard (`Shift+Arrow keys`), or deleted in batch (`Delete` / `Backspace` key).

```javascript
const chart = document.querySelector('gantt-chart')

// Marquee selection configuration (optional)
chart.option = {
  ...chart.option,
  selection: {
    marquee: true, // Enable/disable marquee selection (default: true)
    borderColor: '#3b82f6', // Border color (defaults to theme selectionMarqueeBorder)
    backgroundColor: 'rgba(59, 130, 246, 0.15)', // Background color (defaults to theme selectionMarqueeBg)
  },
}

// Listen for selection change events
chart.addEventListener('bar-selection-change', (e) => {
  console.log('Selected task IDs:', e.detail.selectedTaskIds)
})
```

## Milestones

Pass an array of milestones to `calendar.milestones` to display vertical lines and badges on the chart.

- Vertical lines are displayed on the chart body, and name badges appear in the calendar's year/month row.
- Normally displayed semi-transparent (opacity: 0.5), becoming opaque on mouseover of the badge or line.
- Badge and line hover effects are synchronized.

### Usage Example

```javascript
const chart = document.querySelector('gantt-chart')

chart.option = {
  calendar: {
    start: new Date('2025-04-01'),
    end: new Date('2025-06-30'),
    pxPerDay: 30,
    milestones: [
      {
        id: 'ms-1',
        name: 'Alpha Release',
        start: new Date('2025-04-08'),
        color: '#8b5cf6',
        width: 4, // Thick line
      },
      {
        id: 'ms-2',
        name: 'Production Release',
        start: new Date('2025-05-01'),
        color: '#10b981',
      },
    ],
  },
}
```

## Markers

Pass an array of markers to each row's `markers` property to display icons with labels on the row timeline.

- Choose from 6 shapes: triangles (up, down, left, right), diamond, and square.
- Control the marker's reference position with `anchor`.
  - `'start'`: date is the marker's left edge. Label is displayed to the right of the icon.
  - `'end'`: date is the marker's right edge. Label is displayed to the left of the icon.
  - `'center'`: date is the marker's center. Label is displayed below the icon, centered. The bottom edge of the marker is aligned with the row's vertical center.
  - Unset: date is the marker's center. Label is displayed to the right of the icon.
- Setting `name` displays a text label.

### Usage Example

```javascript
const rows = [
  {
    id: 'row-1',
    name: 'Project A',
    tasks: [
      /* ... */
    ],
    markers: [
      {
        id: 'marker-1',
        name: 'Review Deadline',
        date: new Date('2025-04-10'),
        anchor: 'end',
        type: 'triangle-right',
        color: '#ef4444',
      },
      {
        id: 'marker-2',
        name: 'Scheduled Release',
        date: new Date('2025-04-20'),
        anchor: 'start',
        type: 'triangle-left',
        color: '#3b82f6',
      },
      {
        id: 'marker-3',
        name: '★',
        date: new Date('2025-04-15'),
        anchor: 'center',
        type: 'triangle-down',
        color: '#ef4444',
      },
    ],
  },
]
```

## View Modes

### Week View Mode

Set `calendar.showWeeks: true` to switch to a two-row calendar header showing year/month on top and week numbers on the bottom. This mode is enabled automatically when `pxPerDay` is less than 20.

```javascript
const option = {
  calendar: {
    start: new Date('2025-01-01'),
    end: new Date('2025-12-31'),
    pxPerDay: 15,
    showWeeks: true,
    weekStartDay: 1, // 1 = Monday (default)
    weekFormat: (weekNum, startDate) => `W${weekNum}`, // Custom format
    weekTextAlign: 'center',
  },
}
```

### Monthly View Mode

Set `calendar.pxPerMonth` to render each month at a fixed equal width. When `pxPerMonth` is specified, snapping is automatically enforced at monthly boundaries regardless of `snapDuration`.

```javascript
const option = {
  calendar: {
    start: new Date('2025-01-01'),
    end: new Date('2027-12-31'),
    pxPerDay: 1, // Not referenced when pxPerMonth is set
    pxPerMonth: 120, // 120px per month
    showMonthsRow: true, // Two-row header: top=year, bottom=month
    monthTextAlign: 'left',
  },
}
```

## Font Scale

Use `option.fontScale` (or the CSS custom property `--moguchart-font-scale`) to scale all text font sizes throughout the entire Gantt chart uniformly.

This is ideal for synchronizing font sizes when adjusting overall chart zoom or resolution, or for creating compact high-density views.

### Affected Elements

Font scaling is proportionally applied to the following text elements:

- **Calendar Headers**: Year/month cells, week cells, day cells, hour cells
- **Indicators**: Current time badges, holiday badges
- **Row Headers**: Row labels, WBS code badges, tree toggle buttons and spacers (dimensions, margins, border radius, and icon sizes scale proportionally)
- **Task Bars**: Task bar labels, progress labels
- **Overlays & Popups**: Tooltips, drag info overlays
- **Markers**: Marker display name labels

### Usage Example

```javascript
const chart = document.querySelector('gantt-chart')

// Scale font sizes down to 80%
chart.option = {
  ...chart.option,
  fontScale: 0.8,
}

// Scale font sizes up to 120%
chart.option = {
  ...chart.option,
  fontScale: 1.2,
}
```

You can also set the `--moguchart-font-scale` CSS custom property on the parent container or the `<gantt-chart>` element directly:

```css
gantt-chart {
  --moguchart-font-scale: 0.9;
}
```

## Cursor Tracking Line

Set `calendar.showCursorLine: true` to display a vertical line that follows the mouse cursor's X position in real time while it is over the Gantt chart.

- The line is only shown while the mouse is over the chart area, and disappears when the cursor leaves.
- The line is hidden over the row header area (the fixed left column showing row names).
- The line color can be specified with `cursorLineColor`. When omitted, it uses the same color as `customTheme.currentTimeLine`.

```javascript
const option = {
  calendar: {
    start: new Date('2025-01-01'),
    end: new Date('2025-12-31'),
    pxPerDay: 48,
    showCursorLine: true,
    cursorLineColor: 'rgba(99, 179, 237, 0.7)', // optional
  },
}
```

## Drag & Drop Dependency Creation

When you hover over a task bar, connector points (blue circles) will appear on the left and right edges. You can create a dependency between tasks by dragging from one of these connector points and dropping it onto another task bar (or its edge).

- A Bezier curve preview line is displayed during the drag.
- When you get close to a target task, it automatically snaps to the connector point.
- The target task is highlighted with a blue outline.
- The `dependency-create` event fires upon a successful drop.
- Connector points are not displayed in `readOnly` mode.
- Set `dependency.showConnectors: false` to hide connector points (existing dependency lines will still be displayed).

### Usage Example

```javascript
const chart = document.querySelector('gantt-chart')

chart.addEventListener('dependency-create', (e) => {
  const { sourceTaskId, targetTaskId, sourceEndpoint, targetEndpoint } = e.detail
  console.log(`${sourceTaskId} (${sourceEndpoint}) -> ${targetTaskId} (${targetEndpoint})`)

  // Update the rows data to add the dependency
  rows = rows.map((row) => ({
    ...row,
    tasks: row.tasks.map((task) => {
      if (task.id === targetTaskId) {
        const deps = task.dependencies ?? []
        if (!deps.includes(sourceTaskId)) {
          return { ...task, dependencies: [...deps, sourceTaskId] }
        }
      }
      return task
    }),
  }))
  chart.rows = rows
})
```

## Dependency Line Click

Clicking on a displayed dependency line (a Bezier curve with an arrow) fires the `dependency-click` event. Deletion or other operations should be implemented in the event handler.

- Hovering over a dependency line makes it thicker and highlights it with a glow effect.
- Clicking fires the `dependency-click` event.
- It cannot be clicked in `readOnly` mode.

### Usage Example

```javascript
const chart = document.querySelector('gantt-chart')

chart.addEventListener('dependency-click', (e) => {
  const { sourceTaskId, targetTaskId, event } = e.detail
  console.log(`Dependency clicked: ${sourceTaskId} -> ${targetTaskId}`)

  // Example: Show context menu at mouse coordinates or delete after confirmation
  if (confirm('Delete this dependency?')) {
    rows = rows.map((row) => ({
      ...row,
      tasks: row.tasks.map((task) => {
        if (task.id === targetTaskId && task.dependencies) {
          const newDeps = task.dependencies.filter((d) => d !== sourceTaskId)
          return { ...task, dependencies: newDeps.length > 0 ? newDeps : undefined }
        }
        return task
      }),
    }))
    chart.rows = rows
  }
})
```

## Critical Path Visualization

Set `dependency.showCriticalPath: true` to automatically calculate the longest task chain (critical path) in the dependency graph and highlight the relevant task bars and connection lines in red.

- Only tasks that participate in dependencies are included in the calculation. Independent tasks (not connected to any dependency) are excluded.
- Supports manual scheduling (tasks with gaps between them).
- The highlight color can be customized with `customTheme.criticalPath`.

### Usage Example

```javascript
const option = {
  dependency: {
    showCriticalPath: true, // Show critical path
    showArrows: true,
  },
  customTheme: {
    criticalPath: 'rgba(220, 38, 38, 0.85)', // Highlight color (optional)
  },
  // ...
}
```

### computeCriticalPath Function

A utility function that computes the set of task IDs (`Set<string>`) on the critical path directly from the dependency graph is also exported.

```typescript
import { computeCriticalPath } from '@mogura/moguchart-core'

const criticalTaskIds: Set<string> = computeCriticalPath(rows)
console.log('Critical path task IDs:', Array.from(criticalTaskIds))
```

## Keyboard Operations

When the Gantt chart has focus, you can navigate, select, move, and delete tasks using the keyboard.

### Supported Key Operations

| Key | Action |
| :--- | :--- |
| `←` `→` | Move focus between tasks within the same row (wraps to next/previous row at edges) |
| `↑` `↓` | Move focus to a task in another row |
| `Enter` / `Space` | Select the focused task |
| `Ctrl/Cmd + Enter` | Toggle selection of the focused task (multi-select) |
| `Shift + ←` `→` | Move selected tasks left/right (by `moveStep` amount) |
| `Delete` / `Backspace` | Delete selected tasks (`task-delete`) or selected dependency line (`dependency-delete`) |
| `Ctrl+Z` / `Cmd+Z` | Undo last operation |
| `Ctrl+Y` / `Cmd+Shift+Z` | Redo undone operation |
| `Ctrl/Cmd + +` | Zoom in |
| `Ctrl/Cmd + -` | Zoom out |
| `Ctrl/Cmd + 0` | Reset zoom to 100% |
| `Ctrl/Cmd + Wheel` | Zoom in / out via mouse wheel |
| `Escape` | Clear all selection (tasks, dependencies) and focus |
| `Home` | Focus the first task in the current row |
| `End` | Focus the last task in the current row |

### Configuration

```javascript
const option = {
  keyboard: {
    enabled: true,    // Whether to enable keyboard operations (default: true)
    moveStep: 60,     // Move amount per Shift+Arrow key press (minutes). Uses snapDuration when omitted
  },
  // ...
}
```

### task-delete Event Usage Example

```javascript
chart.addEventListener('task-delete', (e) => {
  const { taskIds } = e.detail
  console.log('Tasks to delete:', taskIds)

  // Example: Show confirmation dialog before deleting
  if (confirm(`Delete ${taskIds.length} task(s)?`)) {
    rows = rows.map((row) => ({
      ...row,
      tasks: row.tasks.filter((t) => !taskIds.includes(t.id)),
    }))
    chart.rows = rows
  }
})
```

## Overview Minimap

By setting the `minimap` option, you can display a floating overview window that provides a bird's-eye view of all tasks, milestones, and current time line across the entire Gantt chart.

- **Viewport Navigation**: Drag the translucent finder frame inside the minimap to pan/scroll, or click anywhere on the minimap to jump directly to that position.
- **Draggable Window**: Drag the minimap title bar to move and position it anywhere within the chart container. Fires the `minimap-move` event when moved.
- **Drag Resizing**: Drag the corners or edges of the minimap to resize it freely while optionally preserving the aspect ratio. Fires the `minimap-resize` event when resized.
- **Auto-Anchoring and Clamping**: Automatically follows container resizing or content updates using a bottom-right anchor and clamps within the parent container to prevent overflowing.
- **Opacity (Transparency) Control**: Set opacity using the `opacity` option (`0.1` to `1.0`). Opacity automatically transitions to 1.0 (opaque) during hover, drag, or resize interactions for enhanced visibility.
- **Collapsible**: Collapse or expand the minimap via the minimize button.
- **Theme Support**: Customize colors using `customTheme` keys like `minimapBg`, `minimapViewport`, and more.

### Usage Example

```javascript
const chart = document.querySelector('gantt-chart')

chart.option = {
  // ...
  minimap: {
    enabled: true,
    width: 240,
    preserveAspectRatio: true,
    resizable: true,
    position: { right: 16, bottom: 16 }, // Initial position relative to bottom-right (px)
    opacity: 0.85, // Opacity (0.1 to 1.0)
  },
}

// Listen to resize events
chart.addEventListener('minimap-resize', (e) => {
  const { width, height, position } = e.detail
  console.log(`Minimap resized: ${width}x${height}`, position)
})

// Listen to move events
chart.addEventListener('minimap-move', (e) => {
  const { right, bottom } = e.detail
  console.log(`Minimap moved to: right=${right}, bottom=${bottom}`)
})

// Handling collapse (minimize) event
chart.addEventListener('minimap-collapse', (e) => {
  const { collapsed } = e.detail
  console.log(`Minimap collapsed: ${collapsed}`)
})
```

## Progress Management

By setting the `progress` property (`0` - `100`) on each task, you can visually display progress on the task bar.

- **Progress Bar**: Renders an overlay inside the task bar matching the progress percentage (`full`, `bottom`, or `top` indicator style).
- **Drag Editing**: Setting `option.progress.editable: true` (or `progressResizable: true` on individual tasks) enables an interactive handle at the progress edge to drag-adjust progress with `snapStep` support.
- **Progress Labels**: Setting `option.progress.showLabel: true` displays a progress text (e.g. `50%`) at the chosen position (`inside`, `right`, `left`, `center`).
- **Events**: Dispatches `task-progress-change` on drag completion.
- **Minimap Integration**: Minimap automatically reflects task progress.

### Example

```javascript
import {
  clampProgress,
  calculateRowProgress,
  calculateWeightedRowProgress,
  calculateProjectProgress,
} from '@mogura/moguchart-core'

const chart = document.querySelector('gantt-chart')

chart.option = {
  // ...
  progress: {
    enabled: true,
    editable: true,
    showLabel: true,
    labelPosition: 'inside',
    snapStep: 5,
    indicatorPosition: 'full',
  },
}

// Progress change event listener
chart.addEventListener('task-progress-change', (e) => {
  const { task, progress, originalProgress, cancelled } = e.detail
  console.log(`Task ${task.id} progress: ${originalProgress}% -> ${progress}%`)
})

// Progress calculation helper functions
const rowAvg = calculateRowProgress(row)
const rowWeighted = calculateWeightedRowProgress(row)
const projectProgress = calculateProjectProgress(rows)
```

## WBS & Hierarchical Tree Structure

By specifying `parentId` on individual rows, you can seamlessly build an unlimited parent-child hierarchy (e.g. Project > Phase > Sub-task).

- **Indentation & Toggle Icons**: Child rows are indented according to their depth level, and parent rows automatically render an interactive expand/collapse toggle button using an OS/font-independent inline SVG chevron (`svg.tree-toggle-icon`).
- **Automated Summary Tasks**: When `option.tree.autoSummary: true` (default), parent rows automatically compute the earliest start date, latest end date, and duration-weighted average progress across all child tasks, rendering a distinct bracket-style summary bar.
- **Coexistence with Normal Tasks**: If a parent row also contains its own direct tasks, both summary bars and normal tasks are rendered together (summary task on the top lane, normal tasks below).
- **Custom Summary Colors**: Define a chart-wide summary bar color via `option.tree.summaryColor`, or customize colors per row via `row.summaryColor`.
- **Connector Suppression**: Summary tasks aggregate child timelines and are automatically excluded from dependency connector line rendering to prevent confusion and circular dependency loops.
- **Opacity & Filter State Linking**: When all child tasks of a summary row are filtered out (marked with `_isFilteredOut === true` or styled with `opacity: 0.x`), the parent summary task (and its baseline bar) automatically inherits a dimmed semi-transparent style (`opacity: 0.2`) and label opacity, preserving visual coherence across the chart.
- **Safe Drag & Drop Reordering**: Reordering a parent row moves its entire subtree of descendant rows together as an atomic block. Dropping onto a descendant is automatically prevented to eliminate circular parent-child references.

## Utility Functions

Helper functions exported by the package.

```typescript
import {
  // Progress calculations
  clampProgress,
  calculateRowProgress,
  calculateWeightedRowProgress,
  calculateProjectProgress,
  // Baseline (plan vs actual) & deadline calculations
  calculateTaskDelay,
  calculateTaskDeadline,
  calculateProjectBaselineSummary,
  // Critical path computation
  computeCriticalPath,
  // Auto-scheduling & dependency helpers
  propagateAutoSchedule,
  computeRequiredStartMs,
  createNonWorkingDayChecker,
  computeWorkingDurationMs,
  snapToWorkingStartMs,
  addWorkingTimeMs,
  getDependencyTaskId,
  normalizeDependencyLink,
  endpointsToDependencyType,
  dependencyTypeToEndpoints,
  createDependencyEntry,
  hasDependencyTarget,
  removeDependencyTarget,
  // WBS & Hierarchy calculations
  computeRowLevels,
  computeRowWbsCodes,
  computeChildRowIds,
  computeVisibleTreeRows,
  computeSummaryTask,
  canDropRow,
  // Security & style sanitization helpers
  sanitizeCssValue,
  sanitizeInlineStyle,
  // Multi-Column Grid calculations, pinning, sorting, footer, TSV & inline editing helpers
  calculateRowSummaryDates,
  normalizeGridColumns,
  isGridColumnPinned,
  partitionGridColumns,
  reorderGridColumns,
  compareWbsCodes,
  compareGridRowValues,
  sortGridRowsHierarchically,
  calculateGridFooterSummary,
  getGridFooterCellValue,
  formatGridFooterCellValue,
  resolveGridCellRange,
  formatGridRangeToTsv,
  parseTsvString,
  findAdjacentEditableCell,
  getGridCellValue,
  formatGridCellValue,
  resolveColumnEditorType,
  isGridCellEditable,
  formatGridCellEditValue,
  applyGridCellEdit,
  // WBS-aware filtering, semantic zoom & timeline task creation helpers
  evaluateRowFilter,
  isFilterConfigActive,
  resolveSemanticZoomConfig,
  resolveSemanticScale,
  resolveTaskCreationConfig,
} from '@mogura/moguchart-core'
```

### clampProgress

Normalizes and rounds a progress value to the range `0` - `100`.

```typescript
function clampProgress(value: number, precision?: number): number
```

- **`value`**: Input value (falls back to `0` if `NaN` or not a number)
- **`precision`**: Decimal rounding precision (default: `1`)
- **Returns**: Number clamped between `0` and `100`

### calculateRowProgress

Calculates the simple average progress rate of tasks in a specified row or task array. Tasks without progress (`undefined`) are excluded from calculation.

```typescript
function calculateRowProgress(rowOrTasks: GanttRow | GanttTask[]): number
```

- **`rowOrTasks`**: Target `GanttRow` object or `GanttTask[]` array
- **Returns**: Average progress percentage (`0` - `100`). Returns `0` if no tasks with progress exist

### calculateWeightedRowProgress

Calculates the duration-weighted average progress rate of tasks in a specified row or task array based on duration in milliseconds.

```typescript
function calculateWeightedRowProgress(rowOrTasks: GanttRow | GanttTask[]): number
```

- **`rowOrTasks`**: Target `GanttRow` object or `GanttTask[]` array
- **Returns**: Duration-weighted average progress percentage (`0` - `100`). Returns `0` if no tasks with progress exist

### calculateProjectProgress

Calculates the duration-weighted average progress rate of all tasks across the entire project.

```typescript
function calculateProjectProgress(rows: GanttRow[]): number
```

- **`rows`**: Array of all Gantt chart rows (`GanttRow[]`)
- **Returns**: Total project duration-weighted average progress percentage (`0` - `100`)

### calculateTaskDelay

Calculates schedule variance (delay or early completion) against a task's baseline schedule.

```typescript
function calculateTaskDelay(task: GanttTask): {
  isDelayed: boolean
  delayMs: number
  delayDays: number
  isAhead: boolean
  aheadMs: number
  aheadDays: number
}
```

- **`task`**: Target `GanttTask` object
- **Returns**:
  - `isDelayed`: `true` if the actual end date exceeds the baseline end date
  - `delayMs`: Delay in milliseconds
  - `delayDays`: Delay in days (rounded to 1 decimal place)
  - `isAhead`: `true` if the actual end date completes earlier than the baseline end date
  - `aheadMs`: Ahead time in milliseconds
  - `aheadDays`: Ahead time in days (rounded to 1 decimal place)

### calculateProjectBaselineSummary

Calculates project-wide statistics comparing baselines against actual schedules across all rows (summary tasks are excluded to avoid double-counting).

```typescript
function calculateProjectBaselineSummary(rows: GanttRow[]): {
  totalBaselineTasks: number
  delayedTasksCount: number
  aheadTasksCount: number
  onScheduleTasksCount: number
  maxDelayDays: number
}
```

- **`rows`**: Array of all Gantt chart rows (`GanttRow[]`)
- **Returns**:
  - `totalBaselineTasks`: Total number of tasks configured with a baseline
  - `delayedTasksCount`: Number of delayed tasks
  - `aheadTasksCount`: Number of ahead/early tasks
  - `onScheduleTasksCount`: Number of tasks on schedule
  - `maxDelayDays`: Maximum delay in days across the project

### computeCriticalPath

Computes the critical path (longest duration sequence of dependent tasks) from rows and dependencies.

```typescript
function computeCriticalPath(rows: GanttRow[]): Set<string>
```

- **`rows`**: Array of all Gantt chart rows (`GanttRow[]`)
- **Returns**: `Set<string>` containing task IDs on the critical path

### computeRowLevels

Calculates the tree depth level (0 for root, 1, 2, etc.) for all rows.

```typescript
function computeRowLevels(rows: GanttRow[]): Map<string, number>
```

- **`rows`**: Array of row data
- **Returns**: `Map<string, number>` mapping row IDs to their depth levels

### computeRowWbsCodes

Generates WBS hierarchical numbering codes ("1", "1.1", "1.2.1", etc.) based on tree structure.

```typescript
function computeRowWbsCodes(rows: GanttRow[]): Map<string, string>
```

- **`rows`**: Array of row data
- **Returns**: `Map<string, string>` mapping row IDs to their WBS code strings

### computeChildRowIds

Retrieves a list of child or descendant row IDs under a specified parent row.

```typescript
function computeChildRowIds(rowId: string, rows: GanttRow[], recursive?: boolean): string[]
```

- **`rowId`**: Target parent row ID
- **`rows`**: Array of row data
- **`recursive`**: Whether to collect all descendants recursively (default: `true`; when `false`, returns direct children only)
- **Returns**: Array of matching row IDs

### computeVisibleTreeRows

Filters and returns only rows that should be visible given current row collapse states (`collapsed: true`).

```typescript
function computeVisibleTreeRows(rows: GanttRow[]): GanttRow[]
```

- **`rows`**: Complete array of row data
- **Returns**: Array of visible rows excluding children of collapsed parents

### computeSummaryTask

Aggregates earliest start, latest end, and duration-weighted average progress from child tasks into a parent summary task.

```typescript
function computeSummaryTask(childTasks: GanttTask[], parentRowId: string): GanttTask | null
```

- **`childTasks`**: Array of child tasks to aggregate
- **`parentRowId`**: Parent row ID
- **Returns**: Generated summary task object (`type: 'summary'`), or `null` if no tasks exist

### canDropRow

Validates whether a dragged row can be safely dropped onto a target row without creating a circular hierarchy reference.

```typescript
function canDropRow(sourceId: string, targetId: string, rows: GanttRow[]): boolean
```

- **`sourceId`**: ID of row being dragged
- **`targetId`**: Candidate drop target row ID
- **`rows`**: Complete array of row data
- **Returns**: `true` if drop is permitted, `false` if circular reference would occur

### Multi-Column Grid Helpers (`calculateRowSummaryDates`, `normalizeGridColumns`, `reorderGridColumns`, `findAdjacentEditableCell`, `getGridCellValue`, `formatGridCellValue`, `resolveColumnEditorType`, `isGridCellEditable`, `formatGridCellEditValue`, `applyGridCellEdit`)

Helper utilities for resolving, formatting, reordering columns, validating editability, finding adjacent editable cells, and applying inline edits to Multi-Column Data Grid cells:

```typescript
// Aggregate earliest start, latest end, calendar days, duration (ms), and weighted progress across a task list
function calculateRowSummaryDates(tasks: GanttTask[]): {
  start: Date | null
  end: Date | null
  durationDays: number
  durationMs: number
  progress: number | undefined
}

// Normalize user column definitions with localized default titles, widths, and alignments
function normalizeGridColumns(
  columns?: GanttColumn[],
  locale?: MoguchartLocale,
  isMonthMode?: boolean,
  isTimeMode?: boolean
): GanttColumn[]

// Reorder a column definition array by moving sourceColumnId to the 'left' or 'right' of targetColumnId
function reorderGridColumns<TRow = GanttRow, TTask = GanttTask>(
  columns: GanttColumn<TRow, TTask>[],
  sourceColumnId: string,
  targetColumnId: string,
  position: 'left' | 'right'
): GanttColumn<TRow, TTask>[]

// Find the next editable cell from (currentRowId, currentColumnId) in direction ('next' | 'prev' | 'down' | 'up')
function findAdjacentEditableCell<TRow extends GanttRow = GanttRow, TTask extends GanttTask = GanttTask>(
  displayRows: TRow[],
  allRows: TRow[],
  columns: GanttColumn<TRow, TTask>[],
  currentRowId: string,
  currentColumnId: string,
  direction: GridCellNavigationDirection,
  gridEditable?: boolean
): { rowId: string; columnId: string } | null

// Resolve raw cell value for a row and column
function getGridCellValue(
  column: GanttColumn,
  row: GanttRow,
  tasks: GanttTask[],
  wbsCode?: string,
  calendarOptions?: AutoScheduleOptions
): any

// Format a resolved cell value into a display string according to column and view mode
function formatGridCellValue(
  column: GanttColumn,
  value: any,
  row: GanttRow,
  tasks: GanttTask[],
  locale?: MoguchartLocale,
  isMonthMode?: boolean,
  isTimeMode?: boolean
): string

// Resolve the effective inline editor control type for a column according to view mode
function resolveColumnEditorType(
  column: GanttColumn,
  isMonthMode?: boolean,
  isTimeMode?: boolean
): GanttColumnEditorType

// Determine whether a specific cell is editable (respecting summary/multi-task/milestone rules and task.movable / resizable / progressResizable)
function isGridCellEditable(
  column: GanttColumn,
  row: GanttRow,
  tasks: GanttTask[],
  hasChildren?: boolean,
  gridEditable?: boolean
): boolean

// Format the initial input string value for an inline cell editor control
function formatGridCellEditValue(
  column: GanttColumn,
  value: any,
  row: GanttRow,
  tasks: GanttTask[],
  isMonthMode?: boolean,
  isTimeMode?: boolean
): string

// Apply a committed inline edit value to a row/task and return the change status and old/new values
function applyGridCellEdit(
  column: GanttColumn,
  row: GanttRow,
  rawInputValue: any,
  isMonthMode?: boolean,
  isTimeMode?: boolean,
  wbsCode?: string,
  calendarOptions?: AutoScheduleOptions
): { changed: boolean; oldValue: any; newValue: any }
```

### Milestone & Bar Label Helpers (`isMilestoneTask`, `estimateTaskLabelWidth`)

```typescript
// Check whether the given task is a milestone task (task.type === 'milestone')
function isMilestoneTask(task?: GanttTask | null): boolean

// Estimate rendered task label width (px) for 'auto' label positioning
function estimateTaskLabelWidth(text: string, fontScale?: number): number
```

### Auto-Scheduling, Working-Day, Holiday & Dependency Helpers (`propagateAutoSchedule`, `countWorkingDays`, `addWorkingDays`, `normalizeDependencyLink`, etc.)

Helper functions for calculating topological cascade schedules, counting/adding working days, resolving holidays, and manipulating `GanttDependency` (`string | GanttDependencyLink`) entries:

```typescript
// Cascade successor task dates in topological order from changedTaskIds (or all tasks if omitted)
function propagateAutoSchedule(
  rows: GanttRow[],
  changedTaskIds?: Iterable<string>,
  options?: AutoScheduleOptions
): AutoScheduleResult

// Compute required successor start timestamp (ms) from a single predecessor constraint
function computeRequiredStartMs(
  predStartMs: number,
  predEndMs: number,
  succDurationMs: number,
  type?: DependencyType,
  lagMinutes?: number,
  isNonWorkingDay?: ((dayStartMs: number) => boolean) | null
): number

// Count working days (business days) contained in [start, end)
function countWorkingDays(
  start: Date,
  end: Date,
  options?: AutoScheduleOptions
): number

// Compute the resulting Date after advancing workingDays from start while skipping non-working days
function addWorkingDays(
  start: Date,
  workingDays: number,
  options?: AutoScheduleOptions
): Date

// Create a shared holiday & non-working weekday resolver used across calendar headers, row backgrounds, and working-day math
function createCustomHolidayResolver(
  options?: { isHoliday?: GanttHolidayChecker; nonWorkingDays?: number[] }
): {
  isHolidayDate: (date: Date) => boolean
  getHolidayMeta: (date: Date) => GanttHolidayMeta | null
  isNonWorkingDayOfWeek: (date: Date) => boolean
  hasCustomNonWorkingDays: boolean
}

// Normalize an isHoliday return value into GanttHolidayMeta (if holiday) or null
function resolveHolidayMeta(result: GanttHolidayResult): GanttHolidayMeta | null

// Parse a Date or 'YYYY-MM-DD' / 'YYYY/MM/DD' string into local 00:00:00.000 timestamp (ms)
function parseLocalDateToStartOfDayMs(input: Date | string | undefined | null): number | null

// Create a non-working day predicate from calendarMode, isHoliday, and nonWorkingDays (returns null when calendarMode === 'calendar')
function createNonWorkingDayChecker(
  calendarMode?: AutoScheduleCalendarMode,
  isHoliday?: GanttHolidayChecker,
  nonWorkingDays?: number[]
): ((dayStartMs: number) => boolean) | null

// Compute effective working duration (ms) between startMs and endMs excluding non-working days
function computeWorkingDurationMs(
  startMs: number,
  endMs: number,
  isNonWorkingDay: (dayStartMs: number) => boolean
): number

// Snap a timestamp forward to the start (00:00) of the next working day if it falls on a non-working day
function snapToWorkingStartMs(
  ms: number,
  isNonWorkingDay: (dayStartMs: number) => boolean
): number

// Add or subtract working time (ms) from anchorMs while skipping non-working days
function addWorkingTimeMs(
  anchorMs: number,
  deltaMs: number,
  isNonWorkingDay: (dayStartMs: number) => boolean
): number

// Extract predecessor taskId from a string or GanttDependencyLink
function getDependencyTaskId(dep: GanttDependency): string

// Normalize a string or GanttDependencyLink into Required<GanttDependencyLink> ({ taskId, type, lag })
function normalizeDependencyLink(dep: GanttDependency): Required<GanttDependencyLink>

// Map source/target endpoints ('start' | 'end') <-> DependencyType ('FS' | 'SS' | 'FF' | 'SF')
function endpointsToDependencyType(
  sourceEndpoint?: DependencyEndpoint | string | null,
  targetEndpoint?: DependencyEndpoint | string | null
): DependencyType
function dependencyTypeToEndpoints(type?: DependencyType): {
  sourceEndpoint: DependencyEndpoint
  targetEndpoint: DependencyEndpoint
}

// Create a backward-compatible dependency entry (returns string for FS with 0 lag, or GanttDependencyLink otherwise)
function createDependencyEntry(sourceTaskId: string, type?: DependencyType, lag?: number): GanttDependency
function hasDependencyTarget(dependencies: GanttDependency[] | undefined, sourceTaskId: string): boolean
function removeDependencyTarget(dependencies: GanttDependency[] | undefined, sourceTaskId: string): GanttDependency[]
```

---

## Zoom Controls & Scaling

Enabling `option.zoom` lets users smoothly zoom between 50% and 200% magnification using mouse wheel, keyboard shortcuts, or public API methods.

### Features

- **Coordinated Scaling**: In addition to calendar day/month widths, row header width, task bar height, and font scale (via `--moguchart-font-scale` CSS variable) can scale together in sync. Each element can be toggled using `scaleElements`.
- **Preset Zoom Levels**: Built-in Chrome-like zoom presets (50%, 67%, 75%, 80%, 90%, 100%, 110%, 125%, 150%, 175%, 200%).
- **Shortcuts**: `Ctrl/Cmd + Wheel`, `Ctrl/Cmd + + / -`, and `Ctrl/Cmd + 0` (reset to 100%).

### Configuration

```typescript
const chart = document.querySelector('gantt-chart')

chart.option = {
  // ...
  zoom: {
    enabled: true, // Enable zoom controls
    minPercent: 50, // Minimum zoom percentage (50%)
    maxPercent: 200, // Maximum zoom percentage (200%)
    initialPercent: 100, // Initial zoom percentage (100%)
    shortcuts: true, // Enable Ctrl/Cmd + +, -, 0 shortcuts
    scaleElements: {
      calendar: true,   // Scale calendar column width
      rowHeader: true,  // Scale row header width
      barHeight: true,  // Scale task bar height
      fontScale: true,  // Scale overall chart font size
    },
  },
}
```

### Public Methods & Events

```typescript
// Zoom controls
chart.zoomIn() // Zoom in by one preset step
chart.zoomOut() // Zoom out by one preset step
chart.zoomToPercent(125) // Set zoom to 125%
chart.zoomToScale(1.5) // Set zoom to 1.5x
chart.resetZoom() // Reset to 100%

// Listen for zoom changes
chart.addEventListener('zoom-change', (e) => {
  const { zoomPercent, zoomScale, pxPerDay } = e.detail
  console.log(`Current zoom: ${zoomPercent}% (scale: ${zoomScale}, pxPerDay: ${pxPerDay})`)
})
```

---

## Operation History Management (Undo / Redo)

`option.history` enables automatic command pattern-based history tracking for user operations (moving/resizing tasks, progress adjustments, task deletion, row reordering, and dependency link creation/deletion), allowing effortless Undo and Redo.

### Configuration

```typescript
chart.option = {
  // ...
  history: {
    enabled: true, // Enable history tracking (default: true)
    maxDepth: 50, // Maximum commands to retain (default: 50)
    keyboard: true, // Enable Cmd+Z, Ctrl+Z, Ctrl+Y shortcuts (default: true)
    onUndo: (command) => {
      console.log('Before undo:', command.type)
      // Return false to cancel undo
    },
    onRedo: (command) => {
      console.log('Before redo:', command.type)
    },
  },
}
```

### Public Methods & Events

```typescript
// Execute Undo / Redo
if (chart.canUndo) {
  await chart.undo()
}

if (chart.canRedo) {
  await chart.redo()
}

// Clear history
chart.clearHistory()

// Listen for history changes to update UI buttons
chart.addEventListener('history-change', (e) => {
  const { canUndo, canRedo, historyLength } = e.detail
  undoButton.disabled = !canUndo
  redoButton.disabled = !canRedo
})
```

---

## Interactive Dependency Line Operations & Auto-Scheduling

Task dependencies support all four relationship types (`FS`, `SS`, `FF`, `SF`) with lag/lead minutes (`lag`), topological cascade auto-scheduling, click/double-click/right-click interactions, highlight selection, and one-click or keyboard deletion.

### Configuration

```typescript
chart.option = {
  calendar: {
    start: new Date('2026-04-01'),
    end: new Date('2026-04-30'),
    pxPerDay: 40,
    calendarMode: 'weekends-holidays', // 'calendar' (default) | 'weekends' | 'weekends-holidays'
    // nonWorkingDays: [0, 6], // Non-working day-of-week indices (default: [0, 6])
    // isHoliday: (date) => false, // Custom holiday checker (returns boolean or { name, color })
  },
  dependency: {
    lineStyle: 'orthogonal', // 'orthogonal' or 'curve'
    showArrows: true,
    showConnectors: true,
    creatable: true, // Allow creating links via connector drag (default: true)
    deletable: true, // Allow deleting links (default: true)
    showDeleteButton: true, // Show "×" delete button on selected link (default: true)
    autoSchedule: true, // Automatically cascade date changes to successor tasks (default: false)
    scheduleMode: 'push-only', // 'push-only' (default) | 'strict'
    respectMovable: true, // Respect task.movable ('none' | 'y') during cascade (default: true)
  },
}
```

### Events & Methods

```typescript
// Selection event
chart.addEventListener('dependency-select', (e) => {
  const { selected } = e.detail
  if (selected) {
    console.log(`Selected dependency: ${selected.sourceTaskId} -> ${selected.targetTaskId}`)
  } else {
    console.log('Dependency deselected')
  }
})

// Click, double-click, and right-click (contextmenu) on a dependency line
chart.addEventListener('dependency-click', (e) => {
  const { sourceTaskId, targetTaskId, event } = e.detail
  console.log(`Dependency ${event.type}: ${sourceTaskId} -> ${targetTaskId}`)
})

// Deletion event
chart.addEventListener('dependency-delete', (e) => {
  const { sourceTaskId, targetTaskId } = e.detail
  console.log(`Dependency deleted: ${sourceTaskId} -> ${targetTaskId}`)
})

// Programmatic deletion
chart.triggerDependencyDelete('task-1', 'task-2')

// Programmatic auto-scheduling recalculation
const updatedTaskIds = chart.autoSchedule()
```

---

## Time Ranges, Progress Line & Schedule Float Types

### GanttChartTimeRange / TimeRangeClickEventDetail

```typescript
export type GanttTimeRangeLabelPosition = 'header' | 'body-top' | 'both' | 'none'

export interface GanttChartTimeRange {
  id: string
  name?: string
  start: Date
  end: Date
  color?: string
  borderColor?: string
  borderStyle?: 'solid' | 'dashed' | 'none'
  textColor?: string
  pattern?: 'none' | 'hatched' | GanttTaskPattern
  labelPosition?: GanttTimeRangeLabelPosition
  interactive?: boolean
  style?: string
  meta?: Record<string, unknown>
}

export interface TimeRangeClickEventDetail {
  timeRange: GanttChartTimeRange
  event: MouseEvent
}
```

### GanttChartOptionProgressLine / ProgressLineReport

```typescript
export type ProgressLinePointStatus = 'behind' | 'ahead' | 'on-track' | 'skipped'

export interface GanttProgressLineSeries {
  id?: string
  label?: string
  baseDate?: Date
  color?: string
  behindColor?: string
  aheadColor?: string
  baseLineColor?: string
  strokeWidth?: number
  strokeDasharray?: string
  pointRadius?: number
}

export interface GanttChartOptionProgressLine extends GanttProgressLineSeries {
  enabled?: boolean
  lines?: GanttProgressLineSeries[]
  alignToDayStart?: boolean
  showBaseLine?: boolean
  colorByStatus?: boolean
  useWorkingDays?: boolean
  bendFutureCompleted?: boolean
  includeSummaryRows?: boolean
  aggregateCollapsedParents?: boolean
  skipFilteredOut?: boolean
  showTooltip?: boolean
}
```

### GanttChartOptionFloat / TaskFloatInfo / ScheduleFloatResult

```typescript
export type GanttFloatDisplayMode = 'total' | 'free' | 'both'

export interface GanttChartOptionFloat {
  enabled?: boolean
  mode?: GanttFloatDisplayMode
  includeIndependentTasks?: boolean
  respectConstraints?: boolean
  respectDeadlines?: boolean
  projectEndDate?: Date
  totalFloatColor?: string
  freeFloatColor?: string
  negativeFloatColor?: string
  showLabel?: boolean
  showTooltip?: boolean
}

export interface TaskFloatInfo {
  taskId: string
  earlyStartMs: number
  earlyFinishMs: number
  lateStartMs: number
  lateFinishMs: number
  totalFloatMs: number
  freeFloatMs: number
  totalFloatDays: number
  freeFloatDays: number
  totalFloatWorkingDays?: number
  freeFloatWorkingDays?: number
  totalFloatEndDate: Date
  freeFloatEndDate: Date
  isCritical: boolean
  isNegative: boolean
  isConnected: boolean
}

export interface ScheduleFloatResult {
  floats: Map<string, TaskFloatInfo>
  criticalTaskIds: Set<string>
  projectEndMs: number
  hasCycle: boolean
  cyclicTaskIds: Set<string>
}
```


---

## v1.12.0 Additions API Reference

### `GanttChartOptionTooltip` (`option.tooltip`)

```typescript
export interface GanttChartOptionTooltip {
  enabled?: boolean
  delay?: number
  position?: 'bar-center' | 'cursor'
  interactive?: boolean | ((task: GanttTask) => boolean)
  hideDelay?: number
  viewportMargin?: number
  showHolidayTooltip?: boolean
}
```

### Sticky Bar Labels (`option.bar.stickyLabel` / `task.stickyLabel`)

- `option.bar.stickyLabel?: boolean` (default: `false`)
- `task.stickyLabel?: boolean` (per-task override)

### Navigation, Viewport & Tooltip Control Methods

- `chart.scrollToDate(date: Date, options?: ScrollToDateOptions): void`
- `chart.scrollToToday(options?: ScrollToDateOptions): void`
- `chart.scrollToRow(rowId: string, options?: ScrollToRowOptions): boolean`
- `chart.expandToRow(rowId: string, options?: ExpandToRowOptions): boolean`
- `chart.getViewportState(): GanttViewportState`
- `chart.hideTooltip(): void`

### Custom Rendering Context & Grid Editor Extensions

- `customRendering.barContent(task, context?: BarContentRenderContext)`
- `customRendering.tooltip(task, context?: TooltipRenderContext)`
- `customRendering.rowHeaderContent(row, context?: RowHeaderRenderContext)`
- `GanttCellEditorContext.onChange?: (currentValue: any) => void` / `theme?: 'light' | 'dark'`
- Built-in grid cell editor: `GanttColumn.editor = 'multiselect'`

### Exposed Shadow DOM `::part()` Targets

`scroll-container`, `calendar`, `calendar-header`, `calendar-cell`, `row`, `row-header`, `grid-cell`, `grid-footer`, `bar`, `bar-label`, `progress-bar`, `baseline-bar`, `float-bar`, `deadline-marker`, `milestone`, `marker`, `time-range`, `tooltip`, `drag-overlay`, `minimap`, `dependency-svg`, `progress-line-svg`

### Pure Utils Subpath Export & DST-Safe Date Utilities

- Subpath import: `import { computeScheduleFloats, diffCalendarDays } from '@mogura/moguchart-core/utils'`
- `diffCalendarDays(start: Date, end: Date): number`
- `diffExactCalendarDays(start: Date, end: Date): number`
- `addCalendarDays(date: Date, days: number): Date`
- Single-source event map: `GanttChartEventMap`, `GANTT_CHART_EVENT_NAMES`
- Extensible metadata fields: `GanttTask.meta`, `GanttRow.meta`, `GanttMarker.meta`
- Localized history command dictionary: `MoguchartLocale.history`, `getHistoryLocale(locale)`
