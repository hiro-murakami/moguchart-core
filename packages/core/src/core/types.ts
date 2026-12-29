import type { MoguchartLocale } from './i18n.js'
import type { GanttPlugin } from './plugin.js'
import type { GanttCommand, HistoryState, HistoryManagerOptions, GanttCommandType, IHistoryManager } from './history.js'
import type { GanttFilterConfig, GanttFilterResult } from './filter.js'

/**
 * ガントチャートのバーに適用できるパターンの種類
 */
export type BarPattern =
  | 'diagonal-stripe'
  | 'diagonal-stripe-thin'
  | 'diagonal-stripe-thick'
  | 'diagonal-stripe-reverse'
  | 'vertical-stripe'
  | 'horizontal-stripe'
  | 'checkerboard'
  | 'dots'
  | 'dots-dense'
  | 'triangle'
  | 'circle'
  | 'grid'
  | 'diagonal-grid'

/**
 * タスクのバーのパターン設定
 */
export interface GanttTaskPattern {
  /** パターンの種類 */
  type: BarPattern
  /** パターンの色 (CSS color string) */
  color?: string
}

/**
 * マーカーの種類
 */
export type MarkerType = 'triangle-up' | 'triangle-down' | 'triangle-left' | 'triangle-right' | 'diamond' | 'square'

/**
 * マーカーのアンカー位置
 */
export type AnchorType = 'start' | 'end' | 'center'

/**
 * マーカーのフォントサイズ
 */
export type MarkerFontSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/**
 * マーカーの設定
 */
export interface GanttMarker {
  /** マーカーの一意なID */
  id: string
  /** マーカーの表示名 */
  name?: string
  /** マーカーの日時 */
  date: Date
  /** マーカーのアンカー位置 */
  anchor?: AnchorType
  /** マーカーの種類 */
  type: MarkerType
  /** マーカーの色 (CSS color string) */
  color?: string
  /** マーカーのラベルのフォントサイズ ('xs'=極小, 'sm'=小, 'md'=中, 'lg'=大, 'xl'=特大) */
  fontSize?: MarkerFontSize
  /** マーカーのカスタムスタイル (CSS文字列) */
  style?: string
  /** 任意の付帯メタデータ */
  meta?: Record<string, unknown>
}

/**
 * タスクの当初計画（ベースライン）を表すインターフェース
 */
export interface GanttTaskBaseline {
  /** 計画開始日時 */
  start: Date
  /** 計画終了日時 */
  end: Date
  /** 計画進捗率 (0〜100、省略可能) */
  progress?: number
  /** ベースラインバーのカスタムスタイル (CSS文字列) */
  style?: string
  /** ベースラインバーのカスタム色 (CSSカラー文字列) */
  color?: string
  /** ベースライン名またはメモ（省略可能） */
  name?: string
}

/**
 * 依存関係の種別
 * - 'FS': Finish-to-Start（先行タスク終了後に後続タスク開始、デフォルト）
 * - 'SS': Start-to-Start（先行タスク開始と同時に後続タスク開始）
 * - 'FF': Finish-to-Finish（先行タスク終了と同時に後続タスク終了）
 * - 'SF': Start-to-Finish（先行タスク開始後に後続タスク終了）
 */
export type DependencyType = 'FS' | 'SS' | 'FF' | 'SF'

/**
 * 拡張された依存関係リンク定義
 */
export interface GanttDependencyLink {
  /** 先行タスク（依存元）のID */
  taskId: string
  /** 依存関係の種別 (デフォルト: 'FS') */
  type?: DependencyType
  /** ラグ（遅延）またはリード（前倒し）期間（分単位、デフォルト: 0） */
  lag?: number
}

/**
 * タスクの依存関係指定（タスクID文字列、または詳細オブジェクト）
 */
export type GanttDependency = string | GanttDependencyLink

/**
 * 自動スケジューリングの制約モード
 * - 'push-only': 依存制約に違反（逆転）する場合のみ後続タスクを後ろへ押し出す（デフォルト）
 * - 'strict': 先行タスクの移動量・ラグに合わせて後続タスクを常に厳密に追従させる
 */
export type AutoScheduleMode = 'push-only' | 'strict'

/**
 * 自動スケジューリングの稼働日（休日除外）計算モード
 * - 'calendar': カレンダー通り（土日・祝日を含めて計算、デフォルト）
 * - 'weekends': 営業日ベース（土日を非営業日として除外）
 * - 'weekends-holidays': 営業日ベース（土日および祝日を非営業日として除外）
 */
export type AutoScheduleCalendarMode = 'calendar' | 'weekends' | 'weekends-holidays'

/**
 * タスクのスケジュール制約種別
 * - 'SNET': Start No Earlier Than（指定日以降に開始）
 * - 'FNLT': Finish No Later Than（指定日までに終了）
 */
export type TaskConstraintType = 'SNET' | 'FNLT'

/**
 * タスクバーのラベル（タスク名）の表示位置
 * - 'inside': バー内部に表示（デフォルト）
 * - 'right': バーの右外側に表示
 * - 'left': バーの左外側に表示
 * - 'auto': バー幅が狭くて文字が収まらない場合のみ右外側に自動退避
 */
export type GanttBarLabelPosition = 'inside' | 'right' | 'left' | 'auto'

/**
 * 休日判定関数が返すカスタムメタ情報
 */
export interface GanttHolidayMeta {
  /** 休日の名称・ラベル（任意） */
  name?: string
  /** カレンダー・行背景の個別カスタム背景色（未指定時は theme.holiday 色を使用） */
  color?: string
}

/**
 * 休日判定関数の戻り値型（true またはメタ情報オブジェクトを返すと休日として扱われる）
 */
export type GanttHolidayResult = boolean | GanttHolidayMeta | null | undefined

/**
 * 休日判定関数の型定義
 */
export type GanttHolidayChecker = (date: Date) => GanttHolidayResult

/**
 * ガントチャート上の個々のタスクを表すインターフェース
 */
export interface GanttTask {
  /** タスクの一意なID */
  id: string
  /** タスクの表示名 */
  name?: string
  /** 開始日時 */
  start: Date
  /** 終了日時 */
  end: Date
  /** バーのカスタムスタイル (CSS文字列) */
  style?: string
  /** バーのラベルのカスタムスタイル (CSS文字列) */
  labelStyle?: string
  /** バーのラベル表示位置（未指定時は option.bar.labelPosition に準ずる） */
  labelPosition?: GanttBarLabelPosition
  /** 長期間バーのスクロール時にラベルを可視左端へ追従させるか（未指定時は option.bar.stickyLabel に準ずる） */
  stickyLabel?: boolean
  /** バーの塗りつぶしパターン */
  pattern?: GanttTaskPattern
  /** 依存関係にある先行タスクの配列（タスクID文字列またはGanttDependencyLink） */
  dependencies?: GanttDependency[]
  /**
   * ドラッグによる移動の許可設定
   * 'both': 縦横移動可能 (デフォルト)
   * 'x': 横移動のみ可能
   * 'y': 縦移動のみ可能
   * 'none': 移動不可
   */
  movable?: 'both' | 'x' | 'y' | 'none'
  /** リサイズ可否 (指定がない場合はmovableの設定に準ずる) */
  resizable?: boolean
  /** 進捗率 (0〜100 の数値) */
  progress?: number
  /** 進捗バーのカスタム色 (CSSカラー文字列) */
  progressColor?: string
  /** 進捗バーのカスタムスタイル (CSS文字列) */
  progressStyle?: string
  /** 進捗バーのドラッグ編集可否 (指定がない場合はoption.progress.editableに準ずる) */
  progressResizable?: boolean
  /** タスクの種別 ('task': 通常, 'summary': 親サマリー集計バー, 'milestone': マイルストーン) */
  type?: 'task' | 'summary' | 'milestone'
  /** 当初計画（ベースライン）の日程情報 */
  baseline?: GanttTaskBaseline
  /** タスクのデッドライン（期限）日時 */
  deadline?: Date
  /** スケジュール制約種別 ('SNET': 指定日以降に開始, 'FNLT': 指定日までに終了) */
  constraintType?: TaskConstraintType
  /** スケジュール制約の基準日時 */
  constraintDate?: Date
  /** 任意の付帯メタデータ */
  meta?: Record<string, unknown>
}

/**
 * ガントチャートの行を表すインターフェース
 */
export interface GanttRow {
  /** 行の一意なID */
  id: string
  /** 行ヘッダーに表示するラベル */
  name: string
  /** この行に含まれるタスクの配列 */
  tasks: GanttTask[]
  /** マーカーの配列 */
  markers?: GanttMarker[]
  /** 現在選択中（編集中）のマーカーID */
  selectedMarkerId?: string
  /** 行を表示するかどうか (デフォルト: true) */
  visible?: boolean
  /** 親行のID (ルート階層の場合は null または undefined) */
  parentId?: string | null
  /** 折りたたみ状態 (trueの場合、配下の子孫行を非表示にする) */
  collapsed?: boolean
  /** サマリー行（グループ行）かどうか */
  isSummary?: boolean
  /** サマリータスクバーのカスタム色 (CSSカラー文字列)。指定がない場合はoption.tree.summaryColorまたは既定色 */
  summaryColor?: string
  /** WBSコード (例: "1.2.1") */
  wbsCode?: string
  /** 任意の付帯メタデータ */
  meta?: Record<string, unknown>
}

/**
 * 内部計算用: レーン情報が付与されたタスク
 */
export interface TaskWithLane extends GanttTask {
  /** 表示されるレーン番号 (0始まり) */
  lane: number
}

/**
 * ガントチャートのバーに関するオプション
 */
export interface GanttChartOptionBar {
  /** バーの高さ (px) */
  height?: number
  /** バーの上下マージン (px) */
  margin?: number
  /** バーの角丸の半径 (px) */
  cornerRadius?: number
  /** タスク名ラベルの表示位置 ('inside' | 'right' | 'left' | 'auto'、デフォルト: 'inside') */
  labelPosition?: GanttBarLabelPosition
  /** 長期間バーの横スクロール時にバー内ラベルを可視領域の左端へ追従させるか (デフォルト: false) */
  stickyLabel?: boolean
  /** マイルストーンタスク (type === 'milestone') のデフォルト描画色 (CSSカラー文字列、デフォルト: '#8b5cf6') */
  milestoneColor?: string
}

/**
 * 行ヘッダーに関するオプション
 */
export interface GanttChartOptionRowHeader {
  /** ヘッダーの幅 (px) */
  width?: number
  /** ヘッダーの背景色 */
  backgroundColor?: string
  /** ヘッダーのリサイズ可否 (デフォルト: true) */
  resizable?: boolean
  /** ヘッダーの最小幅 (px) */
  minWidth?: number
  /** ヘッダーの最大幅 (px) */
  maxWidth?: number
}

/**
 * マイルストーンに関するオプション
 */
export interface GanttChartMilestone {
  /** マイルストーンの一意なID */
  id: string
  /** マイルストーンの表示名 */
  name: string
  /** マイルストーンの日時 */
  start: Date
  /** マイルストーンの色 */
  color: string
  /** 線の幅 (px)。デフォルト: 2 */
  width?: number
  /** マイルストーンのカスタムスタイル (CSS文字列) */
  style?: string
}

/**
 * タイムライン期間ハイライト（Time Ranges / スパン帯）のラベル表示位置
 */
export type GanttTimeRangeLabelPosition = 'header' | 'body-top' | 'both' | 'none'

/**
 * タイムライン期間ハイライト（Time Ranges / スパン帯）の定義
 */
