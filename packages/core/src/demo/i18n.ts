// デモページ用UIテキスト定義
export interface DemoTexts {
  viewMode: string
  dayUnit: string
  weekUnit: string
  monthUnit: string
  hourUnit: string
  theme: string
  readOnlyMode: string
  showDragInfo: string
  enableRowReorder: string
  enableCrossRowMove: string
  showMinimap: string
  autoUpdateTime: string
  customRendering: string
  rowHeaderResize: string
  showHiddenRows: string
  showConnectors: string
  showTime: string
  showQuarters: string
  quarterStartMonthLabel: string
  fiscalYearJan: string
  fiscalYearApr: string
  fiscalYearOct: string
  autoExtendTimeline: string
  largeScaleMode: string
  showYearMonth: string
  showDates: string
  showCurrentTimeLine: string
  showCurrentTimeBadge: string
  snapUnit: string
  barHeight: string
  dayWidth: string
  rowHeaderWidth: string
  zoomLevel: string
  resetZoom: string
  resetZoomTitle: string
  tooltipDelay: string
  cursorTooltip: string
  stickyBarLabel: string
  scrollToToday: string
  enableProgress: string
  editableProgress: string
  showProgressLabel: string
  showSummaryProgressLabel: string
  enableMarqueeSelection: string
  enableSemanticZoom: string
  enableTaskCreation: string
  semanticScaleBadge: (scaleLabel: string) => string
  presetLabel: string
  presetStandardWbs: string
  presetStandardWbsDesc: string
  presetInteractiveUx: string
  presetInteractiveUxDesc: string
  presetBaselineCpm: string
  presetBaselineCpmDesc: string
  presetSpreadsheetGrid: string
  presetSpreadsheetGridDesc: string
  presetHourlySchedule: string
  presetHourlyScheduleDesc: string
  enableBaseline: string
  enableDeadline: string
  editableDeadline: string
  highlightOverdue: string
  showDeadlineConnector: string
  enableGrid: string
  enableGridEdit: string
  pinLeadingColumns: string
  showWorkingDaysColumn: string
  showDeadlineColumn: string
  searchPlaceholder: string
  filterAll: string
  filterIncomplete: string
  filterOverdue: string
  filterMilestones: string
  filterModeLabel: string
  filterModeHide: string
  filterModeDim: string
  filterClear: string
  filterCountBadge: (matched: number, total: number) => string
  labelPosition: string
  labelInside: string
  labelRight: string
  labelLeft: string
  labelAuto: string
  calendarModeLabel: string
  calendarModeCalendar: string
  calendarModeWeekends: string
  calendarModeHolidays: string
  nonWorkingDaysLabel: string
  enableCustomNonWorkingDates: string
  preserveWorkingDaysOnDrag: string
  baselinePosition: string
  highlightDelay: string
  collapseAll: string
  collapseAllTitle: string
  expandAll: string
  expandAllTitle: string
  exportPngTitle: string
  exportPdfTitle: string
  exportExcelTitle: string
  undoTitle: string
  redoTitle: string
  excelFilename: string
  // セクションタイトル・設定パネルタブ
  settingsButton: string
  closeSettings: string
  tabDisplaySize: string
  tabCalendar: string
  tabBehavior: string
  tabTracking: string
  tabGrid: string
  showCriticalPath: string
  autoScheduleLabel: string
  scheduleModeLabel: string
  constraintShadeLabel: string
  clampConstraintLabel: string
  cursorLine: string
  lineStyle: string
  lineCurve: string
  lineOrthogonal: string
  monthWidth: string
  sectionCalendar: string
  sectionBehavior: string
  sectionProgress: string
  sectionBaseline: string
  sectionDeadline: string
  sectionTimeRanges: string
  sectionProgressLine: string
  sectionFloat: string
  enableTimeRanges: string
  enableProgressLine: string
  enableFloat: string
  floatModeLabel: string
  showFloatLabel: string
  timeRangeSprint1: string
  timeRangeSprint2: string
  timeRangeFreeze: string
  sectionGrid: string
  sectionSize: string
  oneDay: string
  oneMonth: string
  minutes: (n: number) => string
  candidateTasks: string
  duration: string
  daysUnit: string
  hoursUnit: string
  weeksUnit: string
  monthsUnit: string
  weekStartDay: string
  dayNames: string[]
  noTasks: string
  // データ用テキスト
  project: (n: number) => string
  requirementsDefinition: string
  design: string
  assignee: (n: number) => string
  morningMeeting: string
  taskA: string
  break_: string
  taskB: string
  reviewDeadline: string
  releaseScheduled: string
  alphaRelease: string
  betaRelease: string
  officialRelease: string
  newTaskA: string
  newTaskB: string
  meetingSetup: string
  patternTask: string
  labelStyleTask: string
  deadlineTaskTemplate: string
  // ショーケース用タスク名
  planning: string
  development: string
  testing: string
  release: string
  review: string
  deployment: string
  research: string
  prototyping: string
  codeReview: string
  bugfix: string
  documentation: string
  integration: string
  uiDesign: string
  backendDev: string
  frontendDev: string
  qaTest: string
  staging: string
  monitoring: string
  // WBS ショーケース用テキスト
  wbsRoot: string
  wbsPhase1: string
  wbsTask1: string
  wbsTask2: string
  wbsMilestone1: string
  wbsPhase2: string
  wbsTask3: string
  wbsTask4: string
  wbsMilestone2: string
  milestoneTemplate: string
  // 単一タスク（1行1タスク）ショーケース用テキスト
  singleTask1: string
  singleTask2: string
  singleTask3: string
  // スケジュール制約 (SNET / FNLT) ショーケース用テキスト
  constraintSnetRow: string
  constraintFnltRow: string
  constraintChainRow: string
  constraintSnetTask: string
  constraintFnltTask: string
  constraintChainPred: string
  constraintChainSnet: string
  constraintChainFnlt: string
  // コンテキストメニュー
  edit: string
  duplicate: string
  delete_: string
  editDetail: (name: string, id: string) => string
  editAction: (name: string) => string
  duplicateAction: (name: string) => string
  moveTo: (name: string) => string
}

