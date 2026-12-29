// ライブラリ公開用エントリポイント
export * from './components/gantt-bar.js'
export * from './components/gantt-calendar.js'
export * from './components/gantt-chart.js'
export * from './components/gantt-row.js'
export * from './components/gantt-minimap.js'
export * from './core/types.js'
export * from './core/constants.js'
export * from './core/date-utils.js'
export * from './core/patterns.js'
export * from './core/i18n.js'
export * from './core/plugin.js'
export * from './core/history.js'
export {
  clampProgress,
  calculateRowProgress,
  calculateWeightedRowProgress,
  calculateProjectProgress,
  calculateTaskDelay,
  calculateTaskDeadline,
  calculateProjectBaselineSummary,
  getThemeColors,
  isMilestoneTask,
  MAX_CALENDAR_DAYS,
  sanitizeCssValue,
  sanitizeInlineStyle,
} from './core/utils.js'
export { computeCriticalPath } from './core/critical-path.js'
export {
  computeScheduleFloats,
  computeAllowedFinishMs,
  type ComputeScheduleFloatsOptions,
} from './core/float.js'
export {
  resolveVisibleTimeRanges,
  getTimeRangePatternCss,
  type ResolvedTimeRange,
} from './core/time-ranges.js'
export {
  calculateTaskProgressVariance,
  resolveProgressLineSeriesList,
  computeProgressLine,
  computeAllProgressLines,
  type TaskProgressVarianceOptions,
  type TaskProgressVarianceResult,
  type ProgressLineRowLayout,
  type ProgressLineCalendarContext,
  type ResolvedProgressLineSeries,
} from './core/progress-line.js'
export * from './core/auto-schedule.js'
export {
  extractTaskConstraint,
  formatConstraintDateLabel,
  buildConstraintBadgeText,
  resolveEffectiveSnetDate,
  clampMovedTaskDates,
  clampResizedTaskDates,
  type TaskConstraintInfo,
  type ActiveConstraintBoundary,
  type ActiveConstraintDragState,
} from './components/controllers/constraint-drag-guide.js'
export {
  computeRowLevels,
  computeRowWbsCodes,
  computeChildRowIds,
  computeVisibleTreeRows,
  computeSummaryTask,
  canDropRow,
} from './core/wbs.js'
export * from './core/grid.js'
export * from './core/filter.js'
export {
  DAYS_PER_MONTH,
  DEFAULT_SEMANTIC_SCALES,
  resolveSemanticZoomConfig,
  resolveSemanticScale,
  type ResolvedSemanticZoomConfig,
  type SemanticCalendarOverrides,
} from './components/controllers/zoom-controller.js'
export {
  resolveTaskCreationConfig,
  type ResolvedTaskCreationConfig,
} from './components/controllers/task-create-controller.js'