export interface GanttChartTimeRange {
  /** 一意な識別子 */
  id: string
  /** 帯に表示するラベル名（省略可） */
  name?: string
  /** 開始日時 */
  start: Date
  /** 終了日時（start >= end の場合は描画しない） */
  end: Date
  /** 帯の背景色（CSSカラー。未指定時は theme.timeRangeBg） */
  color?: string
  /** 左右境界線の色（CSSカラー。未指定時は theme.timeRangeBorder） */
  borderColor?: string
  /** 左右境界線のスタイル（デフォルト: 'dashed'） */
  borderStyle?: 'solid' | 'dashed' | 'none'
  /** ラベル文字色（CSSカラー。未指定時は borderColor または theme.timeRangeText） */
  textColor?: string
  /** 背景パターン（'none' | 'hatched' | GanttTaskPattern。デフォルト: 'none'） */
  pattern?: 'none' | 'hatched' | GanttTaskPattern
  /** ラベル表示位置（デフォルト: 'header'） */
  labelPosition?: GanttTimeRangeLabelPosition
  /** インタラクティブ操作（ホバー強調・クリックイベント発火）を有効にするか（デフォルト: false） */
  interactive?: boolean
  /** 追加インラインCSSスタイル（sanitizeInlineStyle 適用） */
  style?: string
  /** 任意の付帯メタデータ */
  meta?: Record<string, unknown>
}

/**
 * タイムライン期間ハイライト（Time Range）のクリック／右クリックイベント詳細
 */
export interface TimeRangeClickEventDetail {
  /** 対象の期間ハイライト定義 */
  timeRange: GanttChartTimeRange
  /** 元のマウスイベント */
  event: MouseEvent
}

/**
 * カレンダー期間の自動拡張オプション
 */
export interface GanttCalendarAutoExtendOption {
  /** 自動拡張を有効にするか (デフォルト: true) */
  enabled?: boolean
  /** 1回の拡張で追加する日数（日単位モード時、デフォルト: 7） */
  extendDays?: number
  /** 1回の拡張で追加する月数（月単位モード時、デフォルト: 1） */
  extendMonths?: number
  /** カレンダー左右端からの拡張判定マージン px (デフォルト: 40) */
  edgeThresholdPx?: number
}

/**
 * カレンダー表示に関するオプション
 */
export interface GanttChartOptionCalendar {
  /** チャートの開始日時 */
  start: Date
  /** チャートの終了日時 */
  end: Date
  /** 1日あたりのピクセル幅 */
  pxPerDay: number
  /** 月あたりのピクセル幅（指定された場合、月単位の等幅表示になる） */
  pxPerMonth?: number
  /** 月の表示フォーマット (例: 'YYYY年M月') */
  monthFormat?: string
  /** 行の背景を表示するかどうか */
  showRowBackground?: boolean
  /** 祝日・休日判定ロジック (true または { name, color } を返すと休日として扱われる) */
  isHoliday?: GanttHolidayChecker
  /** 時間単位のグリッドを表示するかどうか */
  showTime?: boolean
  /** 年月を表示するかどうか */
  showMonths?: boolean
  /** 日付を表示するかどうか */
  showDays?: boolean
  /** 現在時刻線を表示するかどうか */
  showCurrentTime?: boolean
  /** 現在時刻バッジを表示するかどうか */
  showCurrentTimeBadge?: boolean
  /** 現在時刻線を自動更新する間隔（ミリ秒）。0または未指定の場合は更新しない */
  currentTimeUpdateInterval?: number
  /** 四半期（Q1〜Q4）ヘッダーを表示するかどうか (デフォルト: false) */
  showQuarters?: boolean
  /** 会計年度の開始月 (1=1月始まり, 4=4月始まり等。デフォルト: 1) */
  quarterStartMonth?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12
  /** 四半期の表示フォーマット関数 (引数: 四半期番号 1〜4, 会計年度, 四半期開始日) */
  quarterFormat?: (quarter: 1 | 2 | 3 | 4, fiscalYear: number, startDate: Date) => string
  /** 四半期セルのテキスト配置 (デフォルト: 'center') */
  quarterTextAlign?: 'left' | 'center' | 'right'
  /** 週番号ヘッダーを表示するかどうか */
  showWeeks?: boolean
  /** 週の始まりの曜日 (0=日曜, 1=月曜, ..., 6=土曜)。デフォルト: 1 (月曜) */
  weekStartDay?: 0 | 1 | 2 | 3 | 4 | 5 | 6
  /** 週番号の表示フォーマット関数 (引数: 年の通算週番号、デフォルト: 'W1', 'W2'...) */
  weekFormat?: (weekNumber: number, startDate: Date) => string
  /** 週番号セルのテキスト配置 (デフォルト: 'center') */
  weekTextAlign?: 'left' | 'center' | 'right'
  /** 月単位表示（上段=年、下段=月）を有効にするかどうか */
  showMonthsRow?: boolean
  /** 月セルのテキスト配置 (デフォルト: 'center') */
  monthTextAlign?: 'left' | 'center' | 'right'
  /** マイルストーンの配列 */
  milestones?: GanttChartMilestone[]
  /** タイムライン期間ハイライト（Time Ranges / スパン帯）の配列 */
  timeRanges?: GanttChartTimeRange[]
  /** マウスカーソル位置の縦罫線を表示するかどうか */
  showCursorLine?: boolean
  /** カーソル縦罫線の色 (CSS color string)。デフォルト: 現在時刻線と同色 */
  cursorLineColor?: string
  /**
   * チャート全体の稼働日（休日除外）計算モード (デフォルト: 'calendar')
   */
  calendarMode?: AutoScheduleCalendarMode
  /**
   * 非営業日とする曜日配列 (0=日曜, 1=月曜, ..., 6=土曜。デフォルト: [0, 6])
   */
  nonWorkingDays?: number[]
  /**
   * タスクバーのドラッグ移動時に元の稼働日数を維持して終了日を伸縮させるか (デフォルト: false)
   */
  preserveWorkingDaysOnDrag?: boolean
  /**
   * タイムライン横方向（X軸）の仮想スクロール・DOM軽量化を有効にするか (デフォルト: true)
   */
  virtualScrollX?: boolean
  /**
   * タスクドラッグ・リサイズ・接続線ドラッグ時にビューポート端で自動スクロールするか (デフォルト: true)
   */
  autoScrollOnDrag?: boolean
  /**
   * タスクをカレンダー左右端へドラッグ／ドロップした際に表示期間 (start / end) を自動拡張するか (デフォルト: false)
   */
  autoExtend?: boolean | GanttCalendarAutoExtendOption
}

/**
 * カレンダー四半期セルのカスタムレンダリング用コンテキスト
 */
export interface CalendarQuarterCellContext {
  /** 四半期番号 (1〜4) */
  quarter: 1 | 2 | 3 | 4
  /** 会計年度 (例: 2026) */
  fiscalYear: number
  /** 四半期の開始日 */
  startDate: Date
  /** セルの幅 (px) */
  width: number
  /** デフォルトのラベルテキスト */
  defaultLabel: string
}

/**
 * カレンダー月セルのカスタムレンダリング用コンテキスト
 */
export interface CalendarMonthCellContext {
  /** 年 */
  year: number
  /** 月 (0-11) */
  month: number
  /** セルの幅 (px) */
  width: number
  /** デフォルトのラベルテキスト */
  defaultLabel: string
}

/**
 * カレンダー日セルのカスタムレンダリング用コンテキスト
 */
export interface CalendarDayCellContext {
  /** 日付 */
  date: Date
  /** セルの幅 (px) */
  width: number
  /** 土曜日かどうか */
  isSaturday: boolean
  /** 日曜日かどうか */
  isSunday: boolean
  /** 祝日かどうか */
  isHoliday: boolean
  /** デフォルトのラベルテキスト */
  defaultLabel: string
}

/**
 * カレンダー週セルのカスタムレンダリング用コンテキスト
 */
export interface CalendarWeekCellContext {
  /** 週番号 */
  weekNumber: number
  /** 週の開始日 */
  startDate: Date
  /** セルの幅 (px) */
  width: number
  /** デフォルトのラベルテキスト */
  defaultLabel: string
}

/**
 * カレンダー時間セルのカスタムレンダリング用コンテキスト
 */
export interface CalendarHourCellContext {
  /** 時間 (0-23) */
  hour: number
  /** セルの幅 (px) */
  width: number
  /** 対応する日付 */
  date: Date
}

/**
 * ガントチャート背景の各日セルのカスタムレンダリング用コンテキスト
 */
export interface ChartBackgroundCellContext {
  /** 日付 */
  date: Date
  /** セルの幅 (px) */
  width: number
  /** セルの高さ (px) */
  height: number
  /** 行のID */
  rowId: string
  /** 土曜日かどうか */
  isSaturday: boolean
  /** 日曜日かどうか */
  isSunday: boolean
  /** 祝日かどうか */
  isHoliday: boolean
  /** デフォルトの背景色 */
  defaultColor: string
  /** 列インデックス (0始まり) */
  index: number
}

/**
 * customRendering.barContent に渡される第2引数コンテキスト
 */
export interface BarContentRenderContext {
  /** タスクが属する行データ */
  row?: GanttRow
  /** PNG/PDF エクスポート描画中かどうか */
  isExporting: boolean
  /** 現在の適用テーマ ('light' | 'dark') */
  theme: 'light' | 'dark'
  /** ガントチャートのオプション設定 */
  option: GanttChartOption
  /** バーの描画幅 (px) */
  width: number
}

/**
 * customRendering.tooltip に渡される第2引数コンテキスト
 */
export interface TooltipRenderContext {
  /** PNG/PDF エクスポート描画中かどうか */
  isExporting: boolean
  /** 現在の適用テーマ ('light' | 'dark') */
  theme: 'light' | 'dark'
  /** ガントチャートのオプション設定 */
  option: GanttChartOption
}

/**
 * customRendering.rowHeaderContent に渡される第2引数コンテキスト
 */
export interface RowHeaderRenderContext {
  /** PNG/PDF エクスポート描画中かどうか */
  isExporting: boolean
  /** 現在の適用テーマ ('light' | 'dark') */
  theme: 'light' | 'dark'
  /** ガントチャートのオプション設定 */
  option: GanttChartOption
  /** WBS 階層レベル (0始まり) */
  level: number
  /** WBS コード */
  wbsCode?: string
}

/**
 * カスタムレンダリングに関するオプション
 */
export interface GanttChartOptionCustomRendering {
  /** バーのコンテンツをレンダリングする関数 */
  barContent?: (task: GanttTask, context?: BarContentRenderContext) => string | unknown
  /** 行ヘッダーのコンテンツをレンダリングする関数 */
  rowHeaderContent?: (row: GanttRow, context?: RowHeaderRenderContext) => string | unknown
  /** ツールチップのコンテンツをレンダリングする関数 */
  tooltip?: (task: GanttTask, context?: TooltipRenderContext) => string | unknown
  /** ドラッグ中の情報オーバーレイのコンテンツをレンダリングする関数 */
  dragInfo?: (task: GanttTask, newStart: Date, newEnd: Date, targetRow?: GanttRow) => string | unknown
  /** 行ヘッダーの左上コーナーセルのコンテンツをレンダリングする関数 */
  cornerContent?: () => string | unknown
  /** カレンダーの四半期セルをレンダリングする関数 */
  calendarQuarterContent?: (context: CalendarQuarterCellContext) => string | unknown
  /** カレンダーの月セルをレンダリングする関数 */
  calendarMonthContent?: (context: CalendarMonthCellContext) => string | unknown
  /** カレンダーの日セルをレンダリングする関数 */
  calendarDayContent?: (context: CalendarDayCellContext) => string | unknown
  /** カレンダーの週セルをレンダリングする関数 */
  calendarWeekContent?: (context: CalendarWeekCellContext) => string | unknown
  /** カレンダーの時間セルをレンダリングする関数 */
  calendarHourContent?: (context: CalendarHourCellContext) => string | unknown
  /** ガントチャート部の背景セルをレンダリングする関数。各日のセルごとに呼ばれ、HTML文字列またはTemplateResultを返す */
  chartBackground?: (context: ChartBackgroundCellContext) => string | unknown
  /** 行ヘッダーのツールチップコンテンツをレンダリングする関数。マウスホバー時に呼ばれる */
  rowHeaderTooltip?: (row: GanttRow) => string | HTMLElement | unknown
  /** タイムライン期間ハイライト（Time Range）のラベルをレンダリングする関数 */
  timeRangeLabel?: (range: GanttChartTimeRange) => string | HTMLElement | unknown
}

