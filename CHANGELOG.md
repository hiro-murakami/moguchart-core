# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.12.0] - 2027-01-02

### Added

- **Enhanced Tooltip Engine (`option.tooltip`) & Holiday Tooltips**:
  - Added `GanttChartOptionTooltip` (`enabled`, `delay`, `position: 'bar-center' | 'cursor'`, `interactive: boolean | ((task) => boolean)`, `hideDelay`, `viewportMargin`, `showHolidayTooltip`) with full backward compatibility with `option.showTooltip` / `option.tooltipDelay`.
  - Added cursor-tracking X positioning with direct DOM updates (zero Lit re-renders) and viewport clamping (`ResizeObserver`), hover-retained interactive tooltips with transparent hover bridge, native holiday name tooltips on calendar day cells, and public `chart.hideTooltip()` API.
- **Sticky Bar Labels for Long-Duration Tasks (`option.bar.stickyLabel` / `task.stickyLabel`)**:
  - Added opt-in sticky bar labels that track the visible left edge (synced to `--moguchart-row-header-width`) while horizontally scrolling long task bars, automatically reverting to standard placement during PNG/PDF export.
- **Navigation & Viewport Public APIs**:
  - Added `scrollToDate()`, `scrollToToday()`, `scrollToRow()`, `expandToRow()`, and `getViewportState()` to `GanttChartElement` (extracted into `ViewportController`) and exposed them along with `hideTooltip()`, `clearTooltip()`, `getDateX()`, and `getScrollContainer()` in `@mogura/moguchart-vue`.
- **Developer Experience, Styling & Grid Editor Enhancements**:
  - Exposed Shadow DOM **`::part()`** attributes (`scroll-container`, `calendar`, `calendar-header`, `calendar-cell`, `row`, `row-header`, `grid-cell`, `grid-footer`, `bar`, `bar-label`, `progress-bar`, `baseline-bar`, `float-bar`, `deadline-marker`, `milestone`, `marker`, `time-range`, `tooltip`, `drag-overlay`, `minimap`, `dependency-svg`, `progress-line-svg`) with `exportparts` forwarding.
  - Added second-argument render context (`isExporting`, `theme`, `option`, `row`, `width`, `level`, `wbsCode`) to `customRendering.barContent`, `customRendering.tooltip`, and `customRendering.rowHeaderContent`.
  - Added `onChange` and `theme` to `GanttCellEditorContext`, and introduced the built-in **`editor: 'multiselect'`** grid cell editor (searchable checkbox popover with chip display and keyboard navigation).
  - Added single-source `GanttChartEventMap` & `GANTT_CHART_EVENT_NAMES` with typed `addEventListener` / `removeEventListener` overloads on `GanttChartElement`, unified `meta?: Record<string, unknown>` across `GanttTask`, `GanttRow`, and `GanttMarker`, and added `@mogura/moguchart-core/utils` pure calculation subpath export (~26 KB gzip).
  - Added full `MoguchartLocale.history` localization for all Undo/Redo command descriptions across `jaLocale` and `enLocale`.
  - Added DST-safe calendar date utilities (`diffCalendarDays`, `diffExactCalendarDays`, `addCalendarDays`) and applied them across coordinate, duration, and working-day calculations.
- **Export & Excel Plugin Feature Parity**:
  - **`@mogura/moguchart-plugin-excel`**: Added built-in column keys (`workingDays`, `deadline`, `totalFloat`, `freeFloat`, `baselineStart`, `baselineEnd`), `respectFilter`, `respectCollapsed`, custom `nonWorkingDays` inheritance, holiday metadata colors, and `showTimeRanges` support across `ja` / `en` / `zh` locales.
  - **`@mogura/moguchart-plugin-export`**: Added multi-page tiled PDF export (`pageSize: 'a4' | 'a3' | 'letter'`, `orientation`, `repeatCalendarHeader`, `repeatRowHeader`, `margin`), `computePdfTileLayout()`, and `resolveSafeExportScale()` canvas dimension guard.
- **Keyboard Enhancements**:
  - Added `Ctrl/Cmd + + / -` zoom keyboard shortcuts, `Alt + Shift + ArrowLeft / ArrowRight` task keyboard resizing (with constraint clamping, auto-schedule, and Undo/Redo), and `Home` / `End` / `PageUp` / `PageDown` grid cell navigation.

### Changed

- **Component Refactoring & Wrapper Parity Guards**:
  - Extracted static CSS modules (`gantt-bar-styles.ts`, `gantt-row-styles.ts`, `gantt-calendar-styles.ts`), `gantt-row-editor.ts`, and `ViewportController` to reduce component complexity while preserving 100% API compatibility.
  - Added automated 1:1 event parity tests between `@mogura/moguchart-core`, `@mogura/moguchart-react`, and `@mogura/moguchart-vue`.

### Fixed

- **Export Plugin CORS, Shadow DOM Image Waiting & Blob URL PNG Download (`@mogura/moguchart-plugin-export`)**: Enabled `useCORS: true` in `html2canvas` rendering, awaited child Lit element rendering and all `<img>` load/decode completion across nested Shadow DOM trees before capturing, and switched PNG download triggering to Blob URLs for reliable downloads of large images.
- **Keyboard Task Move Undo/Redo Recording**: Fixed `Shift + Arrow` task movement in `KeyboardController` to record commands via `applyRowsChangeWithCommand()` instead of mutating `rows` directly.
- **Unmount Lifecycle Safety**: Added active session cleanup registries in `gantt-bar`, `gantt-calendar`, and `gantt-row` to guarantee removal of global window listeners, auto-scroll timers, and floating editor popovers on `disconnectedCallback`.

---

## [1.11.0] - 2026-12-29

### Added

- **Timeline Time Range Highlight Bands (`calendar.timeRanges`)**:
  - Added `calendar.timeRanges` support to highlight periods such as sprints, integration testing windows, and release freezes across the timeline with configurable header/body labels, solid/hatched background patterns, border styles, minimap rendering, and click events.
  - Exported `resolveVisibleTimeRanges`, `getTimeRangePatternCss`, and `ResolvedTimeRange`.
- **Progress Line / Inazuma Line (`option.progressLine`)**:
  - Added progress line overlay (`gantt-chart-progress-line-svg`) with working-day calculation, WBS collapsed parent aggregation, multi-series support, virtual-scroll SVG rendering, tooltips, and report APIs.
  - Exported `calculateTaskProgressVariance`, `resolveProgressLineSeriesList`, `computeProgressLine`, `computeAllProgressLines`, and related types.
- **CPM Schedule Float / Slack Calculation & Visualization (`option.float`)**:
  - Added Total Float and Free Float calculation and bar visualization, built-in `totalFloat` / `freeFloat` multi-column grid columns, float details in task tooltips, and public `getTaskFloats` / `getTaskFloat` APIs.
  - Exported `computeScheduleFloats`, `computeAllowedFinishMs`, and `ComputeScheduleFloatsOptions`.
- **React & Vue Wrapper Updates / Docs / Tests**:
  - Exposed the new options, events, and public APIs in `@mogura/moguchart-react` and `@mogura/moguchart-vue`.
  - Updated demo UI, unit/performance tests (`float.test.ts`, `progress-line.test.ts`, `time-ranges.test.ts`, `performance.test.ts`), READMEs, and API documentation.

### Fixed

- **Time Range Label Layering & Progress Line Point Accessibility**:
  - Moved the time range header ribbon to the top of the calendar header with an opaque tinted background to prevent date-number overlap.
  - Rendered body-top time range labels in a dedicated z-index layer above task and summary bars.
  - Added `role="button"`, `tabindex="0"`, `aria-label`, and keyboard activation to progress line vertex markers.

---

## [1.10.1] - 2026-12-20

### Changed

- **Core Rendering, Interaction & Algorithm Performance Optimizations (`@mogura/moguchart-core`)**:
  - Memoized `displayRows`, filter results, grid column layouts, WBS metadata, footer summaries, critical path, and row layouts with prop localization to `gantt-row`.
  - Optimized auto-summary calculation to `O(N)` bottom-up DFS with cycle protection.
  - Virtualized dependency SVG lines by viewport, cached path geometry, reused critical path sets, and delegated SVG pointer/mouse events.
  - Synced minimap viewport and grid horizontal scroll directly via DOM without triggering full chart re-renders or Canvas redraws.
  - Shared row background cells and month grid lines across rows via module-level LRU caching, and moved dynamic theme rules to static styles with memoized CSS custom properties.
  - Eliminated unnecessary re-renders and layout reflows during cursor line movement, task drag/resize/progress/deadline editing, marquee selection, hidden tooltip updates, and plugin hook execution.
  - Optimized core algorithms including Schwartzian transform hierarchical sorting, `O(depth)` `canDropRow`, `O(N)` descendant filtering & tree level memoization, binary search row lookup, non-working-day checker memoization, and arithmetic month-days calculation.
  - Expanded performance regression and cache invalidation test coverage (`performance.test.ts`).

### Fixed

- **Prevent Progress Handle Knob from Overlapping Resize Handles (`gantt-bar`)**:
  - Offset the progress handle knob below (or flipped above when bottom clearance is insufficient) the task bar so it no longer overlaps left/right resize handles at 0% or 100% progress, dimmed the knob while hovering resize handles, and hid the vertical indicator line at bar edges when idle.

---

## [1.10.0] - 2026-11-21

### Added

- **WBS-Aware Filtering & Search Engine (`option.filter` / `setFilter` / `filter-change`)**:
  - Added `GanttFilterConfig` (`option.filter`) supporting case-insensitive substring text search (`query` / `fields` across row names, task names, WBS codes, visible grid columns, and custom fields), built-in status filters (`status: 'all' | 'incomplete' | 'completed' | 'overdue' | 'inProgress'`), task kind filters (`taskTypes: Array<'task' | 'milestone' | 'summary'>`), overlapping date ranges (`dateRange`), and custom row predicates (`predicate`).
  - Supported two non-matching display modes: `'hide'` (hides unmatched rows while preserving WBS ancestor chains and optionally auto-expanding matched collapsed parents via `autoExpandMatches`) and `'dim'` (keeps all rows visible while dimming unmatched rows/tasks via `_isFilteredOut: true`), plus `includeDescendantsOfMatchedParent`.
  - Added public methods `chart.setFilter(filter)`, `chart.clearFilter()`, `chart.getFilter()`, and `chart.getFilterResult()` (also exposed on `@mogura/moguchart-vue` `GanttChartPublicApi`), along with the `filter-change` event (`FilterChangeEventDetail`, `onFilterChange` in `@mogura/moguchart-react`, `@filter-change` in `@mogura/moguchart-vue`).
  - Exported pure evaluation utilities `evaluateRowFilter`, `isFilterConfigActive`, and related filter types.
