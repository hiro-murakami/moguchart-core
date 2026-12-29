export const DEFAULT_ROW_HEADER_WIDTH = 150
export const DEFAULT_MONTH_FORMAT = 'YYYY年M月'

export const DEFAULT_BAR_HEIGHT = 28
export const DEFAULT_BAR_MARGIN = 4
export const DEFAULT_BAR_CORNER_RADIUS = 4

export const DEFAULT_COLOR = {
  BAR: '#3b82f6',
  LABEL_BACKGROUND: '#fafafa',
  SATURDAY: '#dbeafe',
  SUNDAY: '#fee2e2',
  HOLIDAY: '#fee2e2',
  BORDER: '#e2e8f0',
}

export const DEFAULT_BAR_COLOR = DEFAULT_COLOR.BAR

/** Chrome風のプリセットズームレベル（パーセンテージ） */
export const CHROME_ZOOM_LEVELS = [50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200] as const

/** ズームのデフォルト値 */
export const DEFAULT_ZOOM_CONFIG = {
  MIN_PERCENT: 50,
  MAX_PERCENT: 200,
  DEFAULT_PERCENT: 100,
  STEP: 1.1,
} as const

/**
 * GanttChartElement が発火する全公開カスタムイベント名一覧（GanttChartEventMap と 1:1 対応）
 */
export const GANTT_CHART_EVENT_NAMES = [
  'chart-contextmenu',
  'minimap-move',
  'minimap-resize',
  'minimap-collapse',
  'task-update',
  'bar-hover',
  'task-click',
  'task-dblclick',
  'task-contextmenu',
  'task-drop',
  'row-reordered',
  'row-header-resize',
  'row-selection-change',
  'bar-selection-change',
  'row-header-click',
  'row-header-dblclick',
  'row-header-contextmenu',
  'row-toggle-collapse',
  'dependency-create',
  'dependency-click',
  'dependency-edit',
  'dependency-delete',
  'dependency-select',
  'dependency-update',
  'marker-dblclick',
  'marker-contextmenu',
  'task-create',
  'task-delete',
  'zoom-change',
  'task-progress-change',
  'task-deadline-change',
  'command',
  'history-change',
  'column-resize',
  'column-reorder',
  'column-sort',
  'cell-selection-change',
  'cell-copy',
  'cell-paste',
  'cell-edit',
  'rows-change',
  'calendar-range-change',
  'filter-change',
  'time-range-click',
  'time-range-contextmenu',
  'progress-line-point-click',
] as const