/**
 * チャート背景右クリックイベントの詳細データ
 */
export interface ChartContextMenuEventDetail {
  event: MouseEvent
  date: Date
  rowId: string
}

/**
 * 依存関係線のスタイル
 * - 'curve': ベジェ曲線
 * - 'orthogonal': 直角折れ線（角丸付き）（デフォルト）
 */
export type DependencyLineStyle = 'curve' | 'orthogonal'

/**
 * 依存関係線に関するオプション
 */
export interface GanttChartOptionDependency {
  /** 矢印を表示するかどうか (デフォルト: true) */
  showArrows?: boolean
  /** 矢印の大きさ (px)。デフォルト: 8 */
  arrowSize?: number
  /**
   * 接続線のスタイル (デフォルト: 'orthogonal')
   * - 'curve': ベジェ曲線
   * - 'orthogonal': 直角折れ線（角が丸くなる）
   */
  lineStyle?: DependencyLineStyle
  /** orthogonalスタイル時の角丸半径 (px)。デフォルト: 8 */
  cornerRadius?: number
  /** 接続ポイント（丸印）を表示するかどうか (デフォルト: true) */
  showConnectors?: boolean
  /** クリティカルパスを表示するかどうか (デフォルト: false) */
  showCriticalPath?: boolean
  /** 接続線の作成を許可するか (デフォルト: true) */
  creatable?: boolean
  /** 接続線の削除操作を許可するか (デフォルト: true) */
  deletable?: boolean
  /** 線上に削除用「×」ボタンを表示するか (デフォルト: true) */
  showDeleteButton?: boolean
  /** 先行タスクの変更時に後続タスクを自動的にカスケード移動するか (デフォルト: false) */
  autoSchedule?: boolean
  /**
   * 自動スケジューリングの制約モード (デフォルト: 'push-only')
   * - 'push-only': 依存制約に違反（逆転）する場合のみ後続タスクを後ろへ押し出す
   * - 'strict': 先行タスクの移動量・ラグに合わせて後続タスクを常に厳密に追従させる
   */
  scheduleMode?: AutoScheduleMode
  /**
   * 自動スケジューリング時にタスクの movable 設定 ('none' | 'y') を尊重して移動対象から除外するか (デフォルト: true)
   */
  respectMovable?: boolean
  /**
   * 組み込みの依存関係編集ポップオーバーを有効にするか (デフォルト: true、readOnly 時は無効)
   */
  enableEditPopover?: boolean
  /**
   * 線上に編集用（鉛筆アイコン）ボタンを表示するか (デフォルト: enableEditPopover !== false、readOnly 時は無効)
   * enableEditPopover: false と showEditButton: true を組み合わせることで、
   * 組み込みポップオーバーを出さずに dependency-edit イベントで独自ダイアログを開ける。
   */
  showEditButton?: boolean
  /**
   * 接続線操作から編集ポップオーバー（および dependency-edit イベント）を発火するトリガー (デフォルト: 'dblclick')
   */
  editPopoverTrigger?: 'dblclick' | 'click'
}

/**
 * ツールチップの表示・追従・インタラクティブ動作に関する詳細オプション
 */
export interface GanttChartOptionTooltip {
  /** ツールチップを表示するか (未指定時は option.showTooltip にフォールバック、デフォルト: true) */
  enabled?: boolean
  /** 表示までの遅延時間 ms (未指定時は option.tooltipDelay にフォールバック、デフォルト: 500) */
  delay?: number
  /** ツールチップの X 座標基準 ('bar-center': バー中央 [デフォルト] | 'cursor': カーソル X 座標追従) */
  position?: 'bar-center' | 'cursor'
  /** ツールチップ上へカーソルを移しても閉じずクリック操作可能にするか (デフォルト: false) */
  interactive?: boolean | ((task: GanttTask) => boolean)
  /** interactive 時のバー／ツールチップ離脱後の非表示猶予時間 ms (デフォルト: 200) */
  hideDelay?: number
  /** ビューポート端からのクランプ余白 px (デフォルト: 6) */
  viewportMargin?: number
  /** isHoliday が返す { name } メタデータをカレンダーヘッダー日セルのホバー時にツールチップ表示するか (デフォルト: true) */
  showHolidayTooltip?: boolean
}

/**
 * ガントチャート全体のオプション設定
 */
export interface GanttChartOption {
  /** バーの設定 */
  bar?: GanttChartOptionBar
  /** 行ヘッダーの設定 */
  rowHeader?: GanttChartOptionRowHeader
  /** カレンダーの設定 */
  calendar: GanttChartOptionCalendar
  /** 読み取り専用モードかどうか */
  readOnly?: boolean
  /** ツールチップを表示するまでの遅延時間 (ms) */
  tooltipDelay?: number
  /** ツールチップを表示するかどうか */
  showTooltip?: boolean
  /** ツールチップの詳細設定（カーソル追従・インタラクティブ化・祝日ツールチップ等） */
  tooltip?: GanttChartOptionTooltip
  /** ドラッグ中の情報オーバーレイを表示するかどうか */
  showDragInfoOverlay?: boolean
  /** テーマ ('light' | 'dark' | 'system') */
  theme?: 'light' | 'dark' | 'system'
  /** カスタムテーマカラー */
  customTheme?: Partial<ThemeColorPalette>
  /** 行の並び替えを有効にするかどうか */
  enableRowReordering?: boolean
  /** タスクの行間移動を有効にするかどうか (デフォルト: true) */
  enableCrossRowMove?: boolean
  /** スナップする時間単位（分）。デフォルトは1440（1日） */
  snapDuration?: number
  /** 非表示に設定された行を表示するかどうか (デフォルト: false) */
  showHiddenRows?: boolean
  /** チャート全体のフォントサイズ倍率 (デフォルト: 1) */
  fontScale?: number
  /** カスタムレンダリング設定 */
  customRendering?: GanttChartOptionCustomRendering
  /** ロケール設定 (デフォルト: 日本語) */
  locale?: MoguchartLocale
  /** 依存関係線の設定 */
  dependency?: GanttChartOptionDependency
  /** キーボード操作の設定 */
  keyboard?: {
    /** キーボード操作を有効にするか (デフォルト: true) */
    enabled?: boolean
    /** Shift+矢印キーでのタスク移動量（分）。省略時は snapDuration を使用 */
    moveStep?: number
  }
  /** ズーム機能の設定 */
  zoom?: GanttChartOptionZoom
  /** ミニマップ（Overview Minimap）機能の設定 */
  minimap?: GanttChartOptionMinimap
  /** 進捗管理機能の設定 */
  progress?: GanttChartOptionProgress
  /** タスク選択に関する設定 */
  selection?: GanttChartOptionSelection
  /** WBS・階層ツリーに関する設定 */
  tree?: GanttChartOptionTree
  /** 拡張プラグインの配列 */
  plugins?: GanttPlugin[]
  /** 操作履歴・Undo/Redoの設定 */
  history?: GanttChartOptionHistory
  /** 予実管理（ベースライン）の設定 */
  baseline?: GanttChartOptionBaseline
  /** デッドライン（期限）表示の設定 */
  deadline?: GanttChartOptionDeadline
  /** スケジュール制約（SNET / FNLT）のドラッグガイド・境界制御の設定 */
  constraint?: GanttChartOptionConstraint
  /** マルチカラムデータグリッドに関する設定 */
  grid?: GanttChartOptionGrid
  /** フィルタリング・検索の設定 */
  filter?: GanttFilterConfig | null
  /** タッチデバイス（タブレット・モバイル）操作に関する設定 */
  touch?: GanttChartOptionTouch
  /** タイムライン上での新規タスク作成に関する設定 */
  taskCreation?: boolean | GanttChartOptionTaskCreation
  /** イナズマ線（進捗線 / Progress Line）に関する設定 */
  progressLine?: GanttChartOptionProgressLine
  /** フロート／スラック（Total Float / Free Float）の計算・可視化に関する設定 */
  float?: GanttChartOptionFloat
}

/**
 * イナズマ線（進捗線）の個別頂点ステータス
 */
export type ProgressLinePointStatus = 'behind' | 'ahead' | 'on-track' | 'skipped'

/**
 * イナズマ線（進捗線）の1系列分の設定（複数基準日の重ね描きに対応）
 */
export interface GanttProgressLineSeries {
  /** 識別子（複数本描画時にレポート取得などで使用） */
  id?: string
  /** ラベル名（例: '今週', '先週'） */
  label?: string
  /** 基準日時（未指定時は chart.currentTime） */
  baseDate?: Date
  /** 折れ線の基本色（CSSカラー。未指定時は theme.progressLine） */
  color?: string
  /** 遅延頂点・強調色（colorByStatus: true 時に使用） */
  behindColor?: string
  /** 先行頂点・強調色（colorByStatus: true 時に使用） */
  aheadColor?: string
  /** 基準日の垂直ガイド線色（CSSカラー。未指定時は theme.progressLineBase） */
  baseLineColor?: string
  /** 線の太さ (px。デフォルト: 2) */
  strokeWidth?: number
  /** 破線パターン (SVG stroke-dasharray。例: '6 4') */
  strokeDasharray?: string
  /** 屈曲頂点マーカーの半径 (px。デフォルト: 3.5。0で非表示) */
  pointRadius?: number
}

/**
 * イナズマ線（進捗線 / Progress Line）の全体設定オプション
 */
export interface GanttChartOptionProgressLine extends GanttProgressLineSeries {
  /** イナズマ線を有効にするか（デフォルト: false） */
  enabled?: boolean
  /** 複数基準日のイナズマ線を重ね描きする系列配列（指定時は単体設定より優先） */
  lines?: GanttProgressLineSeries[]
  /** 基準日時を当日 00:00 に揃えるか（デフォルト: true） */
  alignToDayStart?: boolean
  /** 基準日の垂直ガイド線（破線）を表示するか（デフォルト: true） */
  showBaseLine?: boolean
  /** 遅延・先行に応じて頂点マーカーの色を分けるか（デフォルト: true） */
  colorByStatus?: boolean
  /** 進捗点計算に calendarMode の営業日設定を反映するか（デフォルト: true） */
  useWorkingDays?: boolean
  /** 完了済みタスク（progress >= 100）で基準日以降に終了するものを先行として右へ屈曲させるか（デフォルト: true） */
  bendFutureCompleted?: boolean
  /** 展開中のサマリー行にも屈曲点を打つか（デフォルト: false） */
  includeSummaryRows?: boolean
  /** 折りたたまれた親行に対して子孫集計進捗で屈曲点を打つか（デフォルト: true） */
  aggregateCollapsedParents?: boolean
  /** フィルタ非一致（dim表示）タスクをスキップして基準線直進にするか（デフォルト: true） */
  skipFilteredOut?: boolean
  /** 頂点ホバー時に進捗差異ツールチップを表示するか（デフォルト: true） */
  showTooltip?: boolean
}

/**
 * イナズマ線の個別頂点データ
 */
export interface ProgressLinePoint {
  /** 行ID */
  rowId: string
  /** タスクID（空行・スキップ行の場合は null） */
  taskId: string | null
  /** タスク名（または行名） */
  taskName: string
  /** 頂点の X 座標（タイムライン基準、labelWidth を含まない） */
  x: number
  /** 頂点の Y 座標（タイムライン上端基準） */
  y: number
  /** 算出された進捗点の日時 */
  progressDate: Date
  /** 基準日との差異日数（負: 遅延、正: 先行、0: 予定通り） */
  varianceDays: number
  /** 営業日換算の差異日数（営業日モード時） */
  varianceWorkingDays?: number
  /** 判定ステータス */
  status: ProgressLinePointStatus
  /** タスクの進捗率 (0〜100) */
  progress: number
}