- **Multi-Column Data Grid: Left-Pinned (Frozen) Columns (`GanttColumn.pinned`) & Excel Frozen Pane Sync**:
  - Added `GanttColumn.pinned?: 'left' | boolean` to keep designated columns (e.g., WBS code, Task Name) sticky on the left while horizontally scrolling remaining grid columns in a 2-pane layout (automatically preventing drag-and-drop column reordering across the pinned/scrollable boundary).
  - Exported `isGridColumnPinned` and `partitionGridColumns` (`PartitionedGridColumns`).
  - `@mogura/moguchart-plugin-excel`: Added `ExcelExportColumn.pinned?: 'left' | boolean` and `ExportExcelOptions.frozenColumns?: number`, automatically synchronizing Excel worksheet frozen columns (`xSplit`) with `chart.option.grid.columns` pinned columns when unspecified.
- **Built-in Dependency Edit Popover, On-Line Edit Button & Programmatic Dependency Updates (`option.dependency` / `dependency-edit` / `dependency-update`)**:
  - Added a built-in dependency editing popover (`enableEditPopover?: boolean`, default: `true`; `editPopoverTrigger?: 'dblclick' | 'click'`, default: `'dblclick'`) and an on-line edit (pencil) button on selected dependency lines (`showEditButton?: boolean`) to interactively edit relationship types (`FS` / `SS` / `FF` / `SF`) and lag/lead durations (with automatic unit adaptation across days, hours, minutes, and months) or delete links.
  - Combining `enableEditPopover: false` with `showEditButton: true` (or calling `preventDefault()` on the cancelable `dependency-edit` event) allows host applications to open custom edit dialogs without displaying the built-in popover.
  - Added public methods `chart.updateDependency(sourceTaskId, targetTaskId, updates)` (with Undo / Redo `'dependency-update'` command tracking and optional auto-scheduling cascade), `chart.openDependencyEditPopover(sourceTaskId, targetTaskId)`, and `chart.closeDependencyEditPopover()` (also exposed on `@mogura/moguchart-vue` `GanttChartPublicApi` alongside `clearSelection` and `clearDependencySelection`).
  - Added `dependency-edit` (`DependencyEditEventDetail`) and `dependency-update` (`DependencyUpdateEventDetail`) events across `GanttChartElement`, `@mogura/moguchart-react` (`onDependencyEdit`, `onDependencyUpdate`), and `@mogura/moguchart-vue` (`@dependency-edit`, `@dependency-update`), plus `beforeDependencyUpdate` / `afterDependencyUpdate` plugin hooks and `MoguchartLocale.dependencyPopover`.
- **Interactive Timeline Task Creation (`option.taskCreation` / `task-create`)**:
  - Added `option.taskCreation?: boolean | GanttChartOptionTaskCreation` (`enabled`, `trigger: 'alt-drag-or-dblclick' | 'alt-drag' | 'dblclick' | 'drag'`, `defaultDurationMinutes`, `defaultTaskName`, `defaultBarColor`, `allowOnSummaryRow`, `createTask` factory) to create new tasks directly on empty timeline areas via `Alt(Option) + Drag` (with live ghost bar preview and grid snapping) or double-click.
  - Integrated with Undo / Redo command history (`'task-create'`), `task-create` event (`TaskCreateEventDetail`, React `onTaskCreate`, Vue `@task-create`), cancellable `beforeTaskCreate` / `afterTaskCreate` plugin hooks, `resolveTaskCreationConfig` helper, and `MoguchartLocale.taskCreation`.
- **Semantic Zoom (Continuous Multi-Scale Timeline Transitions: `option.zoom.semanticScale`)**:
  - Added `option.zoom.semanticScale?: boolean | GanttSemanticZoomConfig` to seamlessly transition calendar granularity across `Month ⇄ Week ⇄ Day ⇄ Hour` scales during wheel, pinch, shortcut, and programmatic zooming while keeping the cursor/pinch anchor point fixed and automatically adapting `snapDuration` (`autoSnapDuration`).
  - Added `ZoomChangeEventDetail.semanticScale`, `chart.activeSemanticScale` / `chart.effectiveSnapDuration` getters, and exported semantic zoom helpers (`DAYS_PER_MONTH`, `DEFAULT_SEMANTIC_SCALES`, `resolveSemanticZoomConfig`, `resolveSemanticScale`).
- **WAI-ARIA Accessibility (`treegrid` Roles, Attributes & Localized Labels)**:
  - Implemented WAI-ARIA roles and attributes across `gantt-chart` (`role="treegrid"`, `aria-multiselectable`, `aria-label`, `aria-rowcount`, `aria-colcount`), `gantt-calendar` headers (`role="columnheader"`, `aria-colindex`, `aria-sort`), `gantt-row` (`role="row"`, `aria-rowindex`, `aria-level`, `aria-expanded`, `aria-selected`, tree toggle buttons, `role="gridcell"`), and `gantt-bar` (`role="button"`, `aria-label`, progress `role="progressbar"` / `aria-valuenow`), with localized ARIA labels in `MoguchartLocale.aria` (`jaLocale` / `enLocale`).

### Changed

- **Zero External Runtime Dependencies (Except `lit` Peer Dependency)**:
  - Removed `dayjs` and `lodash-es` runtime dependencies from `@mogura/moguchart-core`, replacing them with lightweight built-in native date formatting/parsing and `throttle` utilities to reduce bundle footprint.

### Fixed

