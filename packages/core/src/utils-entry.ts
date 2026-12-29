/**
 * @mogura/moguchart-core/utils
 * DOM や Web Components 登録の副作用を含まない純粋な計算・型・ユーティリティ専用エントリーポイント。
 * サーバーサイド処理やスケジュール計算（自動スケジュール・CPMフロート・進捗線・WBS・グリッド・フィルタ・DST対応日付計算）のみを
 * 軽量にインポートしたい場合に利用できます。
 */
export * from './core/types.js'
export * from './core/constants.js'
export * from './core/date-utils.js'
export * from './core/patterns.js'
export * from './core/i18n.js'
export * from './core/history.js'
export {
  dateToX,
  xToDate,
  getTotalDays,
  formatDuration,
  calculateTaskLanes,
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
  throttle,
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
  computeRowLevels,
  computeRowWbsCodes,
  computeChildRowIds,
  computeVisibleTreeRows,
  computeSummaryTask,
  canDropRow,
} from './core/wbs.js'
export * from './core/grid.js'
export * from './core/filter.js'