/**
 * イナズマ線1系列の計算結果・集計レポート
 */
export interface ProgressLineReport {
  /** 系列ID */
  id: string
  /** 系列ラベル */
  label?: string
  /** 計算に使用した基準日時 */
  baseDate: Date
  /** 基準日時の X 座標（タイムライン基準） */
  baseX: number
  /** Y座標昇順の頂点リスト */
  points: ProgressLinePoint[]
  /** 進捗状況の集計サマリー */
  summary: {
    /** 評価対象となったタスク数（skipped 以外） */
    evaluatedCount: number
    /** 遅延タスク数 */
    behindCount: number
    /** 先行タスク数 */
    aheadCount: number
    /** 予定通りタスク数 */
    onTrackCount: number
    /** 最大遅延日数（正数、遅延なし時は 0） */
    maxDelayDays: number
    /** 評価対象タスクの平均差異日数（負: 遅延傾向、正: 先行傾向） */
    averageVarianceDays: number
  }
}

/**
 * イナズマ線の頂点クリックイベント詳細
 */
export interface ProgressLinePointClickEventDetail {
  /** 対象の系列ID */
  lineId: string
  /** 対象の系列ラベル */
  lineLabel?: string
  /** 基準日時 */
  baseDate: Date
  /** クリックされた頂点情報 */
  point: ProgressLinePoint
  /** 元のマウスイベント */
  event: MouseEvent
}

/**
 * フロート／スラックの表示モード
 */
export type GanttFloatDisplayMode = 'total' | 'free' | 'both'

/**
 * タスクごとの CPM フロート／スラック計算結果
 */
export interface TaskFloatInfo {
  /** 対象タスクID */
  taskId: string
  /** 最早開始時刻 (ms) */
  earlyStartMs: number
  /** 最早終了時刻 (ms) */
  earlyFinishMs: number
  /** 最遅開始時刻 (ms) */
  lateStartMs: number
  /** 最遅終了時刻 (ms) */
  lateFinishMs: number
  /** トータルフロート（全余裕、ms。負値はスケジュール超過） */
  totalFloatMs: number
  /** フリーフロート（自由余裕、ms。常に totalFloatMs 以下） */
  freeFloatMs: number
  /** カレンダー日数換算のトータルフロート */
  totalFloatDays: number
  /** カレンダー日数換算のフリーフロート */
  freeFloatDays: number
  /** 営業日換算のトータルフロート（営業日モード時） */
  totalFloatWorkingDays?: number
  /** 営業日換算のフリーフロート（営業日モード時） */
  freeFloatWorkingDays?: number
  /** トータルフロート終端日時（バー可視化終端） */
  totalFloatEndDate: Date
  /** フリーフロート終端日時（バー可視化終端） */
  freeFloatEndDate: Date
  /** クリティカル（totalFloatMs <= threshold）か */
  isCritical: boolean
  /** 負のフロート（制約・期限超過）か */
  isNegative: boolean
  /** 依存関係グラフまたは制約・期限に接続されているタスクか */
  isConnected: boolean
}

/**
 * プロジェクト全体の CPM フロート計算結果
 */
export interface ScheduleFloatResult {
  /** タスクID -> TaskFloatInfo のマップ */
  floats: Map<string, TaskFloatInfo>
  /** クリティカルパス上（totalFloatMs <= threshold）のタスクID集合 */
  criticalTaskIds: Set<string>
  /** プロジェクト全体の完了時刻 (ms) */
  projectEndMs: number
  /** 循環依存が検出されたか */
  hasCycle: boolean
  /** 循環依存により計算対象外となったタスクID集合 */
  cyclicTaskIds: Set<string>
}

/**
 * フロート／スラック計算・可視化オプション
 */
export interface GanttChartOptionFloat {
  /** フロートバーの可視化を有効にするか（デフォルト: false） */
  enabled?: boolean
  /** 可視化モード（'total' | 'free' | 'both'。デフォルト: 'total'） */
  mode?: GanttFloatDisplayMode
  /** 依存関係・制約のない独立タスクにもフロートを表示・計上するか（デフォルト: false） */
  includeIndependentTasks?: boolean
  /** SNET / FNLT 制約を計算に反映するか（デフォルト: true） */
  respectConstraints?: boolean
  /** task.deadline を最遅終了（LF）上限に反映するか（デフォルト: false） */
  respectDeadlines?: boolean
  /** プロジェクト全体の目標完了日（未指定時は全タスクの最大 EF） */
  projectEndDate?: Date
  /** Total Float バーの色（CSSカラー） */
  totalFloatColor?: string
  /** Free Float バーの色（CSSカラー） */
  freeFloatColor?: string
  /** 負のフロート強調色（CSSカラー。デフォルト: '#ef4444'） */
  negativeFloatColor?: string
  /** フロートバー終端に余裕日数ラベル（例: '+3d'）を表示するか（デフォルト: false） */
  showLabel?: boolean
  /** タスクツールチップにフロート情報を表示するか（デフォルト: true） */
  showTooltip?: boolean
}

/**
 * タイムライン上での新規タスク作成トリガー
 * - 'alt-drag-or-dblclick': Alt(Option)+ドラッグ または 空白ダブルクリックで作成（通常ドラッグは矩形選択を維持、デフォルト）
 * - 'alt-drag': Alt(Option)+ドラッグのみで作成
 * - 'dblclick': 空白ダブルクリックのみで作成
 * - 'drag': 空白上の通常ドラッグで作成（単一行横ドラッグ時に矩形選択より優先）
 */
export type GanttTaskCreationTrigger = 'alt-drag-or-dblclick' | 'alt-drag' | 'dblclick' | 'drag'

/**
 * タイムライン上での新規タスク作成に関するオプション
 */
export interface GanttChartOptionTaskCreation {
  /** 新規タスク作成機能を有効にするか (デフォルト: false、taskCreation: true 指定時は true) */
  enabled?: boolean
  /** 作成操作のトリガー (デフォルト: 'alt-drag-or-dblclick') */
  trigger?: GanttTaskCreationTrigger
  /** ダブルクリック作成時または最小ドラッグ幅フォールバック時の期間（分）。未指定時はカレンダー粒度に応じて自動決定（日以上: 1440分、時間粒度: 60分） */
  defaultDurationMinutes?: number
  /** 新規タスクの初期名称 (未指定時はロケールの newTaskDefaultName) */
  defaultTaskName?: string
  /** 新規タスクの初期バー色 (CSSカラー文字列) */
  defaultBarColor?: string
  /** サマリー行（子を持つ親行）上でのタスク作成を許可するか (デフォルト: false) */
  allowOnSummaryRow?: boolean
  /**
   * 作成確定時にタスクデータの初期値（独自IDやカスタムフィールド等）をカスタマイズするファクトリ関数
   */
  createTask?: (context: { row: GanttRow; start: Date; end: Date }) => Partial<GanttTask>
}

/**
 * スケジュール制約（SNET / FNLT）のドラッグガイド・境界制御に関するオプション
 */
export interface GanttChartOptionConstraint {
  /** スケジュール制約（SNET / FNLT）のガイド表示および境界制御を有効にするかどうか (デフォルト: true) */
  enabled?: boolean
  /** ドラッグ・リサイズ中に移動不可領域のシェード・境界ライン・ラベルバッジを表示するかどうか (デフォルト: true) */
  showDragGuide?: boolean
  /** ドロップ・リサイズ確定時（およびキーボード移動時）に SNET / FNLT 境界内へ自動クランプするかどうか (デフォルト: true) */
  clampOnDrop?: boolean
  /** ツールチップにスケジュール制約（SNET / FNLT）情報を表示するかどうか (デフォルト: true) */
  showTooltip?: boolean
}

/**
 * デッドライン（期限）機能に関するオプション
 */
export interface GanttChartOptionDeadline {
  /** デッドラインマーカー表示を有効にするかどうか (デフォルト: true) */
  enabled?: boolean
  /** デッドラインマーカーの通常色 (CSSカラー文字列、デフォルト: '#f59e0b') */
  color?: string
  /** 期限超過時の強調色 (CSSカラー文字列、デフォルト: '#ef4444') */
  overdueColor?: string
  /** 期限超過タスク（終了日 > デッドライン）のハイライトを行うかどうか (デフォルト: true) */
  highlightOverdue?: boolean
  /** タスクバーとデッドラインマーカー間の補助線（点線）を表示するかどうか (デフォルト: true) */
  showConnector?: boolean
  /** 期限超過時に超過日数バッジを表示するかどうか (デフォルト: true) */
  showOverdueBadge?: boolean
  /** ツールチップにデッドライン情報を表示するかどうか (デフォルト: true) */
  showTooltip?: boolean
  /** デッドラインマーカーのドラッグによる期限変更を許可するかどうか (デフォルト: true、readOnly 時は無効) */
  editable?: boolean
}

/**
 * タッチデバイス操作に関するオプション
 */
export interface GanttChartOptionTouch {
  /** タッチ最適化操作を有効にするかどうか (デフォルト: true) */
  enabled?: boolean
  /** タッチ操作時にタスク移動を開始するまでのロングプレス待機時間 ms (デフォルト: 250) */
  longPressDelay?: number
  /** ロングプレス完了前にスクロール操作とみなしてキャンセルする移動閾値 px (デフォルト: 8) */
  moveSlop?: number
  /** 2本指ピンチイン・ピンチアウトによるズームを有効にするか (未指定時は option.zoom?.enabled に準拠) */
  pinchZoom?: boolean
  /** ロングプレス確定時に navigator.vibrate による微振動フィードバックを行うか (デフォルト: false) */
  hapticFeedback?: boolean
}

/**
 * ベースライン（予実管理）機能に関するオプション
 */
export interface GanttChartOptionBaseline {
  /** ベースライン表示を有効にするかどうか (デフォルト: false) */
  enabled?: boolean
  /**
   * ベースラインバーの配置位置
   * - 'bottom': 実績タスクバーの下部に配置（デフォルト）
   * - 'top': 実績タスクバーの上部に配置
   * - 'overlay': 実績タスクバーと重なるように背後に配置
   */
  position?: 'bottom' | 'top' | 'overlay'
  /** ベースラインバーの高さ (px)。未指定時は自動計算（bottom/top時は 6px程度、overlay時は barHeight と同等） */
  height?: number
  /** ベースラインバーのデフォルト色 (CSSカラー文字列、デフォルト: '#94a3b8'） */
  color?: string
  /** ベースラインバーの角丸半径 (px)。未指定時は 2px */
  cornerRadius?: number
  /** 遅延タスク（実績終了日 > 計画終了日）のハイライトを行うかどうか (デフォルト: true) */
  highlightDelay?: boolean
  /** 遅延ハイライト時の強調色 (CSSカラー文字列、デフォルト: '#ef4444'） */
  delayColor?: string
  /** ツールチップに計画日程と遅延日数を表示するかどうか (デフォルト: true) */
  showTooltip?: boolean
  /** サマリータスク（親行）のベースラインを配下タスクから自動計算するかどうか (デフォルト: true) */
  autoSummary?: boolean
}

/**
 * セマンティック・ズーム（連続自動粒度切替）の表示スケール種別
 */
export type GanttSemanticZoomScale = 'month' | 'week' | 'day' | 'hour'

/**
 * セマンティック・ズーム（時間軸スケールの連続自動切替）に関する詳細設定
 */