export const jaTexts: DemoTexts = {
  viewMode: '表示モード:',
  dayUnit: '日単位',
  weekUnit: '週単位',
  monthUnit: '月単位',
  hourUnit: '時間単位',
  theme: 'テーマ:',
  readOnlyMode: '表示専用モード',
  showDragInfo: 'ドラッグ情報を表示',
  enableRowReorder: '行の並び替えを有効化',
  enableCrossRowMove: '行を跨いだタスク移動を有効化',
  showMinimap: 'ミニマップ（全体鳥瞰）を表示',
  autoUpdateTime: '現在時刻を自動更新',
  customRendering: 'カスタムレンダリング有効',
  rowHeaderResize: '行ヘッダーのリサイズ許可',
  showHiddenRows: '非表示行を表示 (5行おき)',
  showConnectors: '接続ポイント（丸印）を表示',
  showTime: '時間を表示',
  showQuarters: '四半期ヘッダーを表示',
  quarterStartMonthLabel: '年度開始:',
  fiscalYearJan: '1月始まり (暦年)',
  fiscalYearApr: '4月始まり (日本年度 FY)',
  fiscalYearOct: '10月始まり (米国年度)',
  autoExtendTimeline: '期間端で自動拡張',
  largeScaleMode: '大規模データ (3年・200行)',
  showYearMonth: '年月を表示',
  showDates: '日付を表示',
  showCurrentTimeLine: '現在時刻線を表示',
  showCurrentTimeBadge: '現在時刻バッジを表示',
  snapUnit: 'スナップ単位:',
  barHeight: 'バーの高さ:',
  dayWidth: '1日の幅:',
  rowHeaderWidth: '行ヘッダーの幅:',
  zoomLevel: '表示倍率:',
  resetZoom: '100%に戻す',
  resetZoomTitle: '表示倍率を100%に戻す (Cmd/Ctrl + 0)',
  tooltipDelay: 'ツールチップ遅延:',
  cursorTooltip: 'カーソル追従ツールチップ',
  stickyBarLabel: '長期間バー Sticky ラベル',
  scrollToToday: '今日へ移動',
  enableProgress: '進捗表示',
  editableProgress: '進捗ドラッグ編集',
  showProgressLabel: '進捗ラベル表示',
  showSummaryProgressLabel: 'サマリー進捗ラベル表示',
  enableMarqueeSelection: '矩形範囲選択（ドラッグ選択）',
  enableSemanticZoom: 'セマンティック・ズーム (月⇄週⇄日⇄時間の連続切替)',
  enableTaskCreation: 'タイムライン新規タスク作成 (Alt+ドラッグ / ダブルクリック)',
  semanticScaleBadge: (scaleLabel) => `粒度: ${scaleLabel}`,
  presetLabel: 'ユースケース・プリセット',
  presetStandardWbs: '標準 WBS・工程管理',
  presetStandardWbsDesc: 'WBS階層・依存関係リンク・自動スケジューリング・稼働日カレンダーを備えた標準構成',
  presetInteractiveUx: '連続ズーム＆直接タスク作成',
  presetInteractiveUxDesc: 'Ctrl/Cmd+ホイールで四半期/月⇄週⇄日⇄時間を連続遷移 ｜ 空白タイムラインを Alt+ドラッグ または ダブルクリックで新規タスク作成',
  presetBaselineCpm: '予実・期限・クリティカルパス',
  presetBaselineCpmDesc: 'ベースライン比較・デッドライン超過バッジ・クリティカルパス強調を有効化したPM向け構成',
  presetSpreadsheetGrid: 'スプレッドシート高速編集',
  presetSpreadsheetGridDesc: 'マルチカラム固定列・インラインセル編集・範囲選択＆TSVコピペ・WBS階層フィルタを有効化した構成',
  presetHourlySchedule: '時間割・シフトスケジュール',
  presetHourlyScheduleDesc: '時間単位タイムライン・15分スナップ・同一行の複数タスク自動段組みを有効化した短期スケジュール構成',
  enableBaseline: '予実管理（ベースライン）を表示',
  enableDeadline: 'デッドラインを表示',
  editableDeadline: 'ドラッグで期限変更',
  highlightOverdue: '期限超過をハイライト',
  showDeadlineConnector: '補助線を表示',
  enableGrid: 'マルチカラムグリッドを表示',
  enableGridEdit: 'インライン編集を有効化 (ダブルクリック)',
  pinLeadingColumns: '先頭列 (WBS・タスク名) を左固定',
  showWorkingDaysColumn: '稼働日数カラムを表示',
  showDeadlineColumn: '期限カラムを表示',
  searchPlaceholder: 'タスク名・WBS番号で検索...',
  filterAll: 'すべて',
  filterIncomplete: '未完了',
  filterOverdue: '期限超過・遅延',
  filterMilestones: 'マイルストーン',
  filterModeLabel: '非一致行:',
  filterModeHide: '非表示 (WBS維持)',
  filterModeDim: '減光',
  filterClear: 'クリア',
  filterCountBadge: (matched, total) => `${matched} / ${total} 行一致`,
  labelPosition: 'ラベル配置:',
  labelInside: '内部 (Inside)',
  labelRight: '右 (Right)',
  labelLeft: '左 (Left)',
  labelAuto: '自動 (Auto)',
  calendarModeLabel: '稼働日モード:',
  calendarModeCalendar: '暦日 (すべて稼働)',
  calendarModeWeekends: '土日除外',
  calendarModeHolidays: '土日祝・定休日除外',
  nonWorkingDaysLabel: '定休日(曜日):',
  enableCustomNonWorkingDates: '特定日・期間の休業日を適用',
  preserveWorkingDaysOnDrag: 'ドラッグ移動時に稼働日数を維持',
  baselinePosition: '配置位置:',
  highlightDelay: '遅延タスクをハイライト',
  collapseAll: '折りたたみ',
  collapseAllTitle: '親行を一括折りたたみ',
  expandAll: '展開',
  expandAllTitle: 'すべての行を展開',
  exportPngTitle: 'PNG形式でガントチャートを画像エクスポート',
  exportPdfTitle: 'PDF形式でガントチャートをエクスポート',
  exportExcelTitle: 'Excel (.xlsx) 形式でガントチャートをエクスポート',
  undoTitle: '元に戻す (Cmd+Z / Ctrl+Z)',
  redoTitle: 'やり直す (Cmd+Shift+Z / Ctrl+Y)',
  excelFilename: '工程表',
  settingsButton: '詳細設定',
  closeSettings: '設定パネルを閉じる',
  tabDisplaySize: '表示・サイズ',
  tabCalendar: 'カレンダー・稼働日',
  tabBehavior: '操作・スケジュール',
  tabTracking: '進捗・予実・期限',
  tabGrid: 'データグリッド',
  showCriticalPath: 'クリティカルパス強調',
  autoScheduleLabel: '自動スケジュール連動',
  scheduleModeLabel: '連動モード:',
  constraintShadeLabel: '制約範囲シェード (SNET/FNLT)',
  clampConstraintLabel: '制約境界でクランプ',
  cursorLine: 'カーソル線',
  lineStyle: '接続線:',
  lineCurve: '曲線',
  lineOrthogonal: '直線',
  monthWidth: '月幅:',
  sectionCalendar: 'カレンダー表示',
  sectionBehavior: '動作設定',
  sectionProgress: '進捗管理',
  sectionBaseline: '予実管理 (Baseline)',
  sectionDeadline: 'デッドライン (Deadline)',
  sectionTimeRanges: '期間ハイライト (Time Ranges)',
  sectionProgressLine: 'イナズマ線 (Progress Line)',
  sectionFloat: 'フロート／スラック (Float)',
  enableTimeRanges: '期間帯を表示',
  enableProgressLine: 'イナズマ線を表示',
  enableFloat: 'フロートバーを表示',
  floatModeLabel: '表示種別:',
  showFloatLabel: '余裕日数ラベルを表示',
  timeRangeSprint1: 'スプリント1',
  timeRangeSprint2: '結合テスト期間',
  timeRangeFreeze: 'リリースフリーズ',
  sectionGrid: 'データグリッド',
  sectionSize: 'サイズ設定',
  oneDay: '1日',
  oneMonth: '1ヶ月',
  minutes: (n) => `${n}分`,
  candidateTasks: '◯ タスクテンプレート',
  duration: '期間:',
  daysUnit: '日',
  hoursUnit: '時間',
  weeksUnit: '週',
  monthsUnit: 'ヶ月',
  weekStartDay: '週の始まり:',
  dayNames: ['日曜', '月曜', '火曜', '水曜', '木曜', '金曜', '土曜'],
  noTasks: 'タスクはありません',
  project: (n) => {
    const names = [
      '', // 0 is unused
      '新規ECサイト構築',
      'モバイルアプリ刷新',
      'API基盤リプレース',
      '社内ポータル開発',
      '決済システム導入',
      'データ分析基盤',
      'セキュリティ強化',
      'CI/CDパイプライン',
      'マイクロサービス移行',
      'v2.0リリース',
      '在庫管理システム',
      'CRM連携開発',
      'チャットボット導入',
      '帳票システム刷新',
      'SSO認証基盤',
      'ログ収集基盤',
      '通知サービス構築',
      'CDN最適化',
      'DB移行プロジェクト',
      'パフォーマンス改善',
      'アクセシビリティ対応',
      'i18n多言語対応',
      'ダッシュボード開発',
      'レポート自動生成',
      'ワークフロー自動化',
      'メール配信基盤',
      'ファイル管理システム',
      '検索エンジン改善',
      'AI推薦エンジン',
      'リアルタイム通知',
      'モニタリング基盤',
      'バッチ処理最適化',
      'テスト自動化推進',
      'ドキュメント管理',
      'API Gateway構築',
      'コンテナ環境整備',
      'DR対策構築',
      'データバックアップ',
      'セキュリティ監査',
      '負荷テスト環境',
      'ステージング環境構築',
      '開発環境統一',
      'コードベース統合',
      'UIデザインシステム',
      'ユーザー調査分析',
      'A/Bテスト基盤',
      'フィーチャーフラグ',
      'キャッシュ戦略',
      'GraphQL移行',
      '外部API連携',
    ]
    return names[n] || `プロジェクト ${n}`
  },
  requirementsDefinition: '要件定義',
  design: '設計',
  assignee: (n) => {
    const names = [
      '',
      '田中 太郎', '鈴木 花子', '佐藤 健一', '高橋 美咲', '伊藤 大輔',
      '渡辺 裕子', '山本 翔太', '中村 あおい', '小林 誠', '加藤 さくら',
      '吉田 隆', '山田 真由', '松本 拓海', '井上 彩', '木村 涼介',
      '林 由美子', '清水 蓮', '山口 楓', '池田 悠斗', '橋本 結衣',
      '阿部 将太', '石川 千尋', '前田 陸', '藤田 凛', '岡田 颯太',
      '後藤 葵', '村上 大和', '近藤 ひなた', '坂本 樹', '遠藤 心春',
    ]
    return names[n] || `担当者 ${n}`
  },
  morningMeeting: '朝会',
  taskA: 'タスクA',
  break_: '休憩',
  taskB: 'タスクB',
  reviewDeadline: 'レビュー期限',
  releaseScheduled: 'リリース予定',
  alphaRelease: 'α版リリース',
  betaRelease: 'β版リリース',
  officialRelease: '正式リリース',
  newTaskA: '新規タスクA',
  newTaskB: '新規タスクB',
  meetingSetup: '会議設定',
  patternTask: 'パターン付きタスク',
  labelStyleTask: 'ラベルスタイル付き',
  deadlineTaskTemplate: '期限付きタスク',
  planning: '企画',
  development: '開発',
  testing: 'テスト',
  release: 'リリース',
  review: 'レビュー',
  deployment: 'デプロイ',
  research: '調査',
  prototyping: 'プロトタイプ',
  codeReview: 'コードレビュー',
  bugfix: 'バグ修正',
  documentation: 'ドキュメント',
  integration: '結合',
  uiDesign: 'UI設計',
  backendDev: 'バックエンド開発',
  frontendDev: 'フロントエンド開発',
  qaTest: 'QAテスト',
  staging: 'ステージング',
  monitoring: '監視設定',
  wbsRoot: '📁 WBS: 新規プロダクト開発',
  wbsPhase1: 'フェーズ1: 企画・要件定義',
  wbsTask1: '市場調査 & ヒアリング',
  wbsTask2: '要件定義書作成',
  wbsMilestone1: '要件承認 (マイルストーン)',
  wbsPhase2: 'フェーズ2: UI/UX設計 & プロトタイプ',
  wbsTask3: '画面設計・ワイヤーフレーム',
  wbsTask4: 'プロトタイプ検証',
  wbsMilestone2: 'リリース判定 (マイルストーン)',
  milestoneTemplate: 'マイルストーン',
  singleTask1: 'インフラ設計・クラウド環境構築',
  singleTask2: 'セキュリティ脆弱性診断',
  singleTask3: '運用マニュアル・手順書作成',
  constraintSnetRow: '🔒 SNET制約 (指定日以降に開始)',
  constraintFnltRow: '🔒 FNLT制約 (指定日までに終了)',
  constraintChainRow: '🔒 制約連動チェーン (SNET ➔ FNLT)',
  constraintSnetTask: '外部API仕様待ち [SNET]',
  constraintFnltTask: '法改正対応リリース [FNLT]',
  constraintChainPred: '要件確定',
  constraintChainSnet: '実装 [SNET]',
  constraintChainFnlt: '検収 [FNLT]',
  edit: '編集',
  duplicate: '複製',
  delete_: '削除',
  editDetail: (name, id) => `詳細編集: ${name} (ID: ${id})`,
  editAction: (name) => `編集: ${name}`,
  duplicateAction: (name) => `複製: ${name}`,
  moveTo: (name) => `移動先: ${name}`,
}