- **ESM Relative Module Specifiers for Node16 / NodeNext TypeScript Compatibility (Fixes #2)**:
  - Added explicit `.js` file extensions to all relative `import` / `export` specifiers across all published packages (`core`, `plugin-export`, `plugin-excel`, `react`, `vue`) and updated `tsconfig.build.json` to `module: "NodeNext"` / `moduleResolution: "NodeNext"` so emitted `.d.ts` declarations compile cleanly in strict `node16` / `nodenext` consumer projects.
- **Prevent Outer Page Scroll Jump on Chart & Inline Editor Focus**:
  - Updated host focus (`pointerdown`, `applyRowsChangeWithCommand`) and inline/custom grid cell editor focus (`GanttRowElement`) to use `focus({ preventScroll: true })`, preventing unintended scrolling of the outer host page when interacting with embedded charts.

---

## [1.9.0] - 2026-11-14

### Added

- **Task Deadlines (Due-Date Markers), Drag Editing & Scheduling Constraints (`task.deadline`, `task.constraintType`, `task.constraintDate`)**:
  - **Deadline Marker Rendering, Interactive Dragging & Overdue Highlighting (`option.deadline` / `task.deadline`)**:
    - Added `GanttTask.deadline?: Date` to render vertical bracket/arrow deadline markers (`⇥`, `.deadline-marker`) and dashed connector lines (`.deadline-connector`) on timelines (excluding summary tasks).
    - Automatically highlights overdue task bars (`.task-overdue`) and displays overdue day badges (`+Xd`, `.deadline-overdue-badge`) when `task.end > task.deadline`.
    - **Interactive Deadline Drag-and-Drop**: Enabled horizontal dragging of deadline markers directly on the timeline (`option.deadline.editable?: boolean`, default: `true`; disabled in `readOnly` mode), dispatching `task-deadline-change` (`TaskDeadlineChangeEventDetail`, `onTaskDeadlineChange` in `@mogura/moguchart-react`, `@task-deadline-change` in `@mogura/moguchart-vue`) with full Undo / Redo command history (`'task-deadline'`) integration.
    - Added `option.deadline?: GanttChartOptionDeadline` (`enabled`, `color`, `overdueColor`, `highlightOverdue`, `showConnector`, `showOverdueBadge`, `showTooltip`, `editable`).
    - Exported `calculateTaskDeadline(task)` utility function and added localized deadline/overdue/remaining-days fields in built-in tooltips (`jaLocale` / `enLocale`).
  - **Scheduling Constraints (`SNET` / `FNLT`) Auto-Scheduling, Drag Boundary Shade Guide & Drop Clamping (`task.constraintType` / `task.constraintDate` / `option.constraint`)**:
    - Added `TaskConstraintType = 'SNET' | 'FNLT'` (`SNET`: Start No Earlier Than, `FNLT`: Finish No Later Than) and `task.constraintDate?: Date` on `GanttTask`.
    - Extended `propagateAutoSchedule` to evaluate task-level `SNET` / `FNLT` constraints alongside predecessor dependencies (in both calendar and working-day modes) and cascade updates downstream.
    - **Interactive Drag Boundary Shade & Automatic Clamping**: Built-in timeline overlay displaying diagonal out-of-bounds shading, dashed boundary lines, and viewport-clamped badges during single-task move/resize and multi-task move (highlighting violations in red), with automatic clamping to `SNET` / `FNLT` boundaries on drop/resize and `Shift+Arrow` keyboard movement even when `autoSchedule` is disabled (`option.constraint?: GanttChartOptionConstraint`: `enabled`, `showDragGuide`, `clampOnDrop`, `showTooltip`).
    - Exported constraint utilities (`extractTaskConstraint`, `formatConstraintDateLabel`, `buildConstraintBadgeText`, `resolveEffectiveSnetDate`, `clampMovedTaskDates`, `clampResizedTaskDates`) and added localized constraint labels in `jaLocale` and `enLocale`.
  - **Built-in `'deadline'` Column in Multi-Column Data Grid**:
    - Added `'deadline'` (`期限` / `Deadline`) to `GanttBuiltinColumnId`, supporting granularity-aware formatting, red overdue highlighting, hierarchical sorting, footer max-deadline aggregation, TSV copy & paste, and double-click inline date editing (including clearing deadlines when committed empty).
- **Multi-Column Data Grid Enhancements: Hierarchical Sorting, Sticky Summary Footer & Spreadsheet Cell Selection / TSV Copy-Paste**:
  - **Hierarchical Column Sorting (`option.grid.sortable` / `sortState` / `column-sort`)**:
    - Clicking column headers cycles through `asc (▲)` → `desc (▼)` → `none`, sorting sibling rows within each WBS parent hierarchy while preserving tree structure (with natural numeric WBS code sorting via `compareWbsCodes`).
    - Added `option.grid.sortable?: boolean` (default: `true`), `option.grid.sortState?: GridSortState | null`, per-column `GanttColumn.sortable?: boolean` (default: `true`), and custom `GanttColumn.comparator`.
    - Added public methods `chart.sortByColumn(columnId, direction?)` and `chart.getSortState()` (also exposed on `@mogura/moguchart-vue` `GanttChartPublicApi`), plus `column-sort` event (`ColumnSortEventDetail`, React `onColumnSort`, Vue `@column-sort`).
    - Exported `compareWbsCodes`, `compareGridRowValues`, and `sortGridRowsHierarchically` utilities.
  - **Sticky Summary Footer Row (`option.grid.showFooter` / `footerLabel`)**:
    - Added `option.grid.showFooter?: boolean` (default: `false`) and `option.grid.footerLabel?: string` to render a sticky summary footer row (`.grid-footer`) aggregating total tasks, earliest start date, latest end date, total duration, total working days, average progress, and latest deadline.
    - Added per-column `footerValueGetter`, `footerFormatter`, and `renderFooterCell` on `GanttColumn`, and exported `calculateGridFooterSummary`, `getGridFooterCellValue`, and `formatGridFooterCellValue`.
  - **Spreadsheet-Style Cell Range Selection & Clipboard TSV Copy-Paste (`option.grid.cellSelection`)**:
    - Added single-cell click selection, `Shift + Click` / drag rectangular range selection, arrow-key (and `Shift + Arrow`) selection movement/extension, `Enter` / `F2` to start inline editing, and `Escape` to clear selection (`option.grid.cellSelection?: boolean`, default: `true`).
    - Added `Ctrl+C` / `Cmd+C` TSV clipboard copy and `Ctrl+V` / `Cmd+V` batch TSV paste from Excel / Google Sheets (recorded as a single batch Undo / Redo command).
    - Added public methods `chart.selectGridCells(range)`, `chart.getSelectedGridCells()`, `chart.moveGridCellSelection(dRow, dCol, extendRange, wrapRow?)`, `chart.copySelectedCellsToTsv()`, and `chart.pasteTsvToCells(tsv, targetRowId?, targetColumnId?)` (also exposed on `@mogura/moguchart-vue`).
    - Added `cell-selection-change` (`CellSelectionChangeEventDetail`), `cell-copy` (`CellCopyEventDetail`), and `cell-paste` (`CellPasteEventDetail`) events across `GanttChartElement`, `@mogura/moguchart-react` (`onCellSelectionChange`, `onCellCopy`, `onCellPaste`), and `@mogura/moguchart-vue` (`@cell-selection-change`, `@cell-copy`, `@cell-paste`).
    - Exported `resolveGridCellRange`, `formatGridRangeToTsv`, and `parseTsvString` utilities.
- **Security Hardening & Defensive Validation**:
  - Added and exported `sanitizeCssValue` and `sanitizeInlineStyle` to strip CSS injection tokens and external references (`url(...)`, etc.) across task bars, markers, custom holiday colors, and grid cell styles.
  - Added `MAX_CALENDAR_DAYS` (`36525` days) upper bound to prevent memory exhaustion / browser freezes on extreme calendar date ranges.
  - Added prototype-pollution guards (`isUnsafePropertyKey`) for grid `field` dot-path resolution/updates and spreadsheet formula sanitization (`sanitizeSpreadsheetFormula`) for TSV copy output.
  - `@mogura/moguchart-plugin-excel`: Added `sanitizeFormulas?: boolean` (default: `true`, `sanitizeExcelFormulaString`) to neutralize leading formula trigger characters (`=`, `+`, `-`, `@`) in string cells, and `MAX_EXCEL_TIMELINE_COLUMNS` (`16000` columns) upper bound.

### Fixed

- **Drag-and-Drop Interaction & Text Selection Prevention**:
  - Added `user-select: none` styling across `GanttBar` and `GanttRow` components, prevented native HTML5 `dragstart` inside task bar content, and cleared accidental text selection on double-click.
  - Updated `RowReorderController` to ignore native text drag events when no row reorder drag is active.
- **Task Bar Label Text Color Inheritance & Shadow Cleanup**:
  - Enforced `color: inherit !important` on bar labels and removed redundant `!important` text-shadow declarations for clearer readability.
- **Dependency Security Overrides**:
  - Updated `pnpm-workspace.yaml` security overrides (`uuid`, `glob`, `minimatch`) and hardened `.github/workflows/release.yml`.

---

## [1.8.0] - 2026-11-07

### Added

- **Multi-Column Data Grid: Column Drag-and-Drop Reordering (`option.grid.reorderable` / `column-reorder`)**:
  - Added drag-and-drop column header reordering so users can rearrange grid columns interactively.
  - Added `option.grid.reorderable?: boolean` (default: `true`) for grid-wide control and `GanttColumn.reorderable?: boolean` (default: `true`) for per-column lock control.
  - Rendered synchronized vertical drop indicator lines (`.drop-target-left` / `.drop-target-right`) across both calendar column headers and grid row cells during column drag.
  - Added `column-reorder` custom event (`ColumnReorderEventDetail`: `{ columnId, targetColumnId, position, columns, columnIds }`) on `GanttChartElement`, `@mogura/moguchart-react` (`onColumnReorder`), and `@mogura/moguchart-vue` (`@column-reorder`).
  - Exported pure helper utility `reorderGridColumns(columns, sourceColumnId, targetColumnId, position)`.
- **Multi-Column Data Grid: Continuous Keyboard Cell Edit Navigation (`Tab` / `Shift+Tab` / `Enter` / `Shift+Enter` & `navigateCellEdit`)**:
  - Added spreadsheet-style keyboard navigation while inline editing grid cells:
    - `Tab` (`'next'`): Commit current edit and move to the next editable cell to the right (wrapping to the first editable cell of the next row at row end).
    - `Shift + Tab` (`'prev'`): Commit current edit and move to the previous editable cell to the left (wrapping to the last editable cell of the previous row at row start).
    - `Enter` (`'down'`): Commit current edit and move to the editable cell in the same column on the next row below.
    - `Shift + Enter` (`'up'`): Commit current edit and move to the editable cell in the same column on the previous row above.
  - Automatically skips read-only cells (`wbs`, summary/multi-task aggregated cells, milestone `duration`/`workingDays`/`progress`, or `editable: false` columns) and automatically scrolls both the grid horizontally and the chart vertically (`scrollGridCellIntoView`) to bring off-screen or virtualized target cells into view before starting inline editing.
  - Added `chart.navigateCellEdit(fromRowId, fromColumnId, direction)` public method on `GanttChartElement` and `@mogura/moguchart-vue` (`GanttChartPublicApi`).
  - Extended `chart.commitCellEdit(overrideValue?, navigationDirection?)` and `GanttCellEditorContext.commit(newValue, navigationDirection?)` to support optional `GridCellNavigationDirection` (`'next' | 'prev' | 'down' | 'up'`).
  - Exported `findAdjacentEditableCell(displayRows, allRows, columns, currentRowId, currentColumnId, direction, gridEditable?)` helper utility.
- **X-Axis (Horizontal Timeline) Virtual Scrolling & Sparse Background Rendering (`option.calendar.virtualScrollX`)**:
  - Added `option.calendar.virtualScrollX?: boolean` (default: `true`) to maintain smooth rendering performance across multi-year timelines.
  - Automatically culls off-screen calendar header cells (quarters, months, weeks, days, hours), row background cells, task bars, markers, and vertical milestone lines outside the horizontal viewport + overscan range (automatically disabled during image/PDF exports when `isExporting: true`).
  - Introduced sparse DOM rendering in `GanttRowBackgroundElement` so standard mode only renders colored cells (weekends, holidays, custom non-working weekdays) with absolute positioning, drastically reducing DOM node count.
- **Quarter (`Q1`–`Q4`) Calendar Header & Fiscal Year Configuration**:
  - Added top-tier quarter header options to `option.calendar`:
    - `showQuarters?: boolean` (default: `false`)
    - `quarterStartMonth?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12` (fiscal year start month: e.g., `1` for calendar year, `4` for April FY, `10` for October FY; default: `1`)
    - `quarterFormat?: (quarter: 1 | 2 | 3 | 4, fiscalYear: number, startDate: Date) => string` (custom label formatter)
    - `quarterTextAlign?: 'left' | 'center' | 'right'` (default: `'center'`)
  - Added `option.customRendering.calendarQuarterContent?: (context: CalendarQuarterCellContext) => string | unknown` for custom quarter cell rendering.
- **Viewport Auto-Scroll on Drag & Calendar Range Auto-Extension (`autoScrollOnDrag` / `autoExtend` / `calendar-range-change`)**:
  - Added `option.calendar.autoScrollOnDrag?: boolean` (default: `true`) to continuously auto-scroll the viewport when dragging task bars, resize handles, or dependency connectors near viewport edges.
  - Added `option.calendar.autoExtend?: boolean | GanttCalendarAutoExtendOption` (default: `false`) to automatically expand `option.calendar.start` / `option.calendar.end` when tasks are dragged, dropped, or inline-edited near or beyond timeline boundaries (with automatic scroll offset compensation when extending `start` into the past).
  - Added `calendar-range-change` custom event (`CalendarRangeChangeEventDetail`: `{ start, end, previousStart, previousEnd, direction }`) on `GanttChartElement`, `@mogura/moguchart-react` (`onCalendarRangeChange`), and `@mogura/moguchart-vue` (`@calendar-range-change`).
- **Touch Device (Tablet & Mobile) Interaction Optimization (`option.touch` / Pinch Zoom / Long-Press Drag)**:
  - Added `option.touch?: GanttChartOptionTouch`:
    - `enabled?: boolean` (default: `true`)
    - `longPressDelay?: number` (long-press duration in ms before initiating task drag on 1-finger touch, default: `250`; normal 1-finger swipes scroll the chart naturally)
    - `moveSlop?: number` (movement threshold in px to cancel long-press and treat as scroll, default: `8`)
    - `pinchZoom?: boolean` (enable 2-finger pinch-in / pinch-out smooth zoom; defaults to `option.zoom?.enabled`)
    - `hapticFeedback?: boolean` (trigger `navigator.vibrate` haptic feedback upon long-press activation, default: `false`)
  - Enlarged touch hit areas and displayed visual handle indicators on touch-selected task bars (`touch-active` attribute and `@media (pointer: coarse)`), while keeping resize/progress indicators hidden on desktop mouse selection.
  - Added `chart.zoomToPercentAtPoint(percent, clientX, anchorUnits?)` public method on `GanttChartElement` and `@mogura/moguchart-vue`.
- **Expanded Plugin Lifecycle Hooks & Custom Overlay Rendering Slot (`GanttPlugin`)**:
  - Extended `GanttPlugin.hooks` with:
    - `beforeDependencyCreate` / `afterDependencyCreate` (return `false` in `beforeDependencyCreate` to cancel link creation)
    - `beforeDependencyDelete` / `afterDependencyDelete` (return `false` in `beforeDependencyDelete` to cancel link deletion)
    - `beforeCellEdit` (`BeforeCellEditHookDetail`) / `afterCellEdit` (`CellEditEventDetail`) (return `false` in `beforeCellEdit` to cancel inline grid edit)
    - `onViewportChange` (`GanttViewportState`) (invoked on scroll or zoom updates)
  - Added `renderOverlay?: (context: GanttOverlayRenderContext) => unknown` on `GanttPlugin` (and `GanttPlugin.hooks`) to render custom overlay layers (e.g., collaborative cursors, heatmaps, custom SVG annotations) inside `.plugin-overlay-layer`.

### Changed

- **Inline SVG Tree Toggle Icons in WBS Rows**:
  - Replaced platform-dependent Unicode triangle characters (`▶` / `▼`) in `.tree-toggle-btn` with crisp inline SVG icons (`svg.tree-toggle-icon`) and refined font scaling across single-column and multi-column grid modes.

---

## [1.7.0] - 2026-10-31

### Added

- **Task-Level Milestones (`task.type === 'milestone'`)**:
  - Tasks with `type: 'milestone'` now render as diamond-shaped milestone symbols (`.milestone-bar` / `.milestone-task-group`) directly on row timelines.
  - Added `option.bar.milestoneColor` (CSS color string, default: `'#8b5cf6'`) and CSS custom property `--moguchart-milestone-bar-color` for customizing the default milestone color (per-task overrides via `task.style` are also supported).
  - Automatically disables duration resize handles, progress overlays, and progress drag handles on milestone tasks while supporting drag movement, left/right connector dependency creation, single-date tooltips, drag info overlays, and diamond rendering on the 2D Canvas overview minimap.
  - Enhanced `calculateTaskLanes` to separate multiple milestone tasks placed at the exact same timestamp in the same row into distinct lanes.
  - **Multi-Column Grid & Excel Export Integration**:
    - `duration` and `workingDays` columns display `0 days` (`0日`) and are read-only for milestone rows, while `startDate` and `endDate` display the exact milestone date; inline editing either `startDate` or `endDate` synchronizes both `start` and `end` to the same timestamp without exclusive `+1 day` offsets.
    - Updated `@mogura/moguchart-plugin-excel` to export milestone durations as `0` and render `◆` markers with default purple shading (`#8B5CF6`) on timeline cells.
  - Exported `isMilestoneTask(task)` helper utility.
- **Working-Day Management, Custom Holiday Metadata & Drag Preservation**:
  - **Custom Non-Working Weekdays (`option.calendar.nonWorkingDays`)**:
    - Added `nonWorkingDays?: number[]` (`0 = Sunday .. 6 = Saturday`, default: `[0, 6]`) to `option.calendar` and `AutoScheduleOptions`, allowing custom regular off-days (e.g., `[2, 3]` for Tuesday/Wednesday) across calendar headers, row backgrounds, working-day calculations, and auto-scheduling.
  - **Per-Holiday Metadata & Custom Colors (`GanttHolidayChecker` / `GanttHolidayMeta`)**:
    - Extended `option.calendar.isHoliday` (and `isHoliday` in `@mogura/moguchart-plugin-excel`) to accept `GanttHolidayChecker`, allowing the callback to return either a `boolean` or a `{ name?: string, color?: string }` metadata object so individual holidays can render custom background colors in calendar headers and row backgrounds.
  - **Working-Day Preservation During Task Drag (`option.calendar.preserveWorkingDaysOnDrag`)**:
    - Added `preserveWorkingDaysOnDrag?: boolean` (default: `false`). When enabled, dragging a task (including multi-task batch moves) across weekends or holidays snaps its start date to the next working day and automatically stretches/shrinks its end date to preserve the original working-day duration.
  - **Built-in `workingDays` Grid Column & Tooltip Working-Day Display**:
    - Added `'workingDays'` (`稼働日` / `Working Days`) to `GanttBuiltinColumnId` in `option.grid`, supporting automatic working-day count display and inline numeric editing (automatically recalculating `task.end` across non-working days).
    - When `option.calendar.calendarMode` is `'weekends'` or `'weekends-holidays'` in day/week view, task tooltips automatically display working days alongside total calendar duration (customizable via `MoguchartLocale.tooltip.workingDays`).
  - Exported `countWorkingDays`, `addWorkingDays`, `createCustomHolidayResolver`, `resolveHolidayMeta`, and `parseLocalDateToStartOfDayMs` helper utilities.
- **External & Auto-Overflow Task Bar Label Positioning (`labelPosition`)**:
  - Added `option.bar.labelPosition` (chart-wide default) and `task.labelPosition` (per-task override) supporting `GanttBarLabelPosition` (`'inside' | 'right' | 'left' | 'auto'`):
    - `'inside'`: Renders the label inside the bar (default for normal tasks).
    - `'right'`: Renders the label outside to the right of the bar (default for milestone tasks).
    - `'left'`: Renders the label outside to the left of the bar.
    - `'auto'`: Automatically places the label outside to the right (`'right'`) when the rendered bar width is narrower than the estimated text width (`estimateTaskLabelWidth`, respecting `fontScale`), or `'inside'` when it fits.

### Changed

- **Unified Working-Day & Holiday Configuration under `option.calendar`**:
  - Moved `calendarMode` (`'calendar' | 'weekends' | 'weekends-holidays'`) to `option.calendar.calendarMode` and removed the redundant `option.dependency.calendarMode` and `option.dependency.isHoliday` properties so that calendar rendering, tooltips, multi-column grid columns, drag preservation, and auto-scheduling all share a single source of truth under `option.calendar` (`AutoScheduleOptions` passed directly to `chart.autoSchedule()` or `propagateAutoSchedule()` continues to accept `calendarMode`, `isHoliday`, and `nonWorkingDays` overrides).

---

## [1.6.0] - 2026-10-25

### Added

- **Auto-Scheduling & Extended Dependency Types (`FS` / `SS` / `FF` / `SF`) with Lag**:
  - **Extended Dependency Link Model (`GanttDependencyLink`)**:
    - `task.dependencies` (`GanttDependency[]`) now supports rich `GanttDependencyLink` objects (`{ taskId: string, type?: 'FS' | 'SS' | 'FF' | 'SF', lag?: number }`) in addition to plain task ID strings (`string`), maintaining 100% backward compatibility.
    - Support all four standard dependency relationships:
      - `FS` (Finish-to-Start, default): Successor starts after predecessor finishes (`+ lag`).
      - `SS` (Start-to-Start): Successor starts relative to predecessor start (`+ lag`).
      - `FF` (Finish-to-Finish): Successor finishes relative to predecessor finish (`+ lag`).
      - `SF` (Start-to-Finish): Successor finishes relative to predecessor start (`+ lag`).
    - Support positive lag (delay) and negative lag (lead time) in minutes (`lag`).
  - **Topological Cascade Auto-Scheduling Engine (`option.dependency.autoSchedule`)**:
    - Added `autoSchedule?: boolean` (default: `false`), `scheduleMode?: 'push-only' | 'strict'` (default: `'push-only'`), `respectMovable?: boolean` (default: `true`), `calendarMode?: 'calendar' | 'weekends' | 'weekends-holidays'` (default: `'calendar'`), and `isHoliday?: (date: Date) => boolean` (falls back to `option.calendar.isHoliday`) to `option.dependency`.
    - `'push-only'` mode shifts successor tasks forward only when a dependency constraint is violated, whereas `'strict'` mode locks successor dates strictly to predecessor dates plus lag.
    - **Working-Day & Holiday-Aware Scheduling (`calendarMode`)**: When set to `'weekends'` (skip Saturdays and Sundays) or `'weekends-holidays'` (skip weekends and holidays), successor start dates automatically snap forward to the next working day, while both task working durations and dependency lag/lead times (`lag`) are calculated and preserved in working days.
    - Automatically cascades schedule updates across downstream tasks during task bar drag/resize, multi-task batch move, keyboard `Shift + Arrow` movement, and inline grid cell editing (`startDate`, `endDate`, `duration`), recording all cascaded changes in a single atomic Undo / Redo command.
    - Added programmatic `chart.autoSchedule(changedTaskIds?, options?)` public method on `GanttChartElement` and `@mogura/moguchart-vue` (`GanttChartPublicApi`).
  - **Endpoint-Aware Dependency Rendering, Creation & Export**:
    - Orthogonal (`'orthogonal'`) and Bezier (`'curve'`) SVG dependency path builders now route from and to the appropriate left (`start`) or right (`end`) task bar endpoints based on `FS`, `SS`, `FF`, and `SF` types.
    - Dragging between left/right task bar connectors automatically infers the corresponding `type` (`'FS' | 'SS' | 'FF' | 'SF'`) and includes it in `DependencyCreateEventDetail.type`.
    - Updated `computeCriticalPath` and `@mogura/moguchart-plugin-excel` to support `GanttDependencyLink` entries (formatting non-FS dependencies such as `1 (SS)` in Excel exports).
    - Added `'dependency-update'` to `GanttCommandType` for Undo / Redo history tracking of dependency link edits.
    - Exported auto-scheduling, working-day calculation, and dependency helper utilities (`propagateAutoSchedule`, `computeRequiredStartMs`, `createNonWorkingDayChecker`, `computeWorkingDurationMs`, `snapToWorkingStartMs`, `addWorkingTimeMs`, `getDependencyTaskId`, `normalizeDependencyLink`, `endpointsToDependencyType`, `dependencyTypeToEndpoints`, `createDependencyEntry`, `hasDependencyTarget`, `removeDependencyTarget`).
- **Dependency Line Interaction & Intra-Row Lane Layout Enhancements**:
  - Supported `dblclick` and `contextmenu` (right-click) events on dependency line hit areas via `dependency-click` (inspect `e.detail.event.type` for `'click' | 'dblclick' | 'contextmenu'`).
  - Improved `calculateTaskLanes` so intra-row successor tasks connected via `FS` (`lag: 0`) with touching boundary dates (`pred.end.getTime() === succ.start.getTime()`) are separated into distinct lanes, keeping the connecting dependency line visible and clickable.
  - Refined cursor styles on dependency lines and adjusted delete button hit area radius.

### Fixed

- **Multi-Column Grid Exclusive Midnight (`00:00`) End Date Display, Duration Count & Inline Editing**:
  - Fixed `calculateRowSummaryDates`, `formatGridCellValue`, `formatGridCellEditValue`, and `applyGridCellEdit` so day-mode tasks stored with exclusive midnight end timestamps (next day `00:00`) display inclusive calendar end dates (previous day) and accurate `durationDays` counts, while preserving exclusive midnight semantics when inline editing `endDate` or `duration`.
- **Multi-Task Drag-and-Drop State Delegation & Marquee Selection in Shadow DOM**:
  - Fixed controller instance sharing between `GanttChartElement` and `DragDropController` (`TaskDragController`, `RowReorderController`) so multi-task selection is preserved and movement is applied to all selected tasks upon drop.
  - Updated `MarqueeController` to inspect `composedPath()` and sticky row header viewport bounds, preventing unintended marquee selection activation when dragging from row headers/splitters and suppressing text selection during marquee drag.
- **Multi-Column Grid Tree Toggle Button Alignment**:
  - Aligned the vertical and horizontal position of `.tree-toggle-btn` in multi-column grid mode with the classic non-grid row header.
- **Task Bar Resize Handle Priority & Progress Knob Hit Area**:
  - Prioritized task duration resize handles (`.resize-handle`) over dependency connector circles (`.connector-handle`) in overlapping edge regions.
  - Restricted the progress resize handle hit area exclusively to the bottom triangular knob so hovering or dragging the main task bar body no longer triggers accidental progress changes.

---

## [1.5.0] - 2026-10-17

### Added

- **Multi-Column Data Grid Support (WBS Table)**:
  - Added new option `option.grid` to display and interact with the row header area as a full-featured multi-column data table.
  - **Built-in Standard Columns**:
    - `wbs`: WBS hierarchical numbering code (e.g. 1, 1.1, 1.2.1).
    - `name`: Task / row title with embedded hierarchical tree indentation and expand/collapse toggle.
    - `startDate` / `startMonth` / `startDateTime`: Task start date, month, or date/time (automatically computes earliest start date for summary rows and multi-task rows).
    - `endDate` / `endMonth` / `endDateTime`: Task end date, month, or date/time (automatically computes latest end date for summary rows and multi-task rows).
    - `duration`: Duration / work span in calendar days (or formatted hours/minutes in hourly view mode).
    - `progress`: Task progress percentage (automatically computes duration-weighted average progress for summary rows and multi-task rows).
  - **Automatic View-Mode Column Adaptation**:
    - In Monthly mode (`pxPerMonth` specified), `startDate` / `endDate` headers automatically switch to `Start Month` / `End Month` (`開始月` / `終了月`) and format values as `YYYY/M` (automatically adjusting exclusive end boundary dates to display the previous month).
    - In Hourly / Time mode (`showTime: true`), `startDate` / `endDate` headers automatically switch to `Start Date/Time` / `End Date/Time` (`開始日時` / `終了日時`), displaying timestamps and time-based duration spans.
  - **Inline Cell Editing (`option.grid.editable`, `cell-edit`)**:
    - Support interactive inline cell editing triggered by double-click or single-click (`editTrigger: 'dblclick' | 'click'`).
    - Built-in editor types (`'text'`, `'number'`, `'date'`, `'datetime'`, `'month'`, `'select'`) as well as custom DOM editor factories (`editor: (context) => HTMLElement`).
    - Configurable select options (`editorOptions`), numeric bounds (`editorMin`, `editorMax`, `editorStep`), per-row/task editability predicates (`editable`), and custom value setters (`valueSetter`).
    - Automatic linkage with single-task editability settings (`task.resizable === false` or `task.movable === 'none'` disables date/duration editing; `task.progressResizable === false` disables progress editing).
    - Visual distinction between editable cells (`.grid-cell-editable`: text cursor and hover highlight) and read-only cells (`.grid-cell-readonly`: dimmed background and semi-transparent text for summary/multi-task aggregated cells and WBS codes; automatically normalized during PNG/PDF export).
    - Restricts row drag-and-drop reordering and row header tooltips in grid mode to the task name / tree cell (`.grid-cell-name`, `.grid-tree-cell`), and temporarily suppresses row reordering while inline cell editing is active to allow smooth mouse drag text selection.
    - Dispatches `cell-edit` and `rows-change` custom events upon committing changes, with full Undo / Redo history integration (`command.type === 'cell-edit'`).
    - Added programmatic editing control methods: `startCellEdit(rowId, columnId)`, `commitCellEdit(overrideValue?)`, and `cancelCellEdit()`.
  - **Custom Columns & Flexible Data Mapping**:
    - Bind arbitrary row properties using `field`, or extract and update custom values using `valueGetter(row, tasks, wbsCode)` and `valueSetter(row, newValue, tasks, column)`.
    - Format text outputs with `formatter(value, row, tasks, locale)`, or render rich `HTMLElement` / HTML strings with `renderCell(value, row, tasks, locale)`.
  - **Two-Tier Corner Header Coexistence**:
    - When both `option.grid` and `customRendering.cornerContent` are configured, the top-left corner automatically renders in a 2-tier layout with `cornerContent` in the upper row and grid column headers in the lower row.
  - **Interactive Column Drag Resizing (`column-resize`)**:
    - Intuitive drag-to-resize handles on column headers. Fires `column-resize` custom events during and upon completing resize operations, preserving user-resized widths across row interactions while also tracking programmatic `option.grid.columns` width updates.
  - **Splitter Resizing & Synchronized Independent Grid Horizontal Scrolling**:
    - Seamlessly works with the split pane resizer dividing the grid and timeline areas.
    - When column widths exceed the grid area width, independent horizontal scrolling activates via trackpad swipe, `Shift + wheel`, or vertical wheel scrolling over the grid header area, with pixel-perfect synchronization (`transform: translateX(-gridScrollLeft)`) across header and row cells.
  - **React / Vue Wrapper & Exported Utility Enhancements**:
    - Added `onColumnResize`, `onCellEdit`, and `onRowsChange` event props to `@mogura/moguchart-react`.
    - Added `@column-resize`, `@cell-edit`, and `@rows-change` emits plus `startCellEdit`, `commitCellEdit`, and `cancelCellEdit` public methods to `@mogura/moguchart-vue`.
    - Exported grid calculation and editing helper utilities (`calculateRowSummaryDates`, `normalizeGridColumns`, `getGridCellValue`, `formatGridCellValue`, `resolveColumnEditorType`, `isGridCellEditable`, `formatGridCellEditValue`, `applyGridCellEdit`).
  - **Multi-language (i18n) Synchronization & Complete Backward Compatibility**:
    - Built-in Japanese (`jaLocale`) and English (`enLocale`) column headers and duration units adapt automatically to the active chart locale.
    - When `option.grid` is omitted or disabled, the chart operates in classic single-header row name mode with zero breaking changes.

---

## [1.4.0] - 2026-10-11

### Added

- **Baseline & Schedule Variance Tracking (Plan vs. Actual Comparison)**:
  - Added support for baseline schedules (`task.baseline: GanttTaskBaseline`) allowing concurrent rendering and variance tracking of planned vs. actual project timelines within each row lane.
  - **Flexible Layout Positions (`option.baseline.position`)**:
    - `'bottom'` (default): Smartly splits the lane height to render the baseline bar underneath the actual bar without affecting row heights or virtual scrolling performance.
    - `'top'`: Renders the baseline bar above the actual task bar.
    - `'overlay'`: Renders the baseline bar directly behind the actual task bar with full height.
  - **Delay & Variance Highlighting (`highlightDelay`, `delayColor`)**:
    - Automatically identifies delayed tasks (`task.end > baseline.end`) and displays a distinctive delay accent indicator line (`.task-delayed`).
  - **Interactive Tooltip Integration**:
    - Hovering over actual or baseline bars displays the baseline duration span, planned progress, and schedule variance badges (e.g. "+3 days delayed", "2 days ahead") with multi-language support (English and Japanese).
  - **WBS Parent Summary Aggregation (`autoSummary`)**:
    - Parent summary rows automatically aggregate earliest start date, latest end date, and duration-weighted average progress from all descendant task baselines.
  - **Minimap 2D Canvas Synchronization**:
    - Baseline bars are rendered smoothly onto the bird's-eye overview minimap canvas.
  - **Exported Utility Functions**:
    - `calculateTaskDelay(task: GanttTask)`: Calculates schedule variance (delay/ahead in ms and days) for an individual task.
    - `calculateProjectBaselineSummary(rows: GanttRow[])`: Aggregates project-wide statistics including total baseline tasks, delayed tasks count, ahead tasks count, and max delay days.
- **Row Header Double-Click Content Target (`contentTarget`)**:
  - Added `contentTarget?: HTMLElement` to the `row-header-dblclick` event detail, exposing the specific row name content DOM element (excluding indentation spacers and collapse toggle icons) to simplify positioning inline rename inputs and custom floating popovers.
- **WBS Tree Toggle & Spacer Font Scaling (`--moguchart-font-scale`)**:
  - Improved `.tree-toggle-btn` and `.tree-toggle-spacer` dimensions, margins, border radius, and icon font size to dynamically scale with the CSS variable `--moguchart-font-scale` (`option.fontScale`), providing proportional WBS tree layouts under custom display scales.
- **WBS Parent Summary Opacity & Filter State Linking**:
  - When all leaf/child tasks of a summary row are filtered out (marked with `_isFilteredOut === true` or styled with `opacity: 0.x`), the parent summary task (and its baseline bar) automatically inherits a dimmed semi-transparent style (`opacity: 0.2`) and `labelStyle: 'opacity: 0.2;'`.
  - Delay accent lines (`.task-delayed`) and progress/task labels also respect the semi-transparent state (`.filtered-out`).
- **`scrollToTask` Optimization & Vue Wrapper Exposure**:
  - Added `scrollToTask(taskId: string): void` to the public API (`GanttChartPublicApi`) of `@mogura/moguchart-vue`, enabling direct programmatic scrolling to any task via template `ref`.
  - Optimized `scrollToTask` scrolling behavior by consolidating simultaneous vertical and horizontal scrolls into a single `container.scrollTo({ behavior: 'smooth' })` call, eliminating scroll stutter.
  - Added a 40px left-side margin alongside row header width during horizontal scroll for improved task visibility.
- **Interactive Demo Controls**:
  - Added live toggle controls to the demo page for Baseline visibility (ON/OFF), Delay Highlighting (ON/OFF), and Placement Position (`bottom` / `top` / `overlay`).

---

## [1.3.1] - 2026-10-01

### Fixed

- **Fix Task Progress Resize Control in Read-Only Mode**:
  - Allowed task progress changes when `task.progressResizable` is explicitly set to `true`, even if `readOnly` mode is enabled.
  - Added a guard to prevent progress changes if `task.progressResizable` is explicitly `false`.

---

## [1.3.0] - 2026-09-27

### Added

- **Excel Export Plugin (`@mogura/moguchart-plugin-excel`)**:
  - Introduced a dedicated package for exporting Gantt charts into beautifully styled Excel (`.xlsx`) files entirely within the browser.
  - **Visual Timeline Schedule Export**:
    - Task attributes positioned on the left (WBS code, Task Name, Assignee, Start Date, End Date, Duration, Progress %, and custom columns).
    - Interactive timeline calendar columns expanded on the right, cell-shading task duration spans with theme or task-specific colors (`progressColor`).
    - Summary parent task styling, progress label display, and hierarchy-preserving indentation and bold text.
    - Weekend shading (Saturday: soft blue, Sunday & holidays: soft red/pink) and today column highlight.
  - **Multi-Scale & Column Division Support**:
    - Auto-detection or explicit configuration for hour, day, week, and month timeline scales.
    - Automatic calculation of sub-day/sub-hour columns via `columnsPerUnit` and `snapDurationMinutes` (e.g. half-day or 30-minute intervals).
  - **Multi-Language Support & Custom Locale Registry**:
    - Built-in localization support for Japanese (`ja`), English (`en`), and Simplified Chinese (`zh`).
    - Localized worksheet names, table column headers, and date/time formatting via the `locale` option.
    - Extensible custom locale registration system via `registerExcelLocale` (`ExcelLocaleDefinition`).
  - **Plugin and Dynamic Import APIs**:
    - Adds `chart.exportExcel()` method via `chart.use(excelPlugin(options))`.
    - Supports standalone `exportExcel(chart, options)` for bundle-efficient on-demand dynamic imports.
- **Demo Page Enhancements**:
  - Added an "Export to Excel" button to the interactive demo toolbar.
  - Seamlessly synced Excel export language with the demo page language toggle (Japanese / English).

---

## [1.2.0] - 2026-09-22

### Added

- **Comprehensive Zoom Controls & Scaling Options**:
  - Introduced flexible zoom controls supporting percentage (50% to 200%) and scale factors (0.5 to 2.0) in addition to calendar preset modes (day/week/month/year).
  - Supported Chrome-compatible zoom level steps (50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200%).
  - Added public methods:
    - `zoomToPercent(percent: number)`: Zoom to a specific percentage.
    - `zoomToScale(scale: number)`: Zoom to a specific scale factor (e.g. `1.0` = 100%).
    - `zoomIn(step?: number)`: Zoom in by one step or custom delta.
    - `zoomOut(step?: number)`: Zoom out by one step or custom delta.
    - `getZoomPercent(): number`: Retrieve current zoom percentage.
    - `getZoomScale(): number`: Retrieve current zoom scale.
    - `resetZoom()`: Reset zoom back to 100% standard magnification.
  - Granular scaling sync options via `scaleElements`:
    - Individually enable/disable scaling synchronization for calendar column width (`calendar`), row header width (`rowHeader`), task bar height (`barHeight`), and font size (`fontScale`, `--moguchart-font-scale`).
  - Keyboard shortcuts:
    - `Ctrl/Cmd + +`: Zoom in
    - `Ctrl/Cmd + -`: Zoom out
    - `Ctrl/Cmd + 0`: Reset zoom to 100%
  - Mouse wheel zoom:
    - `Ctrl/Cmd + Wheel`: Seamless zoom in and out.
  - Expanded `zoom-change` event detail payload (`pxPerDay`, `pxPerMonth`, `zoomScale`, `zoomPercent`).
  - Added interactive zoom slider and preset controls to the demo page.

- **Operation History Management & Undo / Redo**:
  - Implemented command pattern-based operation history manager (`HistoryManager`).
  - Automatically records commands for undo/redo across core operations:
    - Task drag move, cross-row move, and resize
    - Task progress handle adjustment
    - Task deletion (Delete/Backspace)
    - Row drag-and-drop reordering
    - Dependency connection creation and deletion
  - Public API:
    - `undo(): Promise<boolean>`: Revert previous action.
    - `redo(): Promise<boolean>`: Re-execute undone action.
    - `canUndo`: Whether undo is available (getter).
    - `canRedo`: Whether redo is available (getter).
    - `clearHistory(): void`: Clear all undo/redo history.
    - `recordCommand(command: GanttCommand): void`: Record an arbitrary command externally.
  - Keyboard shortcuts:
    - `Ctrl+Z` / `Cmd+Z`: Undo
    - `Ctrl+Y` / `Cmd+Shift+Z` / `Cmd+Y`: Redo
  - Configuration options via `option.history`:
    - `enabled`: Enable or disable history tracking (default: `true`).
    - `maxDepth`: Maximum history stack size (default: `50`).
    - `keyboard`: Enable keyboard shortcuts (default: `true`).
    - `onUndo` / `onRedo`: Intercept hooks before undo/redo execution with cancellation support.
  - Events:
    - `command`: Emitted when a command is executed.
    - `history-change`: Emitted when undo/redo availability or stack length changes.
  - Full support in official React and Vue packages via props, emits, and template ref methods.
  - Added Undo/Redo toolbar buttons and keyboard shortcut hints to the demo page.

- **Interactive Dependency Line Operations (Selection & Deletion)**:
  - Added click selection for dependency connection lines with dedicated highlight styling (thicker stroke and shadow).
  - Added delete button ("×") on selected dependency lines for quick one-click deletion.
  - Keyboard deletion: Pressing `Delete` or `Backspace` while a dependency line is selected deletes it.
  - Added public method `triggerDependencyDelete(sourceTaskId, targetTaskId)`.
  - Added property `selectedDependency: { sourceTaskId: string; targetTaskId: string } | null`.
  - Configuration options via `option.dependency`:
    - `creatable`: Enable/disable creating dependencies via drag-and-drop (default: `true`).
    - `deletable`: Enable/disable deleting dependencies (default: `true`).
    - `showDeleteButton`: Show delete "×" button on selected line (default: `true`).
  - Events:
    - `dependency-select`: Emitted when a dependency line is selected or deselected.
    - `dependency-delete`: Emitted when a dependency line is deleted.
  - Supported in official React and Vue packages via props and event bindings.

- **Summary Task Progress Rate Display & Visual Improvements**:
  - Automatically display progress percentage labels (e.g. `72%`) on summary tasks when `showLabel: true` is enabled (changed default of `showSummaryLabel` to `true`).
  - Added dedicated styling for summary task progress bars using CSS custom property `--moguchart-summary-progress-color` (default: `rgba(255, 255, 255, 0.28)`), providing clear visual contrast on dark summary bars.
  - Added `option.progress.summaryColor` to allow customizing the progress bar color specifically for summary tasks.
  - Optimized progress label vertical alignment to perfectly match the summary task bracket shape.

- **Export Plugin Zoom Normalization (`@mogura/moguchart-plugin-export`)**:
  - Added `normalizeZoom` option (default: `true`). When exporting while zoomed, the chart temporarily normalizes to 100% standard magnification for optimal capture quality and automatically restores previous zoom after completion.

### Changed

- **Major Internal Architecture Refactoring (Modular Reactive Controllers)**:
  - Decomposed internal monolithic logic in `GanttChartElement` (~2,000 lines) into dedicated Lit-compliant Reactive Controllers:
    - `ZoomController`: Zoom controls, percentage/scale calculations, keyboard shortcuts, and wheel zoom handling.
    - `MarqueeController`: Marquee rubber-band selection.
    - `TooltipController`: Hover tooltip positioning and display.
    - `KeyboardController`: Keyboard navigation and shortcut management.
    - `DependencyController`: Dependency line selection, deletion, and interactive connector creation.
    - `TaskDragController`: Task bar moving, multi-selection dragging, resizing, drag overlay, and external drop handling.
    - `RowReorderController`: Row drag-and-drop reordering, tree hierarchy and circular dependency guards, and FLIP animations.
    - `TreeController`: WBS tree collapse/expand state management, external data synchronization, and summary task aggregation.
  - Split the oversized `DragDropController` (1,074 lines) into `TaskDragController` (~700 lines) and `RowReorderController` (~420 lines). Maintained `DragDropController` as a backwards-compatible facade (201 lines) delegating to the new controllers with zero breaking changes.
  - Extracted ~160 lines of inline SVG dependency line rendering (orthogonal paths, arrow markers, delete buttons, and preview lines) into an isolated helper module `gantt-chart-dependency-svg.ts`.
  - 100% backwards compatibility preserved across all public APIs, properties, events, and type definitions.

## [1.1.1] - 2026-09-19

### Fixed

- **Package Documentation Bundle**:
  - Bundled `README.md`, `README.ja.md`, `LICENSE`, `CHANGELOG.md`, and `CHANGELOG.ja.md` directly into the `@mogura/moguchart-core` package distribution so that documentation is correctly rendered on npm and GitHub.
  - Added `LICENSE` files to all wrapper and plugin packages (`@mogura/moguchart-plugin-export`, `@mogura/moguchart-react`, `@mogura/moguchart-vue`).
  - Added repository `directory` configuration to `packages/core/package.json` for proper npm GitHub link resolution.
  - Added automated `sync:docs` script into the root build pipeline to keep all package documentation synchronized.

## [1.1.0] - 2026-09-19

This release introduces a modular **Plugin Architecture** that significantly elevates the extensibility of Moguchart, extracting the PNG and PDF export features into a dedicated package: `@mogura/moguchart-plugin-export`.
As a result, heavy third-party dependencies (`html2canvas-pro` and `jspdf`, ~600KB unminified) have been completely removed from the core library (`@mogura/moguchart-core`), making the core bundle ultra-lightweight (**~44KB gzipped**).

### Added

- **Unified Plugin Architecture (`GanttPlugin` API)**:
  - Added `GanttPlugin` interface and `PluginManager`
  - `GanttChartElement.use(plugin, config?)`: Public method to dynamically register and initialize plugins
  - `GanttChartOption.plugins`: Option property allowing declarative registration of an array of plugins
  - Plugin lifecycle hooks (`install`, `destroy`, `beforeTaskUpdate`, `afterTaskUpdate`, `afterRender`)
  - Clear, user-friendly error guidance when calling plugin-dependent methods (such as `chart.exportImage`) without the plugin installed
- **Dedicated Plugin Package `@mogura/moguchart-plugin-export`**:
  - High-fidelity PNG and multi-page PDF export utility migrated into an independent workspace package
  - `exportPlugin(config?)`: Plugin factory to register with the Gantt chart instance and enable `chart.exportImage()`
  - `exportChart(chart, format, options)`: Standalone export function enabling on-demand, dynamic imports for code-splitting
- **Official React Wrapper Package `@mogura/moguchart-react`**:
  - Built on `@lit/react` (`createComponent`) to provide `<GanttChart />` as a fully type-safe React component
  - All 25 custom events mapped to camelCase props (`onTaskUpdate`, `onTaskClick`, `onRowReordered`, etc.)
  - Seamless `ref` support to access the underlying `GanttChartElement` instance and imperative methods (`exportImage`, etc.)
  - Full re-export of all `@mogura/moguchart-core` types and utilities
- **Official Vue 3 Wrapper Package `@mogura/moguchart-vue`**:
  - Built with Vue 3 `defineComponent` supporting both Composition API (`<script setup>`) and Options API
  - Automatic reactive synchronization of props (`rows`, `option`, `theme`, etc.)
  - All 25 custom events forwarded to standard Vue emits (`@task-update`, `@task-click`, etc.)
  - Public imperative methods exposed via Template Ref
  - Global registration support via Vue Plugin (`app.use(MoguchartVue)`)
  - Full re-export of all `@mogura/moguchart-core` types and utilities
- **pnpm Workspaces Monorepo Setup**:
  - `packages/core`: `@mogura/moguchart-core` (ultra-lightweight core Web Component)
  - `packages/plugin-export`: `@mogura/moguchart-plugin-export` (PNG/PDF export plugin)
  - `packages/react`: `@mogura/moguchart-react` (official React wrapper)
  - `packages/vue`: `@mogura/moguchart-vue` (official Vue 3 wrapper)

### Changed

- **Removed `html2canvas-pro` and `jspdf` from `@mogura/moguchart-core` dependencies**:
  - Over 600KB of export dependencies are no longer imposed on users who only need the Gantt chart display and scheduling capabilities.
- **Updated Demo Application**:
  - Registered `@mogura/moguchart-plugin-export` in the demo page (`main.ts`) so that PNG and PDF export buttons continue to work seamlessly.

## [1.0.0] - 2026-09-13

Official Major Release! 🎉
With this release, `@mogura/moguchart-core` reaches version 1.0.0, establishing a production-ready, stable API.
This milestone introduces comprehensive support for **WBS (Hierarchical Tree Structure & Row Expand/Collapse)** and **Summary Tasks (Automatic Aggregation & Rendering of Duration and Progress)**, which are critical for robust project management.

### Added

- **Scroll Position Control Methods (`resetScroll`, `scrollToPosition`)**:
  - `GanttChartElement.resetScroll()`: Public method to reset horizontal and vertical scroll positions of the chart to the top-left (0, 0). Synchronously resets internal states (`currentScrollLeft`, `currentScrollTop`, `virtualScrollTop`).
  - `GanttChartElement.scrollToPosition(options)`: Public method to smoothly or instantly scroll to any coordinate (`left`, `top`, `behavior`).
  - Resolves remaining scroll offsets when switching or loading projects, ensuring a clean start from the beginning.

- **Chart-wide Font Scaling (`fontScale`)**:
  - Added `GanttChartOption.fontScale` (`number`, default: `1`) to scale all text throughout the chart uniformly.
  - Dynamically updates the CSS custom property `--moguchart-font-scale` on the host element. All typography scales proportionally with `calc(... * var(--moguchart-font-scale, 1))`, including calendar headers (month, week, day, hour, current-time badge, holiday badge), row headers, WBS code badges, tree collapse toggles, task bar labels, progress badges, marker labels, tooltips, and drag info overlays.
  - Enables parent applications to seamlessly synchronize font and row header visibility when zooming the chart.

- **WBS (Hierarchical Tree Structure & Expand/Collapse)**:
  - Added `parentId` to `GanttRow`, enabling unlimited nesting levels (e.g., Phase > Sub-phase > Task).
  - Added `collapsed` to `GanttRow` to define the initial collapsed state per row.
  - Added `isSummary` to `GanttRow` for explicit summary row state tracking.
  - Added `wbsCode` to `GanttRow` to store and display hierarchical WBS numbers (e.g., "1.2.1").
  - Hierarchical indentation in row headers (left grid) based on tree depth level.
  - Expand/collapse toggle icons (▶ / ▼) displayed on the left side of parent rows with click handling.
  - Added `row-toggle-collapse` event (`RowToggleCollapseEventDetail` type definition) dispatched when row collapse state changes.
  - Full synchronization of task bars, row grid, virtual scrolling, and minimap with row expand/collapse actions.
  - Added `GanttChartOptionTree` type definition and `GanttChartOption.tree` options:
    - `enabled`: Enable/disable tree view (default: `true`).
    - `indentWidth`: Indent width per hierarchy level in px (default: `16`).
    - `showToggleIcon`: Show/hide collapse toggle icons (default: `true`).
    - `showWbsCode`: Show/hide automatic WBS code badges in row headers (default: `false`).
    - `autoSummary`: Enable automatic aggregation of duration and progress from child tasks (default: `true`).
    - `summaryColor`: Default color for summary task bars (default: `'#334155'`).

- **Summary Tasks (Automatic Aggregation & Rendering)**:
  - Supports summary bars (bracket/arrowhead styling) computed automatically from child tasks' minimum start date, maximum end date, and duration-weighted average progress.
  - Added `'summary'` type to `GanttTask.type`.
  - Added `summaryColor` property to `GanttRow` for row-level summary color overrides.
  - Dual-layer rendering allowing normal task bars and summary task bars to coexist simultaneously on the same row.
  - Added `GanttChartOptionProgress.showSummaryLabel` option (default: `false`) to toggle progress labels on summary task bars.
  - Minimap (`<gantt-minimap>`) preview support for summary task bars and progress shading.

- **Tree-Aware Safe Drag & Drop Row Reordering**:
  - Dragging a parent row moves all its descendant rows as a single atomic block.
  - Circular reference prevention logic (`canDropRow`) preventing drops into a row's own descendants.

- **Programmatic Hierarchy Manipulation Methods**:
  - `chart.toggleRowCollapse(rowId: string, collapsed?: boolean)`: Toggle or explicitly set row collapse state.
  - `chart.collapseAll()`: Collapse all parent rows with child rows.
  - `chart.expandAll()`: Expand all rows.

- **WBS and Hierarchy Utility Functions Exported**:
  - `computeRowLevels`: Calculate tree depth levels for all rows.
  - `computeRowWbsCodes`: Generate hierarchical WBS numbering (1, 1.1, 1.2, etc.).
  - `computeChildRowIds`: Retrieve direct child or all descendant row IDs.
  - `computeVisibleTreeRows`: Filter rows visible given current collapsed states.
  - `computeSummaryTask`: Compute aggregated summary task dates and progress from an array of child tasks.
  - `canDropRow`: Validate whether a row can be safely dropped without circular hierarchies.

- **Comprehensive Unit Test Suite**:
  - Added `src/__tests__/gantt-chart-wbs.test.ts`, `src/__tests__/wbs.test.ts`, and `src/__tests__/gantt-bar-connector.test.ts` (over 40 new test cases added; all 221 tests passing).

### Changed

- **Suppressed Dependency Connector Rendering for Summary Tasks**:
  - Automatic suppression of dependency connector arrows originating from or targeting summary tasks to prevent confusion and circular references.
- **Documentation and Repository Structure Refresh**:
  - Aligned with international standards by setting `README.md` as English and moving Japanese version to `README.ja.md`.
  - Organized API documentation by language (`doc/API.md`, `doc/API.ja.md`).
  - Added WBS tree sample data, expand/collapse controls, and summary task options to the interactive demo (`src/demo/main.ts`, `src/demo/data.ts`).

### Fixed

- **Prevent Double-Click Side Effects on Collapse Toggle Icons**:
  - Stopped event propagation (`stopPropagation`) when double-clicking expand/collapse toggle icons (▶ / ▼) on parent row headers, preventing unintended trigger of row rename inline editing or row detail dialogs.

---

## [0.12.0] - 2026-09-05

### Added

- **Marquee (Rubber-Band) Selection for Gantt Bars**:
  - Drag over empty calendar backgrounds (date grid) to select multiple task bars within a rectangular selection box.
  - Implemented Axis-Aligned Bounding Box (AABB) intersection detection to highlight overlapping bars in real time during drag.
  - Added cumulative selection support via `Shift`, `Ctrl`, or `Cmd` + drag.
  - Regular drag without modifier keys clears prior selection and selects only bars within the marquee rectangle.
  - Auto-scrolling when dragging near chart viewport boundaries.
  - Threshold guard (minimum 4px movement) to avoid conflicts with single clicks, preserving background-click deselection.
  - Added `GanttChartOptionSelection` type and `GanttChartOption.selection` options (`marquee`, `borderColor`, `backgroundColor`).
  - Added `selectionMarqueeBorder` and `selectionMarqueeBg` to theme colors (`ThemeColorPalette`) with optimized palettes for light and dark themes.
  - Dispatches `bar-selection-change` event upon selection completion.
  - Seamlessly integrates with multi-task drag movement, keyboard navigation (Shift + Arrow keys), and batch deletion (Delete key).
  - Added marquee selection toggle controls to demo (`src/demo/main.ts`).
  - Added unit test suite for marquee selection (`src/__tests__/gantt-chart-marquee-selection.test.ts`).
- **Task Progress Management and Tracking**:
  - Added `progress` (0-100 percentage), `progressColor`, `progressStyle`, and `progressResizable` properties to `GanttTask`.
  - Renders progress indicators inside task bars with selectable styles (`full`, `bottom`, `top`).
  - Interactive progress drag handle at the edge of the progress bar for direct adjustments, with configurable step snapping (`snapStep`) and Escape key cancellation.
  - Enhanced visibility and styling for progress drag handle (hover/active enlargement, line and knob styling).
  - Added progress label display (`showLabel`: boolean, `labelPosition`: `'inside'` | `'right'` | `'left'` | `'center'`, custom formatter `labelFormatter`).
  - Dispatches `task-progress-change` event (`TaskProgressChangeEventDetail` type) upon progress edits.
  - Added `GanttChartOptionProgress` type and `GanttChartOption.progress` options (`enabled`, `editable`, `color`, `showLabel`, `labelPosition`, `labelFormatter`, `snapStep`, `indicatorPosition`).
  - Added `taskProgress` and `taskProgressHandle` to `ThemeColorPalette`.
  - Added `tooltip.progress` to `MoguchartLocale` for tooltip progress display.
  - Minimap (`<gantt-minimap>`) automatically reflects task progress with bar shading.
  - Exported progress calculation and normalization utilities: `clampProgress`, `calculateRowProgress`, `calculateWeightedRowProgress`, and `calculateProjectProgress`.
  - Added progress toggles and interactive controls to demo (`src/demo/main.ts`).
  - Added comprehensive unit tests for progress tracking (`src/__tests__/task-progress.test.ts`).

---

## [0.11.0] - 2026-08-29

### Added

- **Overview Minimap Component (`<gantt-minimap>`)**:
  - Fast, lightweight bird's-eye canvas rendering of all tasks, milestones, and the current-time indicator across the entire chart.
  - Viewport finder overlay (rounded 8px rectangle) visualizing the current visible view.
  - Interactive panning by dragging the viewport finder and instant scroll navigation by clicking anywhere on the minimap.
  - Free-floating draggable minimap positioning anywhere on the chart, dispatching `minimap-move` events (`MinimapMoveEventDetail`).
  - Relative anchor positioning based on parent container bottom-right offsets (`MinimapPosition`: `right`, `bottom`), maintaining stable placement across window resizes and display scaling.
  - Bounds checking to prevent minimap from overflowing parent containers during resizing or content changes.
  - Resizable minimap via edge and corner handles, dispatching `minimap-resize` events (`MinimapResizeEventDetail`).
  - Collapsible/expandable state with smooth transitions, dispatching `minimap-collapse` events (`MinimapCollapseEventDetail`).
  - Added `GanttChartOptionMinimap` and `MinimapPosition` types, and `GanttChartOption.minimap` options (`enabled`, `width`, `height`, `maxHeight`, `preserveAspectRatio`, `resizable`, `minWidth`, `maxWidth`, `minHeight`, `collapsible`, `collapsed`, `showMilestones`, `showCurrentTime`, `position`, `opacity`).
  - Configurable `opacity` setting with enhanced contrast during hover, drag, and resize interactions.
  - Added minimap theme colors (`minimapBg`, `minimapBorder`, `minimapViewport`, `minimapViewportBorder`, `minimapTask`).
  - Added minimap toggle control to demo (`src/demo/main.ts`).
  - Added unit test suite for minimap (`src/__tests__/gantt-minimap.test.ts`).

### Fixed

- **PNG/PDF Export Blank Content Bug**:
  - Fixed an issue where PNG/PDF exports (`exportImage` / `exportGanttWithHtml2Canvas`) rendered only the background color without chart content.
  - Changed `html2canvas` target from the Web Component host element to the actual rendering container inside Shadow DOM (`.scroll-container`).
  - Explicitly provided capture coordinates and scroll offsets (`scrollX: 0, scrollY: 0, x: 0, y: 0`).
  - Ensured theme background colors (Light / Dark / Custom) are properly applied to the exported image.
  - Preserved and restored the active scroll position before and after export execution.
- Added unit tests verifying export execution and scroll preservation.

---

## [0.10.0] - 2026-08-23

### Added

- Added `enableCrossRowMove` option (default: `true`) to control whether tasks can be moved across rows during drag (when set to `false`, movement is restricted to the same row).
- Added `enableCrossRowMove` toggle control and localized labels to demo (`src/demo/main.ts`).
- Added drag cancellation and return animation when cursor moves outside the chart area or over empty row zones.
- Added properties to `TaskUpdateEventDetail`: `barX`, `barTop`, `barBottom` (task bar coordinates), `isOutside` (out-of-bounds flag), and `isCancel` (cancellation flag).
- Added unit tests for drag cancellation and cross-row move constraints (`src/__tests__/gantt-bar-drag-cancel.test.ts`).

### Improved

- Improved positioning of drag information overlay to align relative to the task bar (top/bottom) instead of tracking raw cursor coordinates, improving readability.
- When dragging outside chart bounds or over invalid rows, the task bar now snaps back to its original position and the overlay hides, canceling the operation upon drop.

---

## [0.9.1] - 2026-08-15

### Removed

- Removed unused `@holiday-jp/holiday_jp` dependency from `devDependencies`.

### Changed

- Migrated demo (`src/demo/`) and test holiday calculations to an internal module (`src/demo/holidays.ts`) and mock functions.
- Added unit tests for holiday calculation logic (`src/__tests__/holidays.test.ts`).

---

## [0.9.0] - 2026-08-14

### Added

- Added external links to npm package and GitHub repository in the demo header (`src/demo/main.ts`).
- Added `row-header-mouseleave` custom event handling to `gantt-row` component.

### Changed

- Reconfigured package as pure ES Module (`"type": "module"`), optimizing Vite configuration and build outputs.
- Upgraded package manager to pnpm 11 (`pnpm@11.21.0`).
- Expanded `package.json` metadata (`description`, `keywords`, and added `README.md` to `files`).
- Added links to live online demo (Vercel) in `README.md` and `README.en.md`.

---

## [0.8.1] - 2026-07-05

### Added

- Added `barBottom` property (bottom Y coordinate of bar) to `BarHoverEventDetail`, used for positioning tooltips beneath the bar.

### Improved

- Improved task bar tooltip placement to render below the bar when near the top of the viewport. Elevated tooltip z-index to avoid overlap issues.
- Introduced a 3px movement threshold for drag initiation to distinguish between clicks and drags, preventing unintended snapping during bar selection.

---

## [0.8.0] - 2026-06-26

### Added

- `marker-dblclick` event (`MarkerDblClickEventDetail`): Dispatched on marker double-click.
- `marker-contextmenu` event (`MarkerContextMenuEventDetail`): Dispatched on marker right-click.
- Added `fontSize` property (`MarkerFontSize`: `'xs'` | `'sm'` | `'md'` | `'lg'` | `'xl'`) to `GanttMarker` to customize label font size.
- Added `selectedMarkerId` property to `GanttRow` to highlight currently selected/edited markers with pulse and glow animations.
- Added `customRendering.rowHeaderTooltip` option: Function returning a string, HTMLElement, or Lit TemplateResult displayed on row header hover. Shares `tooltipDelay` and automatically applies theme colors.

### Improved

- Fixed z-index layering so hovered milestones render above surrounding elements.
- Dynamically adjust marker dimensions in proportion to font size.
- Added viewport boundary detection to keep tooltips from overflowing the screen.

---

## [0.7.0] - 2026-06-13

### Added

- Added Ctrl/Cmd + mouse wheel zooming (enabled via `zoom` option).
- `zoomTo(value)` method: Set zoom level to a specific `pxPerDay` (or `pxPerMonth` in month mode).
- `zoomToFit()` method: Automatically adjust zoom level so all tasks fit within the visible viewport.
- `resetZoom()` method: Reset zoom scale back to original options.
- `zoom-change` event (`ZoomChangeEventDetail`): Dispatches updated `pxPerDay` / `pxPerMonth`.
- `zoom` options (`enabled`, `min`, `max`, `step`): Enable zooming with configurable boundary and step values.
- `dependency.showConnectors` option: Control visibility of connection points/dots (default: `true`). Setting to `false` hides connector handles and disables creating new dependencies via drag.
- `dependency.showCriticalPath` option: Automatically calculates the critical path (longest chain) from the dependency graph and highlights corresponding task bars and links in red (customizable via `criticalPath` theme color).
- `getRowPositions()` method: Returns layout coordinates (`top`, `height`, `bottom`) for each row.

### Changed

- Split image/PDF export pages on row boundaries instead of arbitrary `splitHeight` pixel cuts, avoiding cut-off rows.

### Fixed

- Fixed issue where the current-time indicator line and badge were included in exported images.
- Fixed issue where host element's `border-radius` and `border` affected exported images.

---

## [0.6.0] - 2026-06-06

### Added

- Multi-lane automatic layout for overlapping row markers and milestones.
- Vertical drag movement of multiple selected tasks across rows simultaneously.
- Proximity-based dependency connector visibility, displaying only connectors near the hovered bar.
- GitHub Release automation workflow (`.github/workflows/release.yml`) and configuration.

---

## [0.5.3] - 2026-05-30

### Security

- Replaced `unsafeHTML` with safe `textContent` in custom tooltip rendering to prevent XSS.
- Replaced direct `innerHTML` assignments in drag info overlays with Lit's `render()` + `html` tagged templates for automatic escaping.
- Replaced `innerHTML` in calendar header custom content injection (`injectCustomContent`) with `textContent`.

### Fixed

- Added validation and type checking (`id`, `name`, `start`, `end`, Date conversion) for externally dropped tasks (`handleExternalTaskDrop`).
- Removed leftover debug `console.log` statements in export module (`gantt-chart-export.ts`).

---

## [0.5.2] - 2026-05-24

### Changed

- Migrated from `lodash` to `lodash-es` for enhanced bundle size optimization and tree-shaking.
- Moved `@holiday-jp/holiday_jp` from `dependencies` to `devDependencies`.
- Separated demo build output to `dist-demo` to keep library artifacts (`dist`) clean.
- Configured scoped public publishing in `package.json` and bundled English documentation `README.en.md`.

### Fixed

- Resolved compilation errors in consumer projects caused by untranspiled path aliases (`@/`) in generated `.d.ts` files by converting all imports to relative paths.

---

## [0.5.1] - 2026-05-23

### Fixed

- Fixed S-curve connector drawing bug where identical start and end X coordinates rendered as a straight vertical line, ensuring proper crank curve routing matching linear mode.
- Improved drag info overlay alignment to follow the dragged task bar accurately.

---

## [0.5.0] - 2026-05-20

### Added

- Full keyboard navigation and shortcuts (arrow keys for navigation and selection, Shift + arrow keys to move tasks, Delete/Backspace to remove tasks).
- `keyboard` options (`enabled`, `moveStep`).
- `task-delete` event (`TaskDeleteEventDetail`).
- Added `timeUnitDateFormat` to `MoguchartLocale` for formatting date headers in hour mode.
- Added `showTimeDateLine` to `ThemeColorPalette` for date separator gridlines in hour mode.

---

## [0.1.0] - 2025-05-18

### Added

- Initial release of the Gantt chart Web Component.
- Framework-agnostic architecture built with Lit (compatible with Vue, React, Angular, Svelte, etc.).
- Interactive drag & drop for task bar movement and resizing.
- Multi-scale timeline modes (Day, Week, Month, Year).
- Japanese holiday highlighting (`@holiday-jp/holiday_jp`).
- PDF and PNG image export capabilities (`jspdf` / `html2canvas-pro`).
- UMD and ESM dual bundle outputs.
- Bundled TypeScript type definitions.

[1.9.0]: https://github.com/hiro-murakami/moguchart-core/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/hiro-murakami/moguchart-core/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/hiro-murakami/moguchart-core/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/hiro-murakami/moguchart-core/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/hiro-murakami/moguchart-core/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/hiro-murakami/moguchart-core/compare/v1.3.1...v1.4.0
[1.3.1]: https://github.com/hiro-murakami/moguchart-core/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/hiro-murakami/moguchart-core/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/hiro-murakami/moguchart-core/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/hiro-murakami/moguchart-core/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/hiro-murakami/moguchart-core/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/hiro-murakami/moguchart-core/compare/v0.12.0...v1.0.0
[0.12.0]: https://github.com/hiro-murakami/moguchart-core/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/hiro-murakami/moguchart-core/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/hiro-murakami/moguchart-core/compare/v0.9.1...v0.10.0
[0.9.1]: https://github.com/hiro-murakami/moguchart-core/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/hiro-murakami/moguchart-core/compare/v0.8.1...v0.9.0
[0.8.1]: https://github.com/hiro-murakami/moguchart-core/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/hiro-murakami/moguchart-core/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/hiro-murakami/moguchart-core/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/hiro-murakami/moguchart-core/compare/v0.5.3...v0.6.0
[0.5.3]: https://github.com/hiro-murakami/moguchart-core/compare/v0.5.2...v0.5.3
[0.5.2]: https://github.com/hiro-murakami/moguchart-core/compare/v0.5.1...v0.5.2
[0.5.1]: https://github.com/hiro-murakami/moguchart-core/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/hiro-murakami/moguchart-core/compare/v0.1.0...v0.5.0
[0.1.0]: https://github.com/hiro-murakami/moguchart-core/releases/tag/v0.1.0