export interface GanttSemanticZoomConfig {
  /** セマンティック・ズームを有効にするか (デフォルト: true) */
  enabled?: boolean
  /** 遷移を許可する表示スケールの配列 (デフォルト: ['month', 'week', 'day', 'hour']) */
  scales?: GanttSemanticZoomScale[]
  /** 各スケール間の切替閾値（1日あたりの換算ピクセル幅 px/day） */
  thresholds?: {
    /** Month ⇄ Week の境界 px/day (デフォルト: 7) */
    monthToWeekPxPerDay?: number
    /** Week ⇄ Day の境界 px/day (デフォルト: 22) */
    weekToDayPxPerDay?: number
    /** Day ⇄ Hour の境界 px/day (デフォルト: 180) */
    dayToHourPxPerDay?: number
  }
  /** ズームアウト下限の換算 px/day (デフォルト: 1.5 ≒ pxPerMonth: 45) */
  minEquivalentPxPerDay?: number
  /** ズームイン上限の換算 px/day (デフォルト: 1440 ＝ 1時間あたり60px) */
  maxEquivalentPxPerDay?: number
  /** スケール遷移に応じて snapDuration を自動調整するか (デフォルト: true — Month/Week/Day: 1440分、Hour: 60分) */
  autoSnapDuration?: boolean
}

/**
 * ズーム機能に関するオプション
 */
export interface GanttChartOptionZoom {
  /** ズーム機能を有効にするか (デフォルト: false) */
  enabled?: boolean
  /** 最小パーセンテージ (デフォルト: 50) */
  minPercent?: number
  /** 最大パーセンテージ (デフォルト: 200) */
  maxPercent?: number
  /** 初期パーセンテージ (デフォルト: 100) */
  initialPercent?: number
  /** ズームレベル一覧 (例: [50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200]) */
  levels?: readonly number[] | number[]
  /** ホイール1回あたりのズーム倍率 (デフォルト: 1.1) */
  step?: number
  /**
   * ズーム時に連動してスケーリングする要素の指定 (デフォルト: すべて true)
   */
  scaleElements?: {
    /** カレンダー列幅 (pxPerDay / pxPerMonth) (デフォルト: true) */
    calendar?: boolean
    /** 行ヘッダー幅 (デフォルト: true) */
    rowHeader?: boolean
    /** バーの高さ (デフォルト: true) */
    barHeight?: boolean
    /** フォントサイズ (デフォルト: true) */
    fontScale?: boolean
  }
  /** キーボードショートカット (Ctrl+0 / Cmd+0 でリセット等) を有効にするか (デフォルト: true) */
  shortcuts?: boolean
  /** 最小 pxPerDay (デフォルト: 2)。pxPerMonth モードの場合は最小 pxPerMonth (後方互換用) */
  min?: number
  /** 最大 pxPerDay (デフォルト: 200)。pxPerMonth モードの場合は最大 pxPerMonth (後方互換用) */
  max?: number
  /**
   * セマンティック・ズーム（連続ズームによる Quarter/Month ⇄ Week ⇄ Day ⇄ Hour 自動切替）設定
   */
  semanticScale?: boolean | GanttSemanticZoomConfig
}

/**
 * 操作履歴・Undo/Redoに関するオプション
 */
export interface GanttChartOptionHistory {
  /** 履歴管理を有効にするかどうか (デフォルト: true) */
  enabled?: boolean
  /** 保持する最大履歴数 (デフォルト: 50) */
  maxDepth?: number
  /** キーボードショートカット (Cmd+Z, Ctrl+Z, Cmd+Shift+Z, Ctrl+Y) を有効にするかどうか (デフォルト: true) */
  keyboard?: boolean
  /** Undo実行直前のフック。falseを返すとUndoをキャンセルできる */
  onUndo?: (command: GanttCommand) => Promise<boolean | void> | boolean | void
  /** Redo実行直前のフック。falseを返すとRedoをキャンセルできる */
  onRedo?: (command: GanttCommand) => Promise<boolean | void> | boolean | void
}

/**
 * WBS・階層ツリーに関するオプション
 */
export interface GanttChartOptionTree {
  /** ツリー表示を有効にするかどうか (デフォルト: true) */
  enabled?: boolean
  /** 階層レベルあたりのインデント幅 (px、デフォルト: 16) */
  indentWidth?: number
  /** 折りたたみトグルアイコン（▶/▼）を表示するかどうか (デフォルト: true) */
  showToggleIcon?: boolean
  /** WBSコード（1, 1.1など）を行ヘッダーに自動表示するかどうか (デフォルト: false) */
  showWbsCode?: boolean
  /** 子タスクの変更時に親サマリータスクを自動計算するかどうか (デフォルト: true) */
  autoSummary?: boolean
  /** サマリータスクバーの既定色 (CSSカラー文字列、デフォルト: '#334155') */
  summaryColor?: string
}

/**
 * タスク選択・矩形範囲選択に関するオプション
 */
export interface GanttChartOptionSelection {
  /** 矩形範囲選択（ラバーバンド選択）を有効にするかどうか (デフォルト: true) */
  marquee?: boolean
  /** 矩形選択枠の色 (CSSカラー文字列)。未指定時はテーマ色 */
  borderColor?: string
  /** 矩形選択背景の色 (CSSカラー文字列)。未指定時はテーマ色 */
  backgroundColor?: string
}

/**
 * タスク進捗管理に関するオプション
 */
export interface GanttChartOptionProgress {
  /** 進捗表示を有効にするかどうか (デフォルト: true) */
  enabled?: boolean
  /** 進捗バーをドラッグして進捗率を変更可能にするか (デフォルト: false) */
  editable?: boolean
  /** 進捗バーのデフォルト色 (CSSカラー文字列) */
  color?: string
  /** サマリータスクの進捗バーのカスタム色 (CSSカラー文字列) */
  summaryColor?: string
  /** 進捗ラベル (例: '50%') を表示するかどうか (デフォルト: false) */
  showLabel?: boolean
  /** サマリータスクにも進捗ラベルを表示するかどうか (デフォルト: true - showLabelが有効な場合にサマリータスクにも表示) */
  showSummaryLabel?: boolean
  /** 進捗ラベルの表示位置 ('inside' | 'right' | 'left' | 'center') (デフォルト: 'inside') */
  labelPosition?: 'inside' | 'right' | 'left' | 'center'
  /** 進捗ラベルのカスタムフォーマット関数 */
  labelFormatter?: (progress: number, task: GanttTask) => string
  /** ドラッグ編集時の進捗率スナップ単位 (1, 5, 10 など。デフォルト: 1) */
  snapStep?: number
  /** 進捗インジケーターのスタイル ('full' | 'bottom' | 'top') (デフォルト: 'full') */
  indicatorPosition?: 'full' | 'bottom' | 'top'
}

/**
 * ミニマップ（Overview Minimap）に関するオプション
 */
export interface GanttChartOptionMinimap {
  /** ミニマップを表示するかどうか (デフォルト: false) */
  enabled?: boolean
  /** ミニマップの幅 (px)。デフォルト: 200 */
  width?: number
  /** ミニマップの高さ (px)。デフォルト: 120 */
  height?: number
  /** 縦横比維持時の最大高さ (px)。デフォルト: height または 120 */
  maxHeight?: number
  /** ガントチャートコンテンツの縦横比（アスペクト比）に合わせて描画するかどうか (デフォルト: true) */
  preserveAspectRatio?: boolean
  /** ユーザーによるドラッグリサイズ（サイズ変更）を許可するかどうか (デフォルト: true) */
  resizable?: boolean
  /** リサイズ時の最小幅 (px)。デフォルト: 120 */
  minWidth?: number
  /** リサイズ時の最大幅 (px)。デフォルト: 600 */
  maxWidth?: number
  /** リサイズ時の最小高さ (px)。デフォルト: 60 */
  minHeight?: number
  /** 折りたたみ（最小化）ボタンを表示するかどうか (デフォルト: true) */
  collapsible?: boolean
  /** 初期状態で折りたたまれているかどうか (デフォルト: false) */
  collapsed?: boolean
  /** マイルストーンを表示するかどうか (デフォルト: true) */
  showMilestones?: boolean
  /** タイムライン期間ハイライト（Time Ranges）を表示するかどうか (デフォルト: true) */
  showTimeRanges?: boolean
  /** イナズマ線（進捗線）を表示するかどうか (デフォルト: true) */
  showProgressLine?: boolean
  /** 現在時刻線を表示するかどうか (デフォルト: true) */
  showCurrentTime?: boolean
  /** ミニマップの初期位置（親要素に対する右下基準の座標 px） */
  position?: MinimapPosition
  /** ミニマップの不透明度 (0.1 〜 1.0)。デフォルト: 1.0 */
  opacity?: number
}

/**
 * ミニマップの表示位置（親要素の右端・下端からのオフセット距離 px）
 */
export interface MinimapPosition {
  /** 親要素の右端からミニマップ右端までの距離 (px) */
  right: number
  /** 親要素の下端からミニマップ下端までの距離 (px) */
  bottom: number
}

/**
 * ミニマップの移動イベントの詳細データ
 */
export interface MinimapMoveEventDetail {
  /** 親要素の右端からミニマップ右端までの距離 (px) */
  right: number
  /** 親要素の下端からミニマップ下端までの距離 (px) */
  bottom: number
}

/**
 * ミニマップのリサイズイベントの詳細データ
 */
export interface MinimapResizeEventDetail {
  width: number
  height: number
  position?: MinimapPosition
}

/**
 * ミニマップの折りたたみ（最小化）イベントの詳細データ
 */
export interface MinimapCollapseEventDetail {
  /** 最小化されているかどうか */
  collapsed: boolean
}

/**
 * タスク更新イベントの詳細データ
 */
export interface TaskUpdateEventDetail extends GanttTask {
  /** X方向の移動量 */
  dx?: number
  /** Y方向の移動量 */
  dy: number
  /** ドラッグ中かどうか */
  isDragging: boolean
  /** ドロップ先の行ID */
  targetRowId?: string
  /** マウスのX座標（ドラッグ中のみ） */
  x?: number
  /** マウスのY座標（ドラッグ中のみ） */
  y?: number
  /** タスクバーの中心X座標（ドラッグ中のみ） */
  barX?: number
  /** タスクバーの上端Y座標（ドラッグ中のみ） */
  barTop?: number
  /** タスクバーの下端Y座標（ドラッグ中のみ） */
  barBottom?: number
  /** タスク移動モード(move/copy) */
  mode: GanttTaskMoveMode
  /** 複数選択移動時の対象タスクID配列 */
  selectedTaskIds?: string[]
  /** ガントチャート外にカーソルがあるかどうか */
  isOutside?: boolean
  /** ドラッグがキャンセルされたかどうか */
  isCancel?: boolean
}

/**
 * バーのホバーイベント詳細
 */
export interface BarHoverEventDetail {
  /** 対象のタスク */
  task: GanttTask
  /** マウスのX座標 */
  x: number
  /** マウスのY座標（バー上辺） */
  y: number
  /** バー下辺のY座標 */
  barBottom: number
}

/**
 * タスククリックイベントの詳細
 */
export interface TaskClickEventDetail {
  /** 対象のタスク */
  task: GanttTask
  /** 元のマウスイベント */
  event: MouseEvent
}

/**
 * タスクのコンテキストメニューイベントの詳細
 */
export interface TaskContextMenuEventDetail {
  /** 対象のタスク */
  task: GanttTask
  /** 元のマウスイベント */
  event: MouseEvent
}

/**
 * タスクドロップイベントの詳細
 */
export interface TaskDropEventDetail {
  /** ドロップされたタスク情報 */
  task: GanttTask
  /** ドロップ位置の日時 */
  dropDate: Date
  /** ドロップ先の行ID */
  targetRowId: string
}

/**
 * 行の並び替えイベント詳細
 */
export interface RowReorderEventDetail {
  /** 移動元の行ID */
  sourceId: string
  /** 移動元の行ID配列（複数選択時） */
  sourceIds?: string[]
  /** 移動先の行ID */
  targetId: string
  /** 移動先に対する位置 ('top' | 'bottom') */
  position?: 'top' | 'bottom'
  /** 並び替え後の行データ */
  rows: GanttRow[]
}