export const enTexts: DemoTexts = {
  viewMode: 'View Mode:',
  dayUnit: 'Day',
  weekUnit: 'Week',
  monthUnit: 'Month',
  hourUnit: 'Hour',
  theme: 'Theme:',
  readOnlyMode: 'Read Only',
  showDragInfo: 'Show Drag Info',
  enableRowReorder: 'Enable Row Reorder',
  enableCrossRowMove: 'Enable Cross-Row Move',
  showMinimap: 'Show Minimap (Overview)',
  autoUpdateTime: 'Auto Update Time',
  customRendering: 'Custom Rendering',
  rowHeaderResize: 'Resizable Row Header',
  showHiddenRows: 'Show Hidden Rows (every 5)',
  showConnectors: 'Show Connectors',
  showTime: 'Show Time',
  showQuarters: 'Show Quarter Header',
  quarterStartMonthLabel: 'Fiscal Year:',
  fiscalYearJan: 'Jan (Calendar Year)',
  fiscalYearApr: 'Apr (FY April)',
  fiscalYearOct: 'Oct (FY October)',
  autoExtendTimeline: 'Auto-Extend Timeline',
  largeScaleMode: 'Large Scale (3yr · 200 rows)',
  showYearMonth: 'Show Year/Month',
  showDates: 'Show Dates',
  showCurrentTimeLine: 'Show Current Time Line',
  showCurrentTimeBadge: 'Show Current Time Badge',
  snapUnit: 'Snap Unit:',
  barHeight: 'Bar Height:',
  dayWidth: 'Day Width:',
  rowHeaderWidth: 'Row Header Width:',
  zoomLevel: 'Zoom:',
  resetZoom: 'Reset 100%',
  resetZoomTitle: 'Reset zoom to 100% (Cmd/Ctrl + 0)',
  tooltipDelay: 'Tooltip Delay:',
  cursorTooltip: 'Cursor-Tracking Tooltip',
  stickyBarLabel: 'Sticky Bar Labels',
  scrollToToday: 'Jump to Today',
  enableProgress: 'Show Progress',
  editableProgress: 'Editable Progress',
  showProgressLabel: 'Show Progress Label',
  showSummaryProgressLabel: 'Show Summary Progress Label',
  enableMarqueeSelection: 'Marquee Selection',
  enableSemanticZoom: 'Semantic Zoom (Continuous Month ⇄ Week ⇄ Day ⇄ Hour)',
  enableTaskCreation: 'Timeline Task Creation (Alt+Drag / Double-Click)',
  semanticScaleBadge: (scaleLabel) => `Scale: ${scaleLabel}`,
  presetLabel: 'Scenario Presets',
  presetStandardWbs: 'Standard WBS',
  presetStandardWbsDesc: 'Classic WBS hierarchy with dependency links, auto-scheduling, and working-day calendar.',
  presetInteractiveUx: 'Interactive Create & Semantic Zoom',
  presetInteractiveUxDesc: 'Ctrl/Cmd+Wheel for continuous Quarter/Month ⇄ Week ⇄ Day ⇄ Hour zoom | Alt+Drag or Double-Click empty row to create tasks.',
  presetBaselineCpm: 'Baseline, Deadline & CPM',
  presetBaselineCpmDesc: 'Plan-vs-actual baseline bars, overdue deadline badges, and critical path highlighting.',
  presetSpreadsheetGrid: 'Spreadsheet Grid & Filter',
  presetSpreadsheetGridDesc: 'Pinned multi-column grid, inline cell editing, range TSV copy/paste, and WBS-preserving search.',
  presetHourlySchedule: 'Hourly Shift Schedule',
  presetHourlyScheduleDesc: 'Hour-level timeline with 15-min snapping and automatic multi-task lane stacking.',
  enableBaseline: 'Show Baseline (Plan vs Actual)',
  enableDeadline: 'Show Deadlines',
  editableDeadline: 'Editable Deadlines (Drag)',
  highlightOverdue: 'Highlight Overdue',
  showDeadlineConnector: 'Show Connector Line',
  enableGrid: 'Show Multi-Column Grid',
  enableGridEdit: 'Enable Inline Editing (DblClick)',
  pinLeadingColumns: 'Pin Leading Columns (WBS & Name)',
  showWorkingDaysColumn: 'Show Working Days Column',
  showDeadlineColumn: 'Show Deadline Column',
  searchPlaceholder: 'Search tasks or WBS...',
  filterAll: 'All',
  filterIncomplete: 'Incomplete',
  filterOverdue: 'Overdue',
  filterMilestones: 'Milestones',
  filterModeLabel: 'Unmatched:',
  filterModeHide: 'Hide (Keep WBS)',
  filterModeDim: 'Dim',
  filterClear: 'Clear',
  filterCountBadge: (matched, total) => `${matched} / ${total} matched`,
  labelPosition: 'Label Pos:',
  labelInside: 'Inside',
  labelRight: 'Right',
  labelLeft: 'Left',
  labelAuto: 'Auto',
  calendarModeLabel: 'Calendar Mode:',
  calendarModeCalendar: 'Calendar (All Days)',
  calendarModeWeekends: 'Skip Weekends',
  calendarModeHolidays: 'Skip Weekends & Holidays',
  nonWorkingDaysLabel: 'Non-Working Days:',
  enableCustomNonWorkingDates: 'Apply Custom Holiday Dates',
  preserveWorkingDaysOnDrag: 'Preserve Working Days on Drag',
  baselinePosition: 'Position:',
  highlightDelay: 'Highlight Delayed Tasks',
  collapseAll: 'Collapse',
  collapseAllTitle: 'Collapse all parent rows',
  expandAll: 'Expand',
  expandAllTitle: 'Expand all rows',
  exportPngTitle: 'Export Gantt chart as PNG image',
  exportPdfTitle: 'Export Gantt chart as PDF',
  exportExcelTitle: 'Export Gantt chart as Excel (.xlsx)',
  undoTitle: 'Undo (Cmd+Z / Ctrl+Z)',
  redoTitle: 'Redo (Cmd+Shift+Z / Ctrl+Y)',
  excelFilename: 'gantt-chart',
  settingsButton: 'Settings',
  closeSettings: 'Close settings panel',
  tabDisplaySize: 'Display & Sizing',
  tabCalendar: 'Calendar & Working Days',
  tabBehavior: 'Interaction & Schedule',
  tabTracking: 'Progress, Baseline & Deadline',
  tabGrid: 'Data Grid',
  showCriticalPath: 'Highlight Critical Path',
  autoScheduleLabel: 'Auto Schedule',
  scheduleModeLabel: 'Schedule Mode:',
  constraintShadeLabel: 'Constraint Shade (SNET/FNLT)',
  clampConstraintLabel: 'Clamp on Constraint',
  cursorLine: 'Cursor Line',
  lineStyle: 'Line Style:',
  lineCurve: 'Curve',
  lineOrthogonal: 'Orthogonal',
  monthWidth: 'Month Width:',
  sectionCalendar: 'Calendar',
  sectionBehavior: 'Behavior',
  sectionProgress: 'Progress Management',
  sectionBaseline: 'Baseline Management',
  sectionDeadline: 'Deadline Management',
  sectionTimeRanges: 'Time Ranges',
  sectionProgressLine: 'Progress Line',
  sectionFloat: 'Float / Slack',
  enableTimeRanges: 'Show Time Ranges',
  enableProgressLine: 'Show Progress Line',
  enableFloat: 'Show Float Bars',
  floatModeLabel: 'Float Mode:',
  showFloatLabel: 'Show Float Labels',
  timeRangeSprint1: 'Sprint 1',
  timeRangeSprint2: 'Integration Test',
  timeRangeFreeze: 'Release Freeze',
  sectionGrid: 'Data Grid',
  sectionSize: 'Sizing',
  oneDay: '1 day',
  oneMonth: '1 month',
  minutes: (n) => `${n} min`,
  candidateTasks: '◯ Task Templates',
  duration: 'Duration:',
  daysUnit: 'days',
  hoursUnit: 'hours',
  weeksUnit: 'weeks',
  monthsUnit: 'months',
  weekStartDay: 'Week starts on:',
  dayNames: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  noTasks: 'No tasks',
  project: (n) => {
    const names = [
      '',
      'E-Commerce Platform',
      'Mobile App Redesign',
      'API Infrastructure',
      'Internal Portal',
      'Payment Integration',
      'Data Analytics Platform',
      'Security Enhancement',
      'CI/CD Pipeline',
      'Microservices Migration',
      'v2.0 Release',
      'Inventory Management',
      'CRM Integration',
      'Chatbot Development',
      'Reporting System',
      'SSO Authentication',
      'Log Aggregation',
      'Notification Service',
      'CDN Optimization',
      'Database Migration',
      'Performance Tuning',
      'Accessibility Compliance',
      'i18n Localization',
      'Dashboard Development',
      'Report Automation',
      'Workflow Automation',
      'Email Delivery System',
      'File Management',
      'Search Engine Upgrade',
      'AI Recommendation',
      'Real-time Notifications',
      'Monitoring Platform',
      'Batch Processing',
      'Test Automation',
      'Documentation Hub',
      'API Gateway Setup',
      'Container Environment',
      'Disaster Recovery',
      'Data Backup System',
      'Security Audit',
      'Load Testing Env',
      'Staging Environment',
      'Dev Env Unification',
      'Codebase Consolidation',
      'UI Design System',
      'User Research',
      'A/B Testing Platform',
      'Feature Flags',
      'Cache Strategy',
      'GraphQL Migration',
      'External API Integration',
    ]
    return names[n] || `Project ${n}`
  },
  requirementsDefinition: 'Requirements',
  design: 'Design',
  assignee: (n) => {
    const names = [
      '',
      'Alice Johnson', 'Bob Smith', 'Carol Williams', 'David Brown', 'Emma Davis',
      'Frank Wilson', 'Grace Miller', 'Henry Taylor', 'Ivy Anderson', 'Jack Thomas',
      'Karen Jackson', 'Leo White', 'Mia Harris', 'Noah Martin', 'Olivia Garcia',
      'Paul Martinez', 'Quinn Robinson', 'Ruby Clark', 'Sam Rodriguez', 'Tina Lewis',
      'Umar Lee', 'Vera Walker', 'Will Hall', 'Xena Allen', 'Yuki Young',
      'Zach King', 'Amy Wright', 'Ben Lopez', 'Cara Hill', 'Dan Scott',
    ]
    return names[n] || `Assignee ${n}`
  },
  morningMeeting: 'Morning Meeting',
  taskA: 'Task A',
  break_: 'Break',
  taskB: 'Task B',
  reviewDeadline: 'Review Deadline',
  releaseScheduled: 'Release Planned',
  alphaRelease: 'Alpha Release',
  betaRelease: 'Beta Release',
  officialRelease: 'Official Release',
  newTaskA: 'New Task A',
  newTaskB: 'New Task B',
  meetingSetup: 'Meeting Setup',
  patternTask: 'Patterned Task',
  labelStyleTask: 'Styled Label',
  deadlineTaskTemplate: 'Task with Deadline',
  planning: 'Planning',
  development: 'Development',
  testing: 'Testing',
  release: 'Release',
  review: 'Review',
  deployment: 'Deploy',
  research: 'Research',
  prototyping: 'Prototype',
  codeReview: 'Code Review',
  bugfix: 'Bugfix',
  documentation: 'Docs',
  integration: 'Integration',
  uiDesign: 'UI Design',
  backendDev: 'Backend Dev',
  frontendDev: 'Frontend Dev',
  qaTest: 'QA Test',
  staging: 'Staging',
  monitoring: 'Monitoring',
  wbsRoot: '📁 WBS: New Product Development',
  wbsPhase1: 'Phase 1: Planning & Requirements',
  wbsTask1: 'Market Research & User Interviews',
  wbsTask2: 'Requirements Specification',
  wbsMilestone1: 'Requirements Sign-off (Milestone)',
  wbsPhase2: 'Phase 2: UI/UX Design & Prototype',
  wbsTask3: 'Wireframing & Screen Design',
  wbsTask4: 'Prototype Usability Testing',
  wbsMilestone2: 'Go-Live Approval (Milestone)',
  milestoneTemplate: 'Milestone',
  singleTask1: 'Cloud Infrastructure Setup',
  singleTask2: 'Security Vulnerability Assessment',
  singleTask3: 'Operations Manual Documentation',
  constraintSnetRow: '🔒 SNET Constraint (Start No Earlier Than)',
  constraintFnltRow: '🔒 FNLT Constraint (Finish No Later Than)',
  constraintChainRow: '🔒 Constraint Chain (SNET ➔ FNLT)',
  constraintSnetTask: 'Wait for API Spec [SNET]',
  constraintFnltTask: 'Compliance Release [FNLT]',
  constraintChainPred: 'Requirements',
  constraintChainSnet: 'Implement [SNET]',
  constraintChainFnlt: 'Acceptance [FNLT]',
  edit: 'Edit',
  duplicate: 'Duplicate',
  delete_: 'Delete',
  editDetail: (name, id) => `Edit: ${name} (ID: ${id})`,
  editAction: (name) => `Edit: ${name}`,
  duplicateAction: (name) => `Duplicate: ${name}`,
  moveTo: (name) => `Move to: ${name}`,
}

/**
 * URLクエリパラメータまたは指定のサーチ文字列から初期言語を判定
 */
export const getInitialLang = (search?: string): 'ja' | 'en' => {
  const query = search !== undefined ? search : (typeof window !== 'undefined' ? window.location.search : '')
  const params = new URLSearchParams(query)
  const langParam = params.get('lang')
  if (langParam === 'en' || langParam === 'ja') {
    return langParam
  }
  return 'ja'
}