/**
 * 行ヘッダーのリサイズイベント詳細
 */
export interface RowHeaderResizeEventDetail {
  /** 新しい幅 (px) */
  width: number
}

/**
 * 行選択変更イベントの詳細
 */
export interface RowSelectionChangeEventDetail {
  /** 選択されている行IDの配列 */
  selectedIds: string[]
}

/**
 * バー選択変更イベントの詳細
 */
export interface BarSelectionChangeEventDetail {
  /** 選択されているタスクIDの配列 */
  selectedIds: string[]
}

/**
 * 行ヘッダークリックイベントの詳細
 */
export interface RowHeaderClickEventDetail {
  /** クリックされた行ID */
  rowId: string
  /** クリックされた行データ */
  row: GanttRow
  /** 元のクリックイベント */
  event: MouseEvent
  /** クリックされたヘッダー要素 */
  target: HTMLElement
}

/**
 * 行ヘッダーダブルクリックイベントの詳細
 */
export interface RowHeaderDblClickEventDetail {
  /** ダブルクリックされた行ID */
  rowId: string
  /** ダブルクリックされた行データ */
  row: GanttRow
  /** 元のダブルクリックイベント */
  event: MouseEvent
  /** ダブルクリックされたヘッダー要素 */
  target: HTMLElement
  /** ダブルクリックされた行名コンテンツ要素（インデントやトグルアイコンを除いた領域） */
  contentTarget?: HTMLElement
}

/**
 * 行ヘッダー右クリックイベントの詳細
 */
export interface RowHeaderContextMenuEventDetail {
  /** 右クリックされた行ID */
  rowId: string
  /** 右クリックされた行データ */
  row: GanttRow
  /** 元のコンテキストメニューイベント */
  event: MouseEvent
  /** 右クリックされたヘッダー要素 */
  target: HTMLElement
}

/**
 * 行の折りたたみ/展開切り替えイベントの詳細
 */
export interface RowToggleCollapseEventDetail {
  /** 対象の行ID */
  rowId: string
  /** 新しい折りたたみ状態 (true: 折りたたみ, false: 展開) */
  collapsed: boolean
  /** 対象の行データ */
  row: GanttRow
}

/**
 * テーマカラーパレット定義
 */
export interface ThemeColorPalette {
  /** 背景色 */
  bg: string
  /** テキスト色 */
  text: string
  /** ボーダー色 */
  border: string
  /** グリッド線色 */
  gridLine: string
  /** サブグリッド線色（スナップ単位など） */
  subGridLine: string
  /** 月の区切りの縦罫線色 (オプション) */
  monthGridLine?: string
  /** 年の区切りの縦罫線色 (オプション) */
  yearGridLine?: string
  /** 時間単位モードの日付区切り縦罫線色 (オプション)。未指定時は monthGridLine → border にフォールバック */
  showTimeDateLine?: string
  /** ドラッグ対象の背景色 */
  dragTarget: string
  /** ツールチップの背景色 */
  tooltipBg: string
  /** ツールチップのテキスト色 */
  tooltipText: string
  /** ドラッグオーバーレイの背景色 */
  dragOverlayBg: string
  /** ドラッグオーバーレイのテキスト色 */
  dragOverlayText: string
  /** ドラッグオーバーレイのサブテキスト色 */
  dragOverlaySubText: string
  /** ドラッグオーバーレイの区切り線色 */
  dragOverlayDivider: string
  /** 依存関係線の色 */
  dependencyLine: string
  /** カレンダー領域の背景色 */
  calendarBg: string
  /** 土曜日の背景色 */
  saturday: string
  /** 日曜日の背景色 */
  sunday: string
  /** 祝日の背景色 */
  holiday: string
  /** 行ヘッダーの背景色 */
  rowHeaderBg: string
  /** 選択された行の背景色 */
  rowSelected: string
  /** 選択された行のヘッダーの背景色 */
  rowSelectedHeader: string
  /** 非表示設定されている行の背景色 */
  rowHiddenBg: string
  /** 現在時刻線の色 */
  currentTimeLine: string
  /** 現在時刻線のバッジテキスト色 */
  currentTimeLineText: string
  /** 月曜日の背景色 (オプション) */
  monday?: string
  /** 火曜日の背景色 (オプション) */
  tuesday?: string
  /** 水曜日の背景色 (オプション) */
  wednesday?: string
  /** 木曜日の背景色 (オプション) */
  thursday?: string
  /** 金曜日の背景色 (オプション) */
  friday?: string
  /** クリティカルパスの色 (オプション) */
  criticalPath?: string
  /** ミニマップの背景色 (オプション) */
  minimapBg?: string
  /** ミニマップの枠線色 (オプション) */
  minimapBorder?: string
  /** ミニマップのビューポート枠背景色 (オプション) */
  minimapViewport?: string
  /** ミニマップのビューポート枠ボーダー色 (オプション) */
  minimapViewportBorder?: string
  /** ミニマップのタスク描画色 (オプション) */
  minimapTask?: string
  /** タスク進捗バーの描画色 (オプション) */
  taskProgress?: string
  /** タスク進捗変更ハンドルの描画色 (オプション) */
  taskProgressHandle?: string
  /** 矩形範囲選択枠の色 (オプション) */
  selectionMarqueeBorder?: string
  /** 矩形範囲選択背景の色 (オプション) */
  selectionMarqueeBg?: string
  /** タイムライン期間ハイライト（Time Ranges）の背景色 (オプション) */
  timeRangeBg?: string
  /** タイムライン期間ハイライト（Time Ranges）の境界線色 (オプション) */
  timeRangeBorder?: string
  /** タイムライン期間ハイライト（Time Ranges）のラベル文字色 (オプション) */
  timeRangeText?: string
  /** イナズマ線（進捗線）の基本色 (オプション) */
  progressLine?: string
  /** イナズマ線（進捗線）の遅延色 (オプション) */
  progressLineBehind?: string
  /** イナズマ線（進捗線）の先行色 (オプション) */
  progressLineAhead?: string
  /** イナズマ線（進捗線）の基準日ガイド線色 (オプション) */
  progressLineBase?: string
  /** トータルフロート（全余裕）バーの色 (オプション) */
  totalFloat?: string
  /** フリーフロート（自由余裕）バーの色 (オプション) */
  freeFloat?: string
  /** 負のフロート（スケジュール超過）強調色 (オプション) */
  negativeFloat?: string
}

/**
 * テーマセット (light/dark)
 */
export interface ThemeColors {
  light: ThemeColorPalette
  dark: ThemeColorPalette
}

/**
 * タスクの移動モード
 */
export type GanttTaskMoveMode = 'copy' | 'move'

/**
 * 依存関係の接続ポイント（バーのどちら側か）
 */
export type DependencyEndpoint = 'start' | 'end'

/**
 * 依存関係作成イベントの詳細データ
 */
export interface DependencyCreateEventDetail {
  /** 接続元のタスクID */
  sourceTaskId: string
  /** 接続元のエンドポイント（start=左端, end=右端） */
  sourceEndpoint: DependencyEndpoint
  /** 接続先のタスクID */
  targetTaskId: string
  /** 接続先のエンドポイント（start=左端, end=右端） */
  targetEndpoint: DependencyEndpoint
  /** 作成された依存関係の種別 ('FS' | 'SS' | 'FF' | 'SF') */
  type?: DependencyType
}

/**
 * 依存関係線クリックイベントの詳細データ
 */
export interface DependencyClickEventDetail {
  /** 接続元のタスクID */
  sourceTaskId: string
  /** 接続先のタスクID */
  targetTaskId: string
  /** 元のマウスイベント */
  event: MouseEvent
}

/**
 * 依存関係編集アクション（鉛筆ボタンクリックやダブルクリック等）イベントの詳細データ
 */
export interface DependencyEditEventDetail {
  /** 接続元のタスクID */
  sourceTaskId: string
  /** 接続先のタスクID */
  targetTaskId: string
  /** 元のマウスイベント */
  event?: MouseEvent
}

/**
 * 依存関係線削除イベントの詳細データ
 */
export interface DependencyDeleteEventDetail {
  /** 接続元のタスクID */
  sourceTaskId: string
  /** 接続先のタスクID */
  targetTaskId: string
  /** 元のイベント（Deleteキー時は KeyboardEvent、×ボタンクリック時は MouseEvent など） */
  originalEvent?: Event
}

/**
 * `updateDependency()` に渡す更新パラメータ
 */
export interface DependencyUpdateInput {
  /** 新しい依存関係の種別 ('FS' | 'SS' | 'FF' | 'SF') */
  type?: DependencyType
  /** 新しいラグ期間（分単位。1日 = 1440） */
  lag?: number
  /** 新しいラグ日数（lag 未指定時に日数×1440分へ自動変換する糖衣指定） */
  lagDays?: number
}

/**
 * 依存関係リンク更新直前フック (beforeDependencyUpdate) の詳細データ
 */
export interface BeforeDependencyUpdateHookDetail {
  /** 先行タスク（接続元）のID */
  sourceTaskId: string
  /** 後続タスク（接続先）のID */
  targetTaskId: string
  /** 更新後の正規化済み依存関係リンク */
  dependency: Required<GanttDependencyLink>
  /** 更新前の正規化済み依存関係リンク */
  previousDependency: Required<GanttDependencyLink>
}

/**
 * 依存関係更新イベント (dependency-update) の詳細データ
 */
export interface DependencyUpdateEventDetail {
  /** 先行タスク（接続元）のID */
  sourceTaskId: string
  /** 後続タスク（接続先）のID */
  targetTaskId: string
  /** 更新後の正規化済み依存関係リンク */
  dependency: Required<GanttDependencyLink>
  /** 更新前の正規化済み依存関係リンク */
  previousDependency: Required<GanttDependencyLink>
  /** 自動スケジューリング連動により日程が更新されたタスク一覧 */
  affectedTasks?: Array<{
    task: GanttTask
    rowId: string
    oldStart: Date
    oldEnd: Date
  }>
}

/**
 * 依存関係線選択変更イベントの詳細データ
 */
export interface DependencySelectEventDetail {
  /** 選択された依存関係。選択解除時は null */
  selected: {
    sourceTaskId: string
    targetTaskId: string
  } | null
}

/**
 * マーカーダブルクリックイベントの詳細データ
 */
export interface MarkerDblClickEventDetail {
  /** 対象のマーカー */
  marker: GanttMarker
  /** マーカーが属する行ID */
  rowId: string
  /** 元のマウスイベント */
  event: MouseEvent
}

/**
 * マーカー右クリック（コンテキストメニュー）イベントの詳細データ
 */
export interface MarkerContextMenuEventDetail {
  /** 対象のマーカー */
  marker: GanttMarker
  /** マーカーが属する行ID */
  rowId: string
  /** 元のマウスイベント */
  event: MouseEvent
}

/**
 * タスク削除イベントの詳細データ
 */
export interface TaskDeleteEventDetail {
  /** 削除対象のタスクID配列 */
  taskIds: string[]
  /** 元のキーボードイベント */
  event: KeyboardEvent
}

/**
 * タスク新規作成イベント (task-create) の詳細データ
 */
export interface TaskCreateEventDetail {
  /** 新規作成されたタスク */
  task: GanttTask
  /** 作成先の行ID */
  rowId: string
  /** 更新後の対象行データ */
  row: GanttRow
  /** 作成方法 ('drag' | 'dblclick') */
  source: 'drag' | 'dblclick'
}

/**
 * タスク新規作成直前フック (beforeTaskCreate) の詳細データ
 */
export interface BeforeTaskCreateHookDetail {
  /** 作成予定のタスク */
  task: GanttTask
  /** 作成先の行ID */
  rowId: string
  /** 作成前の対象行データ */
  row: GanttRow
  /** 作成方法 ('drag' | 'dblclick') */
  source: 'drag' | 'dblclick'
}

/**
 * ズーム変更イベントの詳細データ
 */
export interface ZoomChangeEventDetail {
  /** ズーム後の pxPerDay */
  pxPerDay: number
  /** ズーム後の pxPerMonth（月単位モード時のみ） */
  pxPerMonth?: number
  /** ズーム倍率 (1.0 = 100%) */
  zoomScale: number
  /** ズームパーセンテージ */
  zoomPercent: number
  /** セマンティック・ズーム有効時の現在の表示スケール */
  semanticScale?: GanttSemanticZoomScale
}

/**
 * タスク進捗変更イベントの詳細データ
 */
export interface TaskProgressChangeEventDetail {
  /** 対象のタスク */
  task: GanttTask
  /** 新しい進捗率 (0〜100) */
  progress: number
  /** 変更前の進捗率 */
  originalProgress?: number
  /** キャンセルされたかどうか */
  cancelled?: boolean
}

/**
 * タスク期限（デッドライン）変更イベントの詳細データ
 */
export interface TaskDeadlineChangeEventDetail {
  /** 対象のタスク */
  task: GanttTask
  /** 新しい期限日時 */
  deadline: Date
  /** 変更前の期限日時 */
  originalDeadline?: Date
  /** キャンセルされたかどうか */
  cancelled?: boolean
}

/**
 * 画像・PDFエクスポートのオプション
 */
export interface ExportImageOptions {
  /** ダウンロード時のファイル名（拡張子なし）。省略時は 'gantt-chart' */
  filename?: string
  /** true の場合、自動的にファイルダウンロードを開始する。デフォルト: false */
  download?: boolean
  /** PNG 出力時のスケール倍率（高解像度化）。デフォルト: 2 */
  scale?: number
  /** 画像を指定したピクセル数で縦に分割し、分割位置にカレンダー（ヘッダー）を挿入する。未指定時は分割しない */
  splitHeight?: number
  /** エクスポート時に一時的にズーム倍率を100%に正規化するかどうか。デフォルト: true */
  normalizeZoom?: boolean
  /** PDF の用紙サイズ ('auto': チャート単一ページ [デフォルト] | 'a4' | 'a3' | 'letter') */
  pageSize?: 'auto' | 'a4' | 'a3' | 'letter'
  /** PDF の向き ('auto' | 'landscape' | 'portrait'。デフォルト: 'auto') */
  orientation?: 'auto' | 'landscape' | 'portrait'
  /** マルチページ PDF 分割時に各ページ上部へカレンダーヘッダーを再掲するか (デフォルト: true) */
  repeatCalendarHeader?: boolean
  /** マルチページ PDF 横分割時に各ページ左端へ行ヘッダーを再掲するか (デフォルト: true) */
  repeatRowHeader?: boolean
  /** マルチページ PDF のページ余白 (mm、デフォルト: 10) */
  margin?: number
  /** 巨大チャート描画時の Canvas 最大総ピクセル数ガード (デフォルト: 67108864) */
  maxCanvasPixels?: number
}

/**
 * コマンド（編集操作）発生イベントの詳細データ
 */
export interface CommandEventDetail {
  /** 実行されたコマンド */
  command: GanttCommand
}

/**
 * 履歴状態変更イベントの詳細データ
 */
export interface HistoryChangeEventDetail extends HistoryState {}

export type { GanttCommand, HistoryState, HistoryManagerOptions, GanttCommandType, IHistoryManager }
export type { MoguchartLocale } from './i18n.js'

/**
 * 組み込み標準カラムのID
 */
export type GanttBuiltinColumnId =
  | 'wbs'
  | 'name'
  | 'startDate'
  | 'endDate'
  | 'startMonth'
  | 'endMonth'
  | 'startDateTime'
  | 'endDateTime'
  | 'duration'
  | 'workingDays'
  | 'progress'
  | 'deadline'
  | 'totalFloat'
  | 'freeFloat'

/**
 * インラインエディタの種類
 */
export type GanttColumnEditorType = 'text' | 'number' | 'date' | 'datetime' | 'month' | 'select' | 'multiselect'

/**
 * セレクトボックス型エディタの選択肢定義
 */
export interface GanttColumnSelectOption {
  /** 表示ラベル */
  label: string
  /** 設定される値 */
  value: any
}

/**
 * インラインセル編集時のセル間移動方向
 * - 'next': 次の編集可能セル（右方向、行末で次行の先頭へ折り返し）[Tab]
 * - 'prev': 前の編集可能セル（左方向、行頭で前行の末尾へ折り返し）[Shift+Tab]
 * - 'down': 同じカラムの下の編集可能行 [Enter]
 * - 'up': 同じカラムの上の編集可能行 [Shift+Enter]
 */
export type GridCellNavigationDirection = 'next' | 'prev' | 'down' | 'up'

/**
 * カスタムセルエディタ生成関数に渡されるコンテキスト
 */
export interface GanttCellEditorContext<TRow = GanttRow, TTask = GanttTask> {
  /** 現在のセル値 */
  value: any
  /** 対象の行データ */
  row: TRow
  /** 対象行のタスク配列 */
  tasks: TTask[]
  /** カラム定義 */
  column: GanttColumn<TRow, TTask>
  /** 現在の適用テーマ ('light' | 'dark') */
  theme?: 'light' | 'dark'
  /** 編集途中の現在値をホスト行へ同期するコールバック（別セルクリック時の自動確定等に利用） */
  onChange?: (currentValue: any) => void
  /** 編集を確定して反映するコールバック（navigationDirection 指定時は確定後に隣接セルへ移動） */
  commit: (newValue: any, navigationDirection?: GridCellNavigationDirection) => void
  /** 編集をキャンセルして閉じるコールバック */
  cancel: () => void
}

/**
 * マルチカラムデータグリッドのカラム定義
 */
export interface GanttColumn<TRow = GanttRow, TTask = GanttTask> {
  /** カラム識別子 (例: 'wbs', 'name', 'startDate', 'endDate', 'duration', 'progress' または任意のカスタム文字列) */
  id: GanttBuiltinColumnId | (string & {})
  /** ヘッダー表示名 (未指定時はロケール辞書または id を使用) */
  title?: string
  /** 列幅 (px)。未指定時はデフォルト幅 */
  width?: number
  /** リサイズ可能な最小幅 (px)。デフォルト: 40 */
  minWidth?: number
  /** リサイズ可能な最大幅 (px) */
  maxWidth?: number
  /** テキストの水平配置 */
  align?: 'left' | 'center' | 'right'
  /** ユーザーによる幅リサイズを許可するか (デフォルト: true) */
  resizable?: boolean
  /** ユーザーによるドラッグでの列並び替えを許可するか (デフォルト: true) */
  reorderable?: boolean
  /** カラムを左側に固定（ピン留め）表示するか ('left' または true 指定時にグリッド横スクロール時も左端に固定) */
  pinned?: 'left' | boolean
  /** カラムを表示するか (デフォルト: true) */
  visible?: boolean
  /** 階層ツリー（インデント＋展開折りたたみトグルボタン）を配置するカラムかどうか (デフォルト: 'name' カラム) */
  isTreeColumn?: boolean
  /** 行オブジェクト内の参照プロパティ名 (カスタムカラム用) */
  field?: string
  /** 値を独自取得するためのカスタム関数 */
  valueGetter?: (row: TRow, tasks: TTask[], wbsCode?: string) => any
  /** 表示用文字列フォーマッター */
  formatter?: (value: any, row: TRow, tasks: TTask[], locale?: MoguchartLocale) => string
  /** HTML/DOM カスタムレンダラー (HTMLElement または HTML文字列を返す) */
  renderCell?: (value: any, row: TRow, tasks: TTask[], locale?: MoguchartLocale) => HTMLElement | string
  /**
   * セルのインライン編集を許可するかどうか、または行・タスクに応じた判定関数。
   * 未指定時は標準カラム（'wbs' 以外）および field / valueSetter 指定のあるカスタムカラムで有効。
   * ※ ただし日付・期間・進捗カラムは1行1タスクの通常行のみ編集可能（サマリー行・複数タスク行は編集不可）。
   */
  editable?: boolean | ((row: TRow, tasks: TTask[]) => boolean)
  /**
   * インラインエディタの種類、またはカスタムエディタ生成関数。
   * 未指定時はカラムIDから自動判定される。
   */
  editor?: GanttColumnEditorType | ((context: GanttCellEditorContext<TRow, TTask>) => HTMLElement)
  /**
   * editor: 'select' の場合の選択肢配列、または動的に選択肢を返す関数
   */
  editorOptions?: GanttColumnSelectOption[] | ((row: TRow, tasks: TTask[]) => GanttColumnSelectOption[])
  /** 数値エディタ ('number') の最小値 */
  editorMin?: number
  /** 数値エディタ ('number') の最大値 */
  editorMax?: number
  /** 数値エディタ ('number') のステップ値 */
  editorStep?: number
  /**
   * インライン編集確定時に行データを更新するカスタムセッター関数。
   * 新しい行オブジェクトを返すか、引数 row（クローン済み）を直接書き換える。
   * false を返した場合は編集をキャンセル（無効値として破棄）する。
   */
  valueSetter?: (row: TRow, newValue: any, tasks: TTask[], column: GanttColumn<TRow, TTask>) => TRow | boolean | void
  /** カラムヘッダークリックによるソートを許可するか (デフォルト: true) */
  sortable?: boolean
  /** カスタムソート比較関数（負数: aが先、正数: bが先、0: 同順位） */
  comparator?: (aValue: any, bValue: any, rowA: TRow, rowB: TRow, direction?: GridSortDirection) => number
  /** 固定フッター集計行用のカスタム値取得関数 */
  footerValueGetter?: (rows: TRow[], column: GanttColumn<TRow, TTask>) => any
  /** 固定フッター集計行用のカスタム表示フォーマッター */
  footerFormatter?: (value: any, rows: TRow[], column: GanttColumn<TRow, TTask>, locale?: MoguchartLocale) => string
  /** 固定フッター集計行用のHTML/DOMカスタムレンダラー */
  renderFooterCell?: (value: any, rows: TRow[], column: GanttColumn<TRow, TTask>, locale?: MoguchartLocale) => HTMLElement | string | unknown
}

/**
 * グリッドカラムのソート方向
 */
export type GridSortDirection = 'asc' | 'desc'

/**
 * グリッドカラムのソート状態
 */
export interface GridSortState {
  /** ソート対象のカラムID */
  columnId: string
  /** ソート方向 ('asc' | 'desc') */
  direction: GridSortDirection
}

/**
 * グリッドセルの座標識別子
 */
export interface GridCellCoord {
  /** 行ID */
  rowId: string
  /** カラムID */
  columnId: string
}

/**
 * グリッドセルの範囲選択状態
 */
export interface GridCellRange {
  /** 選択起点（アンカー）のセル座標 */
  start: GridCellCoord
  /** 選択終点（フォーカス）のセル座標 */
  end: GridCellCoord
}

/**
 * マルチカラムデータグリッド機能に関するオプション
 */
export interface GanttChartOptionGrid {
  /** マルチカラムグリッド表示を有効にするか (columnsが指定されている場合はデフォルト: true) */
  enabled?: boolean
  /** カラム定義の配列 */
  columns?: GanttColumn[]
  /** グリッド領域全体の表示幅 (px)。未指定時は全可視カラム幅の合計、または rowHeader.width */
  width?: number
  /** スプリッターによるグリッド領域全体の幅リサイズを許可するか (デフォルト: true) */
  splitterResizable?: boolean
  /** ドラッグ＆ドロップによるカラム（列）の並び替えを許可するか (デフォルト: true) */
  reorderable?: boolean
  /** カラムヘッダークリックによる階層内ソートを許可するか (デフォルト: true) */
  sortable?: boolean
  /** 現在のカラムソート状態（外部制御または初期値指定用） */
  sortState?: GridSortState | null
  /** グリッド最下部に固定集計フッター行を表示するか (デフォルト: false) */
  showFooter?: boolean
  /** 固定フッター集計行のラベルテキスト (未指定時はロケールの footerLabel または '集計') */
  footerLabel?: string
  /** セル選択・範囲選択およびTSVコピー＆ペーストを有効にするか (デフォルト: true) */
  cellSelection?: boolean
  /** セルの境界線を表示するか (デフォルト: true) */
  showBorders?: boolean
  /** セルのパディング (px)。デフォルト: 4 */
  cellPadding?: number
  /** グリッドセルのインライン編集を有効にするか (デフォルト: false。true指定時に有効、ただし readOnly 時は無効) */
  editable?: boolean
  /** インライン編集を開始するトリガー ('dblclick' | 'click'。デフォルト: 'dblclick') */
  editTrigger?: 'dblclick' | 'click'
}

/**
 * カラムソート変更イベントの詳細データ
 */
export interface ColumnSortEventDetail {
  /** ソートされたカラムID（ソート解除時は null） */
  columnId: string | null
  /** ソート方向（ソート解除時は null） */
  direction: GridSortDirection | null
  /** 更新後のソート状態（ソート解除時は null） */
  sortState: GridSortState | null
  /** 対象のカラム定義 */
  column?: GanttColumn
}

/**
 * グリッドセル選択変更イベントの詳細データ
 */
export interface CellSelectionChangeEventDetail {
  /** 選択されたセル範囲（選択解除時は null） */
  range: GridCellRange | null
  /** 選択範囲に含まれる行ID配列 */
  rowIds: string[]
  /** 選択範囲に含まれるカラムID配列 */
  columnIds: string[]
}

/**
 * グリッドセルのTSVコピーイベントの詳細データ
 */
export interface CellCopyEventDetail {
  /** コピー対象のセル範囲 */
  range: GridCellRange
  /** コピーされたTSV文字列 */
  tsv: string
  /** コピーされた行ID配列 */
  rowIds: string[]
  /** コピーされたカラムID配列 */
  columnIds: string[]
}

/**
 * グリッドセルへのTSV貼り付けイベントの詳細データ
 */
export interface CellPasteEventDetail<TRow = GanttRow> {
  /** 貼り付け起点のセル座標 */
  start: GridCellCoord
  /** 貼り付けられたTSV文字列 */
  tsv: string
  /** 変更されたセルの編集詳細リスト */
  changes: Array<{
    rowId: string
    columnId: string
    oldValue: any
    newValue: any
  }>
  /** 更新後の全行配列 */
  rows: TRow[]
}

/**
 * カラム幅リサイズイベントの詳細データ
 */
export interface ColumnResizeEventDetail {
  /** リサイズされたカラムID */
  columnId: string
  /** 新しいカラム幅 (px) */
  width: number
  /** リサイズ前のカラム幅 (px) */
  previousWidth?: number
  /** リサイズ確定（ドラッグ終了）かどうか */
  isFinal?: boolean
  /** 更新後の全カラム定義配列 */
  columns: GanttColumn[]
}

/**
 * カラム並び替えイベントの詳細データ
 */
export interface ColumnReorderEventDetail {
  /** 移動元のカラムID */
  columnId: string
  /** ドロップ先のターゲットカラムID */
  targetColumnId: string
  /** ドロップ位置 ('left' | 'right') */
  position: 'left' | 'right'
  /** 更新後の全カラム定義配列 */
  columns: GanttColumn[]
  /** 更新後の全カラムID配列 */
  columnIds: string[]
}

/**
 * グリッドセルのインライン編集確定イベントの詳細データ
 */
export interface CellEditEventDetail<TRow = GanttRow, TTask = GanttTask> {
  /** 編集された行ID */
  rowId: string
  /** 編集されたカラムID */
  columnId: string
  /** 編集されたカラム定義 */
  column: GanttColumn<TRow, TTask>
  /** 編集前のセル値 */
  oldValue: any
  /** 編集後の新しいセル値 */
  newValue: any
  /** 更新後の行データ */
  row: TRow
  /** 更新前の行データ */
  previousRow: TRow
  /** 更新対象の単一タスク（該当する場合） */
  task?: TTask
  /** 更新後の全行配列 */
  rows: TRow[]
}

/**
 * グリッドセルのインライン編集確定前フック詳細データ
 */
export interface BeforeCellEditHookDetail<TRow = GanttRow, TTask = GanttTask> {
  /** 編集対象の行ID */
  rowId: string
  /** 編集対象のカラムID */
  columnId: string
  /** 編集対象のカラム定義 */
  column: GanttColumn<TRow, TTask>
  /** 編集前のセル値 */
  oldValue: any
  /** 編集後の新しいセル値 */
  newValue: any
  /** エディタから入力された生データ */
  rawValue: any
  /** 編集前の行データ */
  row: TRow
  /** 更新対象の単一タスク（該当する場合） */
  task?: TTask
}

/**
 * カレンダー期間変更（自動拡張など）イベントの詳細データ
 */
export interface CalendarRangeChangeEventDetail {
  /** 更新後の開始日時 */
  start: Date
  /** 更新後の終了日時 */
  end: Date
  /** 更新前の開始日時 */
  previousStart: Date
  /** 更新前の終了日時 */
  previousEnd: Date
  /** 拡張された方向 ('start' | 'end' | 'both') */
  direction: 'start' | 'end' | 'both'
}

/**
 * ビューポート状態（スクロール位置・可視範囲・ズーム状態）
 */
export interface GanttViewportState {
  scrollLeft: number
  scrollTop: number
  viewportWidth: number
  viewportHeight: number
  rowHeaderWidth: number
  calendarHeight: number
  visibleStartX: number
  visibleEndX: number
  visibleRowStartIndex: number
  visibleRowEndIndex: number
  pxPerDay: number
  pxPerMonth?: number
  zoomPercent: number
  zoomScale: number
}

/**
 * プラグインのオーバーレイ描画スロットに渡されるコンテキスト
 */
export interface GanttOverlayRenderContext<TChart = any> {
  chart: TChart
  rows: GanttRow[]
  displayRows: GanttRow[]
  option: GanttChartOption
  theme: 'light' | 'dark'
  calendarHeight: number
  rowHeaderWidth: number
  contentWidth: number
  totalHeight: number
  scrollLeft: number
  scrollTop: number
  viewportWidth: number
  viewportHeight: number
  visibleStartX: number
  visibleEndX: number
  isExporting: boolean
  getDateX: (date: Date) => number
  xToDate: (x: number) => Date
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
  rowLayouts: Array<{ top: number; height: number }>
}

/**
 * 行データ配列の変更イベント (rows-change) の詳細データ型
 */
export type RowsChangeEventDetail<TRow = GanttRow> = TRow[]

/**
 * フィルタリング状態変更イベント (filter-change) の詳細データ
 */
export interface FilterChangeEventDetail {
  /** 現在適用されているフィルタ設定（解除時は null） */
  filter: GanttFilterConfig | null
  /** フィルタリング評価結果 */
  result: GanttFilterResult
}

/**
 * scrollToDate / scrollToToday のオプション
 */
export interface ScrollToDateOptions {
  /** タイムライン可視領域内での水平配置 ('start': 左端 | 'center': 中央 [デフォルト] | 'end': 右端) */
  align?: 'start' | 'center' | 'end'
  /** スクロール挙動 ('auto' | 'smooth' | 'instant'。デフォルト: 'smooth') */
  behavior?: ScrollBehavior
}

/**
 * scrollToRow のオプション
 */
export interface ScrollToRowOptions {
  /** 可視領域内での垂直配置 ('start': 上端 | 'center': 中央 | 'nearest': 最小移動 [デフォルト]) */
  align?: 'start' | 'center' | 'nearest'
  /** スクロール挙動 ('auto' | 'smooth' | 'instant'。デフォルト: 'smooth') */
  behavior?: ScrollBehavior
}

/**
 * expandToRow のオプション
 */
export interface ExpandToRowOptions {
  /** 親行を展開した後に対象行へスクロールするか (デフォルト: true) */
  scroll?: boolean
  /** スクロール時の垂直配置 */
  align?: 'start' | 'center' | 'nearest'
  /** スクロール挙動 */
  behavior?: ScrollBehavior
}

/**
 * GanttChartElement が発火する全公開カスタムイベントの型マップ（単一ソース）
 */
export interface GanttChartEventMap {
  'chart-contextmenu': CustomEvent<ChartContextMenuEventDetail>
  'minimap-move': CustomEvent<MinimapMoveEventDetail>
  'minimap-resize': CustomEvent<MinimapResizeEventDetail>
  'minimap-collapse': CustomEvent<MinimapCollapseEventDetail>
  'task-update': CustomEvent<TaskUpdateEventDetail>
  'bar-hover': CustomEvent<BarHoverEventDetail>
  'task-click': CustomEvent<TaskClickEventDetail>
  'task-dblclick': CustomEvent<TaskClickEventDetail>
  'task-contextmenu': CustomEvent<TaskContextMenuEventDetail>
  'task-drop': CustomEvent<TaskDropEventDetail>
  'row-reordered': CustomEvent<RowReorderEventDetail>
  'row-header-resize': CustomEvent<RowHeaderResizeEventDetail>
  'row-selection-change': CustomEvent<RowSelectionChangeEventDetail>
  'bar-selection-change': CustomEvent<BarSelectionChangeEventDetail>
  'row-header-click': CustomEvent<RowHeaderClickEventDetail>
  'row-header-dblclick': CustomEvent<RowHeaderDblClickEventDetail>
  'row-header-contextmenu': CustomEvent<RowHeaderContextMenuEventDetail>
  'row-toggle-collapse': CustomEvent<RowToggleCollapseEventDetail>
  'dependency-create': CustomEvent<DependencyCreateEventDetail>
  'dependency-click': CustomEvent<DependencyClickEventDetail>
  'dependency-edit': CustomEvent<DependencyEditEventDetail>
  'dependency-delete': CustomEvent<DependencyDeleteEventDetail>
  'dependency-select': CustomEvent<DependencySelectEventDetail>
  'dependency-update': CustomEvent<DependencyUpdateEventDetail>
  'marker-dblclick': CustomEvent<MarkerDblClickEventDetail>
  'marker-contextmenu': CustomEvent<MarkerContextMenuEventDetail>
  'task-create': CustomEvent<TaskCreateEventDetail>
  'task-delete': CustomEvent<TaskDeleteEventDetail>
  'zoom-change': CustomEvent<ZoomChangeEventDetail>
  'task-progress-change': CustomEvent<TaskProgressChangeEventDetail>
  'task-deadline-change': CustomEvent<TaskDeadlineChangeEventDetail>
  'command': CustomEvent<CommandEventDetail>
  'history-change': CustomEvent<HistoryChangeEventDetail>
  'column-resize': CustomEvent<ColumnResizeEventDetail>
  'column-reorder': CustomEvent<ColumnReorderEventDetail>
  'column-sort': CustomEvent<ColumnSortEventDetail>
  'cell-selection-change': CustomEvent<CellSelectionChangeEventDetail>
  'cell-copy': CustomEvent<CellCopyEventDetail>
  'cell-paste': CustomEvent<CellPasteEventDetail>
  'cell-edit': CustomEvent<CellEditEventDetail>
  'rows-change': CustomEvent<RowsChangeEventDetail>
  'calendar-range-change': CustomEvent<CalendarRangeChangeEventDetail>
  'filter-change': CustomEvent<FilterChangeEventDetail>
  'time-range-click': CustomEvent<TimeRangeClickEventDetail>
  'time-range-contextmenu': CustomEvent<TimeRangeClickEventDetail>
  'progress-line-point-click': CustomEvent<ProgressLinePointClickEventDetail>
}

export type GanttChartEventName = keyof GanttChartEventMap




