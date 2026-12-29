# moguchart-core API Reference

[English](./API.md)

moguchart-core は、Lit で構築されたガントチャート Web Component です。

## コンポーネント

```html
<gantt-chart></gantt-chart>
```

## プロパティ (Properties)

コンポーネントに渡すことができるプロパティです。

| プロパティ名           | 型                                                        | 説明                                                                                                                                                                 |
| :--------------------- | :-------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rows`                 | `GanttRow[]`                                              | ガントチャートに表示する行データの配列。各行にはタスクが含まれます。                                                                                                 |
| `option`               | `GanttChartOption`                                        | チャートの表示や動作を設定するオプションオブジェクト。                                                                                                               |
| `theme`                | `'light' \| 'dark'`                                       | (属性) テーマを指定します。CSS変数によるスタイリングのベースとなります。`option.theme` が指定されている場合はそちらが優先されます。                                  |
| `selectedRowIds`       | `string[]`                                                | 選択状態にする行IDの配列。                                                                                                                                           |
| `selectedTaskIds`      | `string[]`                                                | 選択状態にするタスクIDの配列。                                                                                                                                       |
| `selectedDependency`   | `{ sourceTaskId: string; targetTaskId: string } \| null`  | 選択状態にする依存関係線の情報。選択解除時は `null`。                                                                                                                |
| `externalDraggingTask` | `GanttTask \| null`                                       | コンポーネントの外部からタスクをドラッグしている場合に、そのタスク情報を渡します。これにより、チャート上にドラッグ中のタスクのプレビュー（ゴースト）を表示できます。 |
| `canUndo`              | `boolean`                                                 | (読み取り専用) 直前の操作を取り消し (Undo) 可能かどうかを返します。                                                                                                   |
| `canRedo`              | `boolean`                                                 | (読み取り専用) 直前に取り消した操作をやり直し (Redo) 可能かどうかを返します。                                                                                       |
| `historyManager`       | `IHistoryManager \| undefined`                            | (読み取り専用) 内部の履歴マネージャーインスタンスへのアクセスを提供します。                                                                                          |
| `activeSemanticScale`  | `GanttSemanticZoomScale \| undefined`                     | (読み取り専用) セマンティック・ズーム有効時の現在の表示スケール（`'month' \| 'week' \| 'day' \| 'hour'`）を返します。                                                |
| `effectiveSnapDuration`| `number`                                                  | (読み取り専用) 現在の表示スケールやセマンティック・ズーム設定を考慮した実効スナップ間隔（分）を返します。                                                           |

## オプション設定 (GanttChartOption)

`option` プロパティに渡すオブジェクトの構造です。

```typescript
interface GanttChartOption {
  /** バー（タスク）のスタイル設定 */
  bar?: {
    height?: number // バーの高さ (px)
    margin?: number // バーの上下マージン (px)
    cornerRadius?: number // バーの角丸 (px)
    labelPosition?: GanttBarLabelPosition // タスク名ラベルの表示位置 ('inside' | 'right' | 'left' | 'auto'、デフォルト: 'inside')
    milestoneColor?: string // マイルストーンタスク (type === 'milestone') の既定色 (CSSカラー文字列、デフォルト: '#8b5cf6')
  }
  /** 行ヘッダーの設定 */
  rowHeader?: {
    width?: number // 行ヘッダーの幅 (px)
    backgroundColor?: string // 行ヘッダーの背景色
    resizable?: boolean // 幅のリサイズを有効にするか (デフォルト: true)
    minWidth?: number // リサイズ可能な最小幅 (デフォルト: 50)
    maxWidth?: number // リサイズ可能な最大幅 (デフォルト: 無制限)
  }
  /** カレンダー（タイムライン）の設定 */
  calendar: {
    start: Date // 表示開始日
    end: Date // 表示終了日
    pxPerDay: number // 1日あたりの幅 (px)
    pxPerMonth?: number // 1ヶ月あたりの幅 (px)。指定した場合、月単位の等幅表示になる
    monthFormat?: string // 月の表示フォーマット (例: 'YYYY年M月')
    showRowBackground?: boolean // 行の背景を表示するかどうか
    isHoliday?: GanttHolidayChecker // 祝日・休日判定ロジック (true または { name, color } を返すと休日として扱われる)
    showTime?: boolean // 時間単位のグリッドを表示するかどうか
    showMonths?: boolean // 年月を表示するかどうか
    showDays?: boolean // 日付を表示するかどうか
    showCurrentTime?: boolean // 現在時刻を示すラインを表示するか (デフォルト: false)
    showCurrentTimeBadge?: boolean // 現在時刻バッジを表示するかどうか
    currentTimeUpdateInterval?: number // 現在時刻ラインの更新間隔 (ミリ秒、デフォルト: 0 = 更新しない)
    showWeeks?: boolean // 週番号ヘッダーを表示するかどうか
    weekStartDay?: 0 | 1 | 2 | 3 | 4 | 5 | 6 // 週の始まりの曜日 (0=日曜〜6=土曜、デフォルト: 1=月曜)
    weekFormat?: (weekNumber: number, startDate: Date) => string // 週番号の表示フォーマット関数
    weekTextAlign?: 'left' | 'center' | 'right' // 週番号セルのテキスト配置 (デフォルト: 'center')
    showQuarters?: boolean // 四半期 (Q1〜Q4) ヘッダーを表示するかどうか (デフォルト: false)
    quarterStartMonth?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 // 会計年度の開始月 (1=1月始まり〜12=12月始まり、4=4月始まり会計年度。デフォルト: 1)
    quarterFormat?: (quarter: 1 | 2 | 3 | 4, fiscalYear: number, startDate: Date) => string // 四半期ラベルの表示フォーマット関数
    quarterTextAlign?: 'left' | 'center' | 'right' // 四半期セルのテキスト配置 (デフォルト: 'center')
    showMonthsRow?: boolean // 月単位表示（上段=年、下段=月）を有効にするかどうか
    monthTextAlign?: 'left' | 'center' | 'right' // 月セルのテキスト配置 (デフォルト: 'center')
    milestones?: GanttChartMilestone[] // マイルストーンの配列
    showCursorLine?: boolean // マウスカーソル位置に追従する縦罫線を表示するか (デフォルト: false)
    cursorLineColor?: string // カーソル縦罫線の色 (CSS color string。省略時は currentTimeLine と同色)
    calendarMode?: AutoScheduleCalendarMode // チャート全体の稼働日（休日除外）計算モード ('calendar' | 'weekends' | 'weekends-holidays'、デフォルト: 'calendar')
    nonWorkingDays?: number[] // 非営業日とする曜日配列 (0=日曜, 1=月曜, ..., 6=土曜。デフォルト: [0, 6])
    preserveWorkingDaysOnDrag?: boolean // タスクバーのドラッグ移動時に元の実稼働日数を維持して終了日を伸縮させるか (デフォルト: false)
    virtualScrollX?: boolean // カレンダーヘッダー・背景グリッドの横方向（X軸）仮想スクロールを有効にするか (デフォルト: true)
    autoScrollOnDrag?: boolean // タスクバーまたは依存関係コネクタのドラッグ中にビューポート端へ近づいた際、自動的にスクロールするか (デフォルト: true)
    autoExtend?: boolean | GanttCalendarAutoExtendOption // ドラッグ中にカレンダー表示期間（start / end）の端へ到達した際、カレンダー期間を自動拡張するか (デフォルト: false)
  }
  /** 読み取り専用モードかどうか */
  readOnly?: boolean
  /** ツールチップを表示するかどうか */
  showTooltip?: boolean // (デフォルト: true)
  /** ツールチップが表示されるまでの遅延時間 (ms) */
  tooltipDelay?: number // (デフォルト: 500)
  /** ドラッグ中に情報オーバーレイを表示するかどうか */
  showDragInfoOverlay?: boolean // (デフォルト: true)
  /** テーマ設定 ('light', 'dark', 'system') */
  theme?: 'light' | 'dark' | 'system'
  /** カスタムテーマカラー（特定の色を上書きする場合に使用） */
  customTheme?: Partial<ThemeColorPalette>
  /** 行のドラッグ＆ドロップによる並び替えを有効にするか */
  enableRowReordering?: boolean // (デフォルト: false)
  /** タスクの行間移動を有効にするかどうか (デフォルト: true) */
  enableCrossRowMove?: boolean // (デフォルト: true)
  /** タスクドラッグ時のスナップ間隔（分単位）。例えば60を指定すると1時間単位でスナップします。 */
  snapDuration?: number // (デフォルト: 1440 = 1日)
  /** 非表示に設定された行（visible: false）を表示するかどうか */
  showHiddenRows?: boolean // (デフォルト: false)
  /** チャート全体のフォントサイズ倍率 */
  fontScale?: number // (デフォルト: 1)
  /** ロケール設定 (デフォルト: 日本語) */
  locale?: MoguchartLocale
  customRendering?: {
    /** バーのコンテンツをレンダリングする関数。文字列または Lit の TemplateResult を返すことができます。 */
    barContent?: (task: GanttTask) => string | unknown
    /** 行ヘッダーのコンテンツをレンダリングする関数。文字列または Lit の TemplateResult を返すことができます。 */
    rowHeaderContent?: (row: GanttRow) => string | unknown
    /** ツールチップのコンテンツをレンダリングする関数。文字列または Lit の TemplateResult を返すことができます。 */
    tooltip?: (task: GanttTask) => string | unknown
    /** ドラッグ中の情報オーバーレイのコンテンツをレンダリングする関数。文字列または Lit の TemplateResult を返すことができます。 */
    dragInfo?: (task: GanttTask, newStart: Date, newEnd: Date, targetRow?: GanttRow) => string | unknown
    /** 行ヘッダーの左上コーナーセルのコンテンツをレンダリングする関数。文字列または Lit の TemplateResult を返すことができます（`option.grid` 有効時は上段に cornerContent、下段にグリッドカラムヘッダーの2段構成で表示されます）。 */
    cornerContent?: () => string | unknown
    /** カレンダーの四半期セルをレンダリングする関数。HTMLElement または HTML文字列を返します。 */
    calendarQuarterContent?: (context: CalendarQuarterCellContext) => string | unknown
    /** カレンダーの月セルをレンダリングする関数。HTMLElement または HTML文字列を返します。 */
    calendarMonthContent?: (context: CalendarMonthCellContext) => string | unknown
    /** カレンダーの日セルをレンダリングする関数。HTMLElement または HTML文字列を返します。 */
    calendarDayContent?: (context: CalendarDayCellContext) => string | unknown
    /** カレンダーの週セルをレンダリングする関数。HTMLElement または HTML文字列を返します。 */
    calendarWeekContent?: (context: CalendarWeekCellContext) => string | unknown
    /** カレンダーの時間セルをレンダリングする関数。HTMLElement または HTML文字列を返します。 */
    calendarHourContent?: (context: CalendarHourCellContext) => string | unknown
    /** ガントチャート部の背景セルをレンダリングする関数。各日のセルごとに呼ばれ、HTML文字列またはTemplateResultを返します。 */
    chartBackground?: (context: ChartBackgroundCellContext) => string | unknown
    /** 行ヘッダーのツールチップコンテンツをレンダリングする関数。マウスホバー時に呼ばれ、文字列・HTMLElement・TemplateResult を返すことができます。 */
    rowHeaderTooltip?: (row: GanttRow) => string | HTMLElement | unknown
  }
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
  /** タスク選択・矩形範囲選択に関する設定 */
  selection?: GanttChartOptionSelection
  /** WBS・階層ツリーに関する設定 */
  tree?: GanttChartOptionTree
  /** 操作履歴・Undo/Redoの設定 */
  history?: GanttChartOptionHistory
  /** 予実管理（ベースライン）の設定 */
  baseline?: GanttChartOptionBaseline
  /** デッドライン（期限マーカー）の設定 */
  deadline?: GanttChartOptionDeadline
  /** スケジュール制約（SNET / FNLT）のドラッグガイド・境界制御の設定 */
  constraint?: GanttChartOptionConstraint
  /** マルチカラムデータグリッドに関する設定 */
  grid?: GanttChartOptionGrid
  /** WBS階層維持フィルタリング・検索に関する設定 */
  filter?: GanttFilterConfig | null
  /** タッチデバイス（タブレット・スマートフォン）操作の最適化設定 */
  touch?: GanttChartOptionTouch
  /** タイムライン上での新規タスク作成に関する設定 */
  taskCreation?: boolean | GanttChartOptionTaskCreation
  /** イナズマ線（進捗線 / Progress Line）に関する設定 */
  progressLine?: GanttChartOptionProgressLine
  /** フロート／スラック（Total Float / Free Float）の計算・可視化に関する設定 */
  float?: GanttChartOptionFloat
  /** 拡張プラグインの配列 */
  plugins?: GanttPlugin[]
}
```

## イベント (Events)

コンポーネントから発火されるカスタムイベントです。

| イベント名               | 詳細 (e.detail)                   | 説明                                                                                         |
| :----------------------- | :-------------------------------- | :------------------------------------------------------------------------------------------- |
| `rows-change`            | `GanttRow[]`                      | 行の並び替えやタスクの移動などにより、行データが変更されたときに発火します。                 |
| `row-toggle-collapse`    | `RowToggleCollapseEventDetail`    | 行の折りたたみ/展開が切り替えられたときに発火します。                                         |
| `row-reordered`          | `RowReorderEventDetail`           | 行がドラッグ＆ドロップによって並び替えられたときに発火します。                               |
| `row-selection-change`   | `RowSelectionChangeEventDetail`   | 行のチェックボックス（またはヘッダークリック）で行選択が変更されたときに発火します。         |
| `bar-selection-change`   | `BarSelectionChangeEventDetail`   | タスクバーの選択が変更されたときに発火します。                                               |
| `bar-hover`              | `BarHoverEventDetail`             | タスクバーにマウスがホバーしたときに発火します。                                             |
| `row-clicked`            | `RowClickedEventDetail`           | 行ヘッダーがクリックされたときに発火します。                                                 |
| `task-create`            | `TaskCreateEventDetail`           | `option.taskCreation` 有効時にタイムライン上で新規タスクが作成されたときに発火します。       |
| `task-update`            | `TaskUpdateEventDetail`           | タスクがドラッグ＆ドロップやリサイズで更新されたときに発火します。                           |
| `task-progress-change`   | `TaskProgressChangeEventDetail`   | 進捗バーのドラッグ編集が完了した時（またはEscキーでキャンセルされた時）に発火します。       |
| `task-deadline-change`   | `TaskDeadlineChangeEventDetail`   | デッドラインマーカーのドラッグ編集が完了した時（またはEscキーでキャンセルされた時）に発火します。 |
| `minimap-resize`         | `MinimapResizeEventDetail`        | ミニマップがユーザーによってドラッグリサイズされたときに発火します。                         |
| `minimap-move`           | `MinimapMoveEventDetail`          | ミニマップがユーザーによってドラッグ移動されたときに発火します。                             |
| `minimap-collapse`       | `MinimapCollapseEventDetail`      | ミニマップが最小化（折りたたみ）または展開されたときに発火します。                           |
| `task-drop`              | `TaskDropEventDetail`             | 外部から要素がドロップされたときに発火します。新しいタスクの作成などに使用できます。         |
| `row-header-resize`      | `RowHeaderResizeEventDetail`      | 行ヘッダー（またはグリッド領域）の幅がリサイズされたときに発火します。                       |
| `column-resize`          | `ColumnResizeEventDetail`         | マルチカラムグリッドのカラム幅がドラッグリサイズされたときに発火します。                     |
| `column-reorder`         | `ColumnReorderEventDetail`        | マルチカラムグリッドのカラムがドラッグ＆ドロップで並び替えられたときに発火します。           |
| `column-sort`            | `ColumnSortEventDetail`           | マルチカラムグリッドのカラムソート状態が変更または解除されたときに発火します。               |
| `cell-selection-change`  | `CellSelectionChangeEventDetail`  | マルチカラムグリッドのセル選択範囲が変更または解除されたときに発火します。                   |
| `cell-copy`              | `CellCopyEventDetail`             | マルチカラムグリッドの選択セル範囲が TSV コピーされたときに発火します。                      |
| `cell-paste`             | `CellPasteEventDetail`            | マルチカラムグリッドのセルへ TSV データが一括貼り付けされたときに発火します。                |
| `cell-edit`              | `CellEditEventDetail`             | マルチカラムグリッドのインラインセル編集が確定されたときに発火します。                       |
| `calendar-range-change`  | `CalendarRangeChangeEventDetail`  | `calendar.autoExtend` 有効時にドラッグ操作でカレンダー表示期間が自動拡張されたときに発火します。 |
| `filter-change`          | `FilterChangeEventDetail`         | フィルタリング設定の適用・変更・解除によって表示状態が更新されたときに発火します。           |
| `row-header-click`       | `RowHeaderClickEventDetail`       | 行ヘッダーをクリックしたときに発火します。                                                   |
| `row-header-dblclick`    | `RowHeaderDblClickEventDetail`    | 行ヘッダーをダブルクリックしたときに発火します。                                             |
| `row-header-contextmenu` | `RowHeaderContextMenuEventDetail` | 行ヘッダーを右クリックしたときに発火します。カスタムコンテキストメニューの実装に使用します。 |
| `task-dblclick`          | `TaskClickEventDetail`            | タスクバーをダブルクリックしたときに発火します。                                             |
| `task-contextmenu`       | `TaskContextMenuEventDetail`      | タスクバーを右クリックしたときに発火します。カスタムコンテキストメニューの実装に使用します。 |
| `chart-contextmenu`      | `ChartContextMenuEventDetail`     | ガントチャートの背景（タスクが無い部分）を右クリックしたときに発火します。                   |
| `dependency-create`      | `DependencyCreateEventDetail`     | タスクバーのコネクターからドラッグ＆ドロップで依存関係が作成されたときに発火します。         |
| `dependency-click`       | `DependencyClickEventDetail`      | 依存関係線をクリック、ダブルクリック、または右クリックしたときに発火します。                 |
| `dependency-edit`        | `DependencyEditEventDetail`       | 依存関係線の編集アクション（線上の鉛筆ボタンクリックやダブルクリック等）が行われたときに発火します（`preventDefault()` で組み込みポップオーバーを抑止可能）。 |
| `dependency-update`      | `DependencyUpdateEventDetail`     | 組み込みポップオーバーまたは `updateDependency()` により依存関係の種別・ラグが更新されたときに発火します。 |
| `dependency-select`      | `DependencySelectEventDetail`     | 依存関係線が選択または選択解除されたときに発火します。                                       |
| `dependency-delete`      | `DependencyDeleteEventDetail`     | 依存関係線が削除されたときに発火します（Deleteキー、×ボタン、メソッド等）。                  |
| `task-delete`            | `TaskDeleteEventDetail`           | 選択中のタスクに対して Delete / Backspace キーが押されたときに発火します。                   |
| `zoom-change`            | `ZoomChangeEventDetail`           | ズーム倍率が変更されたときに発火します（ショートカット、ホイール、メソッド呼び出し時）。     |
| `command`                | `CommandEventDetail`              | 編集操作（コマンド）が実行され、履歴スタックに記録されたときに発火します。                   |
| `history-change`         | `HistoryChangeEventDetail`        | Undo / Redo の可否や履歴スタックの状態が変化したときに発火します。                           |
| `marker-dblclick`        | `MarkerDblClickEventDetail`       | マーカーをダブルクリックしたときに発火します。                                               |
| `marker-contextmenu`     | `MarkerContextMenuEventDetail`    | マーカーを右クリックしたときに発火します。カスタムコンテキストメニューの実装に使用します。   |
| `time-range-click`       | `TimeRangeClickEventDetail`       | `interactive: true` のタイムライン期間ハイライト（Time Range）ラベルをクリックしたときに発火します。 |
| `time-range-contextmenu` | `TimeRangeClickEventDetail`       | `interactive: true` のタイムライン期間ハイライト（Time Range）ラベルを右クリックしたときに発火します。 |
| `progress-line-point-click` | `ProgressLinePointClickEventDetail` | イナズマ線（進捗線）の屈曲頂点マーカーをクリックしたときに発火します。                     |

## メソッド (Methods)

コンポーネントのインスタンスに対して呼び出すことができるパブリックメソッドです。

| メソッド名                 | シグネチャ                                                                                                   | 説明                                                                                                                                                                                                        |
| :------------------------- | :----------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `undo`                     | `() => Promise<boolean>`                                                                                     | 直前の操作を取り消し (Undo) ます。成功した場合は `true` を返します。                                                                                                                                        |
| `redo`                     | `() => Promise<boolean>`                                                                                     | 直前に Undo した操作をやり直し (Redo) ます。成功した場合は `true` を返します。                                                                                                                              |
| `clearHistory`             | `() => void`                                                                                                 | 操作履歴スタックをすべて消去します。                                                                                                                                                                        |
| `recordCommand`            | `(command: GanttCommand) => void`                                                                            | 外部からカスタムコマンドを履歴スタックに記録して `command` イベントを発行します。                                                                                                                           |
| `zoomToPercent`            | `(percent: number) => void`                                                                                  | 指定したパーセンテージ（例: `100` = 100%、`minPercent`〜`maxPercent`）にズーム倍率を設定します。カレンダー幅・行ヘッダー幅・バー高さ・フォントサイズが一括連動します。                                    |
| `zoomToPercentAtPoint`     | `(percent: number, clientX: number, anchorUnits?: number) => boolean`                                        | 指定したクライアントX座標（マウス位置やピンチ中心座標）を基準位置として維持したまま、指定パーセンテージへズームします。倍率が変化した場合は `true` を返します。                                              |
| `zoomToScale`              | `(scale: number) => void`                                                                                    | 指定した倍率（例: `1.0` = 100%、`0.75` = 75%）にズームを設定します。                                                                                                                                      |
| `zoomIn`                   | `(step?: number) => void`                                                                                    | ズームレベルを1段階拡大（または指定ステップ拡大）します。                                                                                                                                                   |
| `zoomOut`                  | `(step?: number) => void`                                                                                    | ズームレベルを1段階縮小（または指定ステップ縮小）します。                                                                                                                                                   |
| `getZoomPercent`           | `() => number`                                                                                               | 現在のズームパーセンテージ（50〜200など）を取得します。                                                                                                                                                     |
| `getZoomScale`             | `() => number`                                                                                               | 現在の実効ズーム倍率（`1.0` = 100%）を取得します。                                                                                                                                                          |
| `zoomTo`                   | `(value: number) => void`                                                                                    | 指定した pxPerDay（月単位モードの場合は pxPerMonth）にズームを設定します（後方互換用）。                                                                                                                    |
| `zoomToFit`                | `() => void`                                                                                                 | 全タスクが表示領域に収まるようにズームレベルを自動調整します。タスクの開始位置にスクロールします。                                                                                                        |
| `resetZoom`                | `() => void`                                                                                                 | ズームを100%（標準倍率）にリセットします。                                                                                                                                                                  |
| `triggerDependencyDelete`  | `(sourceTaskId: string, targetTaskId: string) => boolean`                                                    | 指定した接続元・接続先タスク間の依存関係線を削除し、`dependency-delete` イベントおよび履歴コマンドを記録します。                                                                                            |
| `updateDependency`         | `(sourceTaskId: string, targetTaskId: string, updates: DependencyUpdateInput) => boolean`                    | 指定した依存関係リンクの種別（`type`）やラグ期間（`lag` / `lagDays`）を更新し、`dependency-update` イベントおよび Undo / Redo 履歴コマンド（`'dependency-update'`）を記録します（`autoSchedule` 有効時は後続タスクも自動再計算）。 |
| `openDependencyEditPopover`| `(sourceTaskId: string, targetTaskId: string) => boolean`                                                    | 指定した依存関係リンクの組み込み編集ポップオーバーをプログラムから開きます。                                                                                                                                |
| `closeDependencyEditPopover`| `() => void`                                                                                                | 現在開いている組み込み依存関係編集ポップオーバーを閉じます。                                                                                                                                                |
| `clearDependencySelection` | `() => void`                                                                                                 | 依存関係線の選択状態を解除し、開いている編集ポップオーバーがあれば閉じます。                                                                                                                                |
| `autoSchedule`             | `(changedTaskIds?: string[], options?: AutoScheduleOptions) => string[]`                                     | 依存関係制約およびラグに基づいて後続タスクの日程をトポロジカルソート順で再計算・カスケード更新します。変更があった場合は Undo / Redo 履歴コマンドを記録し、更新されたタスクID配列を返します。                |
| `selectTask`               | `(taskId: string) => boolean`                                                                                | 指定したIDのタスクを選択状態にします。タスクが画面外にある場合は自動的にスクロールして表示します。タスクが見つかった場合は `true`、見つからなかった場合は `false` を返します。                              |
| `clearSelection`           | `() => void`                                                                                                 | タスクバー・行・依存関係線・グリッドセルの選択状態をすべて解除します。                                                                                                                                      |
| `use`                      | `<TConfig = any>(plugin: GanttPlugin<TConfig>, config?: TConfig) => this`                                    | ガントチャートに拡張プラグイン（エクスポートプラグインなど）を登録・初期化します。メソッドチェーンが可能です。                                                                                             |
| `hitTest`                  | `(clientX: number, clientY: number) => { rowId: string; date: Date } \| null`                                | クライアント座標（画面上のピクセル位置）から、対応するガントチャートの行IDと日付を返します。座標がチャート領域外の場合は `null` を返します。                                                                |
| `exportImage`              | `(format: 'png' \| 'pdf' = 'png', options?: ExportImageOptions) => Promise<string \| Blob>`                  | ガントチャート全体を画像データまたはPDFとしてエクスポートします（**`@mogura/moguchart-plugin-export` プラグインの登録が必要**）。戻り値はPNGの場合はデータURL(文字列)、PDFの場合はBlobです。`options.download: true` を指定すると自動的にファイルダウンロードを開始します。 |
| `exportExcel`              | `(options?: ExportExcelOptions) => Promise<void>`                                                            | ガントチャートをスタイリングされた Excel（`.xlsx`）ファイルとしてエクスポートします（**`@mogura/moguchart-plugin-excel` プラグインの登録が必要**）。多言語対応（`ja`, `en`, `zh`）やカスタムロケールに対応。デフォルトで自動ダウンロードされます。 |
| `getRowPositions`          | `() => { top: number; height: number; bottom: number }[]`                                                    | 各行のY座標レイアウト情報（カレンダーヘッダーを含まない行領域の上端からの相対位置）を取得します。エクスポート時の分割位置計算などに使用します。                                                          |
| `toggleRowCollapse`        | `(rowId: string, collapsed?: boolean) => boolean`                                                            | 指定した行の折りたたみ/展開状態を切り替えます（`collapsed` を指定した場合はその状態に設定）。状態が変更された場合は `true`、行が存在しない場合は `false` を返します。                                       |
| `collapseAll`              | `() => void`                                                                                                 | 子行を持つすべての親行を一括で折りたたみます。                                                                                                                                                             |
| `expandAll`                | `() => void`                                                                                                 | すべての行を一括で展開します。                                                                                                                                                                             |
| `setFilter`                | `(filter: GanttFilterConfig \| null) => GanttFilterResult`                                                   | WBS 階層構造を維持した行・タスクのフィルタリング設定を適用（`null` で解除）し、評価結果（`GanttFilterResult`）を返します（`filter-change` イベント発火）。                                                   |
| `clearFilter`              | `() => GanttFilterResult`                                                                                    | 現在適用されているフィルタリングを解除し、評価結果を返します。                                                                                                                                              |
| `getFilter`                | `() => GanttFilterConfig \| null`                                                                            | 現在適用されているフィルタリング設定を取得します。                                                                                                                                                          |
| `getFilterResult`          | `() => GanttFilterResult`                                                                                    | 現在のフィルタリング評価結果（一致行数・表示対象行ID集合等）を取得します。                                                                                                                                  |
| `resetScroll`              | `() => void`                                                                                                 | ガントチャートのスクロール位置を左上（0, 0）にリセットします。                                                                                                                                             |
| `scrollToPosition`         | `(options: { left?: number; top?: number; behavior?: ScrollBehavior }) => void`                             | 指定したスクロール座標（left, top）にスクロールします。                                                                                                                                                    |
| `scrollToTask`             | `(taskId: string) => void`                                                                                   | 指定したIDのタスクが表示範囲外にある場合、タスクが見える位置までスムーズにスクロールします（縦方向は画面中央付近、横方向は行ヘッダー幅とマージンを考慮してスクロール）。                                    |
| `startCellEdit`            | `(rowId: string, columnId: string) => boolean`                                                               | マルチカラムグリッドの指定セルのインライン編集をプログラムから開始します。編集可能な場合は `true` を返します。                                                                                              |
| `commitCellEdit`           | `(overrideValue?: any, navigationDirection?: GridCellNavigationDirection) => boolean`                        | 現在編集中のセルの値を確定して閉じます。`navigationDirection`（`'next' \| 'prev' \| 'down' \| 'up'`）を指定すると、確定後に隣接する編集可能セルへフォーカスを移動します。                                   |
| `cancelCellEdit`           | `() => void`                                                                                                 | 現在編集中のセルの変更を破棄して編集モードを終了します。                                                                                                                                                    |
| `navigateCellEdit`         | `(fromRowId: string, fromColumnId: string, direction: GridCellNavigationDirection) => boolean`               | 指定したセル位置から指定方向（`'next' \| 'prev' \| 'down' \| 'up'`）にある次の編集可能セルを検索し、インライン編集を開始します。移動先が見つかった場合は `true` を返します。                                |
| `sortByColumn`             | `(columnId: string \| null, direction?: GridSortDirection \| null) => void`                                  | マルチカラムグリッドを指定カラムで階層対応ソート（または `null` でソート解除）します。`direction` 省略時は昇順→降順→解除の順でトグルします。                                                               |
| `getSortState`             | `() => GridSortState \| null`                                                                                | 現在のマルチカラムグリッドのソート状態を取得します。                                                                                                                                                        |
| `selectGridCells`          | `(range: GridCellRange \| null) => void`                                                                     | マルチカラムグリッドの指定セル範囲を選択状態（`null` で選択解除）にします。                                                                                                                                 |
| `getSelectedGridCells`     | `() => GridCellRange \| null`                                                                                | 現在選択されているグリッドセル範囲を取得します。                                                                                                                                                            |
| `moveGridCellSelection`    | `(dRow: number, dCol: number, extendRange: boolean, wrapRow?: boolean) => boolean`                           | 現在のセル選択位置を行・列方向に移動（`extendRange: true` の場合は範囲拡張）します。                                                                                                                        |
| `getTaskFloats`            | `() => ScheduleFloatResult`                                                                                  | CPM 前方・後方パスに基づき、全対象タスクの Total Float / Free Float 計算結果（キャッシュ済み）を返します。                                                                                                  |
| `getTaskFloat`             | `(taskId: string) => TaskFloatInfo \| null`                                                                  | 指定タスクIDのフロート情報（`TaskFloatInfo`）を取得します。対象外または存在しない場合は `null` を返します。                                                                                                 |
| `getProgressLineReport`    | `(lineId?: string) => ProgressLineReport \| null`                                                            | 指定系列（省略時は先頭系列）のイナズマ線頂点リストおよび遅延サマリーレポートを取得します。                                                                                                                  |
| `getProgressLineReports`   | `() => ProgressLineReport[]`                                                                                 | 設定された全系列（単体または `lines` 配列）のイナズマ線レポート配列を取得します。                                                                                                                           |
| `copySelectedCellsToTsv`   | `() => string`                                                                                               | 現在選択されているグリッドセル範囲を TSV 文字列に変換して返します（`cell-copy` イベントも発火）。                                                                                                           |
| `pasteTsvToCells`          | `(tsv: string, targetRowId?: string, targetColumnId?: string) => number`                                     | 指定セル（省略時は現在の選択起点セル）を起点として TSV 文字列を一括貼り付けし、更新されたセル数を返します（Undo / Redo 対応）。                                                                             |

### 使用例

#### selectTask

```javascript
const chart = document.querySelector('gantt-chart')

// タスクを選択して表示位置までスクロール
const success = chart.selectTask('task-1')

if (!success) {
  console.warn('指定したタスクが見つかりません')
}
```

> **Note:** `selectTask` を呼び出すと、`bar-selection-change` イベントも発火されます。

#### hitTest

```javascript
const chart = document.querySelector('gantt-chart')

// マウス座標からガントチャート上の行と日付を取得
document.addEventListener('mousemove', (e) => {
  const result = chart.hitTest(e.clientX, e.clientY)
  if (result) {
    console.log(`行: ${result.rowId}, 日付: ${result.date}`)
  }
})
```

> **Note:** `hitTest` はスクロール位置やカレンダー設定を考慮して正確な日付を計算します。キーボードショートカットによるペースト操作など、マウス位置に基づく操作の実装に便利です。

#### use (プラグイン登録)

```javascript
import { ExportPlugin } from '@mogura/moguchart-plugin-export'

const chart = document.querySelector('gantt-chart')

// エクスポートプラグインを登録
chart.use(new ExportPlugin())

// メソッドチェーンも可能
chart.use(new ExportPlugin()).use(anotherPlugin)
```

> **Note:** プラグインは `option.plugins = [new ExportPlugin()]` としてオプション経由で宣言的に登録することも可能です。

#### exportImage

> **Note:** 本メソッドの利用には `@mogura/moguchart-plugin-export` の登録（`chart.use(new ExportPlugin())` または `option.plugins = [new ExportPlugin()]`）が必要です。

```javascript
import { ExportPlugin } from '@mogura/moguchart-plugin-export'

const chart = document.querySelector('gantt-chart')
chart.use(new ExportPlugin())

// PNG形式でデータURLを取得
const pngDataUrl = await chart.exportImage('png')

// PDF形式でダウンロード
await chart.exportImage('pdf', {
  filename: 'my-gantt', // 省略時: 'gantt-chart'
  download: true, // trueでファイルダウンロード開始
})

// PNGをimgタグに埋め込む
const img = document.createElement('img')
img.src = await chart.exportImage('png')
document.body.appendChild(img)
```

**ExportImageOptions**

```typescript
interface ExportImageOptions {
  /** ダウンロード時のファイル名（拡張子なし）。省略時は 'gantt-chart' */
  filename?: string
  /** trueの場合、自動的にファイルダウンロードを開始する。デフォルト: false */
  download?: boolean
  /** PNG出力時のスケール倍率（高解像度化）。デフォルト: 2 */
  scale?: number
  /** 画像を指定したピクセル数で縦に分割し、分割位置にカレンダー（ヘッダー）を挿入する。未指定時は分割しない */
  splitHeight?: number
}
```

> **Note:** `exportImage` はスクロール位置によらずチャート全体（スクロール領域すべて）をエクスポートします。Shadow DOM のスタイルも自動的に収集されます。ただし、外部フォントや画像がクロスオリジンの場合は正しく描画されないことがあります。

#### exportExcel

> **Note:** 本メソッドの利用には `@mogura/moguchart-plugin-excel` の登録（`chart.use(excelPlugin())` または `option.plugins = [excelPlugin()]`）が必要です。

```javascript
import { excelPlugin } from '@mogura/moguchart-plugin-excel'

const chart = document.querySelector('gantt-chart')
chart.use(excelPlugin({
  themeColor: '#3B82F6',
  defaultFilename: 'プロジェクト工程表.xlsx',
}))

// 標準設定（日本語）でエクスポート
await chart.exportExcel()

// 英語ロケールでファイル名を指定してエクスポート
await chart.exportExcel({
  locale: 'en',
  filename: 'project-schedule.xlsx',
})
```

または遅延読み込み（動的インポート）によるスタンドアロン実行も可能です：

```javascript
const { exportExcel } = await import('@mogura/moguchart-plugin-excel')
await exportExcel(chart, { filename: '工程表.xlsx', locale: 'ja' })
```

#### zoomTo / zoomToFit / resetZoom

```javascript
const chart = document.querySelector('gantt-chart')

// ズームを有効にする（オプション設定が必要）
chart.option = {
  ...chart.option,
  zoom: { enabled: true, min: 5, max: 200, step: 1.2 }
}

// 指定した pxPerDay にズーム
chart.zoomTo(100)

// 全タスクが画面に収まるようにズーム
chart.zoomToFit()

// 元のスケールに戻す
chart.resetZoom()

// ズーム変更イベントをリッスン
chart.addEventListener('zoom-change', (e) => {
  console.log(`pxPerDay: ${e.detail.pxPerDay}`)
  // 必要に応じて option.calendar.pxPerDay を追従更新
})
```

> **Note:** ズームは `Ctrl+マウスホイール`（Mac: `Cmd+ホイール`）でも操作できます。ズーム時はカーソル位置を基準にスクロール位置が自動補正されます。`option` を新しいオブジェクトで更新するとズームはリセットされます。

#### toggleRowCollapse / collapseAll / expandAll

```javascript
const chart = document.querySelector('gantt-chart')

// 特定の行の開閉をトグル
chart.toggleRowCollapse('row-1')

// 明示的に折りたたみ、または展開
chart.toggleRowCollapse('row-1', true) // 折りたたみ
chart.toggleRowCollapse('row-1', false) // 展開

// 一括操作
chart.collapseAll() // 子行を持つ親行をすべて折りたたみ
chart.expandAll() // すべての行を展開

// 折りたたみ切り替えイベントをリッスン
chart.addEventListener('row-toggle-collapse', (e) => {
  const { rowId, collapsed, row } = e.detail
  console.log(`行 ${row.name} (${rowId}) が ${collapsed ? '折りたたまれました' : '展開されました'}`)
})
```

#### resetScroll / scrollToPosition

```javascript
const chart = document.querySelector('gantt-chart')

// スクロール位置を左上 (0, 0) にリセット
chart.resetScroll()

// 任意の位置へスクロール
chart.scrollToPosition({ left: 300, top: 100, behavior: 'smooth' })
```

#### scrollToTask

指定したタスクが表示領域外にある場合、タスクが見える位置までスムーズに自動スクロールします。
縦方向は画面中央付近に表示されるよう調整され、横方向は行ヘッダー幅とマージン（40px）を考慮してタスクの開始位置が表示領域に収まるようにスクロールされます（すでに表示領域内にある方向はスクロールされません）。

```javascript
const chart = document.querySelector('gantt-chart')

// 指定IDのタスクの位置までスムーズにスクロール
chart.scrollToTask('task-102')
```

## 型定義 (Types)

イベント詳細などで使用される主要な型定義です。

### GanttRow

```typescript
interface GanttRow {
  id: string // 行の一意なID
  name: string // 行ヘッダーに表示するラベル
  tasks: GanttTask[] // この行に含まれるタスクの配列
  markers?: GanttMarker[] // この行に表示するマーカーの配列
  selectedMarkerId?: string // 現在選択中（編集中）のマーカーID
  visible?: boolean // 行を表示するかどうか (デフォルト: true)
  parentId?: string | null // 親行のID (ルート階層の場合は null または undefined)
  collapsed?: boolean // 折りたたみ状態 (trueの場合、配下の子孫行を非表示にする)
  isSummary?: boolean // サマリー行（グループ行）かどうか
  summaryColor?: string // サマリータスクバーのカスタム色 (CSSカラー文字列)。指定がない場合はoption.tree.summaryColorまたは既定色
  wbsCode?: string // WBSコード (例: "1.2.1")
}
```

### GanttTask / GanttDependencyLink

```typescript
type DependencyType = 'FS' | 'SS' | 'FF' | 'SF'

interface GanttDependencyLink {
  taskId: string // 先行タスク（依存元）のID
  type?: DependencyType // 依存関係の種別 ('FS' | 'SS' | 'FF' | 'SF'、デフォルト: 'FS')
  lag?: number // ラグ（遅延）またはリード（前倒し）期間（分単位、デフォルト: 0）
}

type GanttDependency = string | GanttDependencyLink

type AutoScheduleMode = 'push-only' | 'strict'

/**
 * 稼働日（休日除外）計算モード
 * - 'calendar': カレンダー通り（土日・祝日も稼働日として計算、デフォルト）
 * - 'weekends': 非営業曜日（nonWorkingDays、デフォルト: 土日 [0, 6]）を非稼働日として除外
 * - 'weekends-holidays': 非営業曜日および祝日・休日（isHoliday）を非稼働日として除外
 */
type AutoScheduleCalendarMode = 'calendar' | 'weekends' | 'weekends-holidays'

/**
 * タスクバーのラベル（タスク名）の表示位置
 * - 'inside': バー内部に表示（通常タスクのデフォルト）
 * - 'right': バーの右外側に表示（マイルストーンタスクのデフォルト）
 * - 'left': バーの左外側に表示
 * - 'auto': バー幅が狭くて文字が収まらない場合のみ右外側に自動退避
 */
type GanttBarLabelPosition = 'inside' | 'right' | 'left' | 'auto'

interface GanttHolidayMeta {
  /** 休日の名称・ラベル（任意） */
  name?: string
  /** カレンダー・行背景の個別カスタム背景色（未指定時は theme.holiday 色を使用） */
  color?: string
}

type GanttHolidayResult = boolean | GanttHolidayMeta | null | undefined

type GanttHolidayChecker = (date: Date) => GanttHolidayResult

interface AutoScheduleOptions {
  /** スケジューリング制約モード (デフォルト: 'push-only') */
  mode?: AutoScheduleMode
  /** movable === 'none' または 'y' のタスクを自動移動対象から除外するか (デフォルト: true) */
  respectMovable?: boolean
  /** 稼働日・非稼働日計算モード (デフォルト: 'calendar') */
  calendarMode?: AutoScheduleCalendarMode
  /** 祝日・休日判定関数（calendarMode === 'weekends-holidays' 時に使用） */
  isHoliday?: GanttHolidayChecker
  /** 非営業日とする曜日配列 (0=日曜, 1=月曜, ..., 6=土曜。デフォルト: [0, 6]) */
  nonWorkingDays?: number[]
}

interface AutoScheduleResult {
  /** 更新後の行データ配列（変更がない場合は元の配列と同一参照） */
  rows: GanttRow[]
  /** 自動スケジューリングによって日時が更新されたタスクIDの配列 */
  updatedTaskIds: string[]
  /** 1つ以上のタスクが更新されたかどうか */
  hasChanges: boolean
}

type TaskConstraintType = 'SNET' | 'FNLT' // 'SNET': 指定日以降に開始, 'FNLT': 指定日までに終了

interface GanttTask {
  id: string // タスクの一意なID
  name?: string // タスクの表示名
  start: Date // 開始日時
  end: Date // 終了日時
  type?: 'task' | 'summary' | 'milestone' // タスクの種別 ('task': 通常, 'summary': 親サマリー集計バー, 'milestone': ひし形マイルストーン)
  style?: string // バーのカスタムスタイル (CSS文字列)
  labelStyle?: string // バーのラベルのカスタムスタイル (CSS文字列)
  labelPosition?: GanttBarLabelPosition // バーのラベル表示位置（未指定時は option.bar.labelPosition、マイルストーン時は 'right' に準拠）
  pattern?: GanttTaskPattern // バーの塗りつぶしパターン
  dependencies?: GanttDependency[] // 依存関係にある先行タスクの配列（タスクID文字列または GanttDependencyLink）
  movable?: 'both' | 'x' | 'y' | 'none' // 移動許可設定 ('both': 縦横, 'x': 横のみ, 'y': 縦のみ, 'none': 不可)
  resizable?: boolean // リサイズ可否 (未指定時はmovable設定に準拠)
  progress?: number // 進捗率 (0〜100 の数値)
  progressColor?: string // 進捗バーのカスタム色 (CSSカラー文字列)
  progressStyle?: string // 進捗バーのカスタムスタイル (CSS文字列)
  progressResizable?: boolean // 進捗バーのドラッグ編集可否 (未指定時はoption.progress.editableに準拠)
  baseline?: GanttTaskBaseline // 当初計画（ベースライン）の日程情報
  deadline?: Date // タスクのデッドライン（期限）日時
  constraintType?: TaskConstraintType // 自動スケジューリング時のスケジュール制約種別 ('SNET' | 'FNLT')
  constraintDate?: Date // スケジュール制約の基準日時
}
```

### GanttTaskBaseline

```typescript
interface GanttTaskBaseline {
  start: Date // 計画開始日時
  end: Date // 計画終了日時
  progress?: number // 計画進捗率 (0〜100、省略可能)
  style?: string // ベースラインバーのカスタムスタイル (CSS文字列)
  color?: string // ベースラインバーのカスタム色 (CSSカラー文字列)
  name?: string // ベースライン名またはメモ
}
```

### GanttTaskPattern

```typescript
interface GanttTaskPattern {
  // パターンの種類
  // 指定可能な値: 'diagonal-stripe' | 'diagonal-stripe-thin' | 'diagonal-stripe-thick' | 'diagonal-stripe-reverse' | 'vertical-stripe' | 'horizontal-stripe' | 'checkerboard' | 'dots' | 'dots-dense' | 'triangle' | 'circle' | 'grid' | 'diagonal-grid'
  type: BarPattern
  color?: string // パターンの色
}
```

### GanttChartOptionCustomRendering

`option.customRendering` に渡すオブジェクトの型定義です。

```typescript
interface GanttChartOptionCustomRendering {
  /** バーのコンテンツをレンダリングする関数。文字列または Lit の TemplateResult を返すことができます。 */
  barContent?: (task: GanttTask) => string | unknown
  /** 行ヘッダーのコンテンツをレンダリングする関数。文字列または Lit の TemplateResult を返すことができます。 */
  rowHeaderContent?: (row: GanttRow) => string | unknown
  /** ツールチップのコンテンツをレンダリングする関数。文字列または Lit の TemplateResult を返すことができます。 */
  tooltip?: (task: GanttTask) => string | unknown
  /** ドラッグ中の情報オーバーレイのコンテンツをレンダリングする関数。文字列または Lit の TemplateResult を返すことができます。 */
  dragInfo?: (task: GanttTask, newStart: Date, newEnd: Date, targetRow?: GanttRow) => string | unknown
  /** 行ヘッダーの左上コーナーセルのコンテンツをレンダリングする関数。文字列または Lit の TemplateResult を返すことができます（`option.grid` 有効時は上段に cornerContent、下段にグリッドカラムヘッダーの2段構成で表示されます）。 */
  cornerContent?: () => string | unknown
  /** カレンダーの四半期セルをレンダリングする関数。HTMLElement または HTML文字列を返します。 */
  calendarQuarterContent?: (context: CalendarQuarterCellContext) => string | unknown
  /** カレンダーの月セルをレンダリングする関数。HTMLElement または HTML文字列を返します。 */
  calendarMonthContent?: (context: CalendarMonthCellContext) => string | unknown
  /** カレンダーの日セルをレンダリングする関数。HTMLElement または HTML文字列を返します。 */
  calendarDayContent?: (context: CalendarDayCellContext) => string | unknown
  /** カレンダーの週セルをレンダリングする関数。HTMLElement または HTML文字列を返します。 */
  calendarWeekContent?: (context: CalendarWeekCellContext) => string | unknown
  /** カレンダーの時間セルをレンダリングする関数。HTMLElement または HTML文字列を返します。 */
  calendarHourContent?: (context: CalendarHourCellContext) => string | unknown
  /** ガントチャート部の背景セルをレンダリングする関数。各日のセルごとに呼ばれ、HTML文字列またはTemplateResultを返します。 */
  chartBackground?: (context: ChartBackgroundCellContext) => string | unknown
  /** 行ヘッダーのツールチップコンテンツをレンダリングする関数。マウスホバー時に呼ばれ、文字列・HTMLElement・TemplateResult を返すことができます。 */
  rowHeaderTooltip?: (row: GanttRow) => string | HTMLElement | unknown
}
```

### CalendarQuarterCellContext

カレンダー四半期セルのカスタムレンダリング時に渡されるコンテキストです。

```typescript
interface CalendarQuarterCellContext {
  quarter: 1 | 2 | 3 | 4 // 四半期番号 (1〜4)
  fiscalYear: number // 会計年度（年）
  startDate: Date // この四半期の開始日
  width: number // セルの幅 (px)
  defaultLabel: string // デフォルトのラベルテキスト (例: "Q1" または "2026 Q1")
}
```

### CalendarMonthCellContext

カレンダー月セルのカスタムレンダリング時に渡されるコンテキストです。

```typescript
interface CalendarMonthCellContext {
  year: number // 年
  month: number // 月 (0-11)
  width: number // セルの幅 (px)
  defaultLabel: string // デフォルトのラベルテキスト
}
```

### CalendarDayCellContext

カレンダー日セルのカスタムレンダリング時に渡されるコンテキストです。

```typescript
interface CalendarDayCellContext {
  date: Date // 日付
  width: number // セルの幅 (px)
  isSaturday: boolean // 土曜日かどうか
  isSunday: boolean // 日曜日かどうか
  isHoliday: boolean // 祝日かどうか
  defaultLabel: string // デフォルトのラベルテキスト
}
```

### CalendarWeekCellContext

カレンダー週セルのカスタムレンダリング時に渡されるコンテキストです。

```typescript
interface CalendarWeekCellContext {
  weekNumber: number // 週番号
  startDate: Date // 週の開始日
  width: number // セルの幅 (px)
  defaultLabel: string // デフォルトのラベルテキスト
}
```

### CalendarHourCellContext

カレンダー時間セルのカスタムレンダリング時に渡されるコンテキストです。

```typescript
interface CalendarHourCellContext {
  hour: number // 時間 (0-23)
  width: number // セルの幅 (px)
  date: Date // 対応する日付
}
```

### GanttChartOptionZoom

```typescript
interface GanttChartOptionZoom {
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
  /** ズーム時に連動してスケーリングする要素の指定 (デフォルト: すべて true) */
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
  /** セマンティック・ズーム（連続ズームによる Month ⇄ Week ⇄ Day ⇄ Hour 自動粒度切替）設定 */
  semanticScale?: boolean | GanttSemanticZoomConfig
}

type GanttSemanticZoomScale = 'month' | 'week' | 'day' | 'hour'

interface GanttSemanticZoomConfig {
  /** セマンティック・ズームを有効にするか (デフォルト: true) */
  enabled?: boolean
  /** 遷移を許可する表示スケールの配列 (デフォルト: ['month', 'week', 'day', 'hour']) */
  scales?: GanttSemanticZoomScale[]
  /** 各スケール間の切替閾値（1日あたりの換算ピクセル幅 px/day） */
  thresholds?: {
    monthToWeekPxPerDay?: number // デフォルト: 7
    weekToDayPxPerDay?: number // デフォルト: 22
    dayToHourPxPerDay?: number // デフォルト: 180
  }
  /** ズームアウト下限の換算 px/day (デフォルト: 1.5 ≒ pxPerMonth: 45) */
  minEquivalentPxPerDay?: number
  /** ズームイン上限の換算 px/day (デフォルト: 1440 ＝ 1時間あたり60px) */
  maxEquivalentPxPerDay?: number
  /** スケール遷移に応じて snapDuration を自動調整するか (デフォルト: true — Month/Week/Day: 1440分、Hour: 60分) */
  autoSnapDuration?: boolean
}
```

### GanttChartOptionHistory

```typescript
interface GanttChartOptionHistory {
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
```

### CommandEventDetail

```typescript
interface CommandEventDetail {
  /** 実行されたコマンド */
  command: GanttCommand
}
```

### HistoryChangeEventDetail

```typescript
interface HistoryChangeEventDetail {
  canUndo: boolean // Undo可能かどうか
  canRedo: boolean // Redo可能かどうか
  historyLength: number // 現在の履歴スタック長
  currentIndex: number // 現在の履歴インデックス
}
```

### ChartBackgroundCellContext

ガントチャート部の背景セルのカスタムレンダリング時に渡されるコンテキストです。各行の各日セルごとに呼び出されます。

```typescript
interface ChartBackgroundCellContext {
  date: Date // 日付
  width: number // セルの幅 (px)
  height: number // セルの高さ (px)
  rowId: string // 行のID
  isSaturday: boolean // 土曜日かどうか
  isSunday: boolean // 日曜日かどうか
  isHoliday: boolean // 祝日かどうか
  defaultColor: string // デフォルトの背景色
  index: number // 列インデックス (0始まり)
}
```

#### cornerContent の使用例

```javascript
const option = {
  customRendering: {
    // 行ヘッダー左上のコーナーセルにカスタムボタンを配置する例
    cornerContent: () => {
      const btn = document.createElement('button')
      btn.textContent = 'フィルター'
      btn.style.cssText = 'border: none; background: transparent; cursor: pointer; padding: 4px 8px;'
      btn.addEventListener('click', () => {
        console.log('フィルターボタンがクリックされました')
      })
      return btn
    },
    // バーのカスタム表示
    barContent: (task) => {
      const div = document.createElement('div')
      div.style.padding = '2px 8px'
      div.textContent = task.name || ''
      return div
    },
  },
}
```

#### カレンダーカスタムレンダリングの使用例

```javascript
const option = {
  customRendering: {
    // 月セルにアイコンを追加
    calendarMonthContent: (ctx) => {
      const el = document.createElement('div')
      el.style.display = 'flex'
      el.style.alignItems = 'center'
      el.style.gap = '4px'
      el.innerHTML = `<span>📅</span><span>${ctx.defaultLabel}</span>`
      return el
    },

    // 日セルで祝日・日曜を赤色にする
    calendarDayContent: (ctx) => {
      const el = document.createElement('div')
      if (ctx.isSunday || ctx.isHoliday) {
        el.style.color = 'red'
        el.style.fontWeight = 'bold'
      }
      el.textContent = ctx.defaultLabel
      return el
    },

    // 週セルのフォーマット変更
    calendarWeekContent: (ctx) => {
      return `<strong>第${ctx.weekNumber}週</strong>`
    },

    // 時間セルのフォーマット変更
    calendarHourContent: (ctx) => {
      return `${String(ctx.hour).padStart(2, '0')}:00`
    },
  },
}
```

#### chartBackground（チャート背景）の使用例

```javascript
const option = {
  customRendering: {
    // 偶数日にストライプパターン、週末にアイコンを表示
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

> **Note:** `chartBackground` はデフォルトの背景色（土日・祝日の色分け）の上にオーバーレイとしてレンダリングされます。デフォルト背景色は `defaultColor` プロパティで取得できます。`rowId` を使用して行ごとに異なる背景を表示することも可能です。

> **Note:** カスタムレンダリング関数は `HTMLElement` または HTML文字列を返すことができます。HTMLElement の場合は直接DOMに追加され、文字列の場合は `innerHTML` として設定されます。カスタムレンダリングを設定した場合、デフォルトのテキストは非表示になります。

#### rowHeaderTooltip の使用例

行ヘッダーにマウスをホバーした際にツールチップを表示できます。`customRendering.rowHeaderTooltip` に関数を設定すると、遅延表示（`tooltipDelay` を共有）でツールチップが表示されます。

```javascript
const option = {
  customRendering: {
    // 文字列を返す場合
    rowHeaderTooltip: (row) => {
      return `${row.name} (タスク数: ${row.tasks.length})`
    },
  },
}
```

```javascript
const option = {
  customRendering: {
    // HTMLElement を返す場合（リッチなツールチップ）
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
      info.textContent = `タスク数: ${row.tasks.length}`
      container.appendChild(info)

      return container
    },
  },
}
```

> **Note:** `rowHeaderTooltip` が `null` または `undefined` を返した場合、ツールチップは表示されません。ツールチップの表示遅延は `option.tooltipDelay`（デフォルト: 500ms）を共有します。ツールチップは行ヘッダーの右側に表示され、画面端での自動位置補正が行われます。

### GanttChartMilestone

```typescript
interface GanttChartMilestone {
  id: string // マイルストーンの一意なID
  name: string // マイルストーンの表示名
  start: Date // マイルストーンの日時
  color: string // マイルストーンの色 (CSS color string)
  width?: number // 線の幅 (px、デフォルト: 2)
  style?: string // カスタムスタイル (CSS文字列)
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

| 値   | フォントサイズ |
| :--- | :------------- |
| `xs` | 8px (極小)     |
| `sm` | 10px (小)      |
| `md` | 12px (中)      |
| `lg` | 14px (大)      |
| `xl` | 18px (特大)    |

### AnchorType

```typescript
type AnchorType = 'start' | 'end' | 'center'
```

### GanttMarker

```typescript
interface GanttMarker {
  id: string // マーカーの一意なID
  name?: string // マーカーの表示名（アイコンの隣またはアイコン下部にテキスト表示）
  date: Date // マーカーの日時
  anchor?: AnchorType // アンカー位置 ('start': dateがマーカー左端, 'end': dateがマーカー右端, 'center': dateがマーカー中央＋ラベル下部表示, 未指定: 中央)
  type: MarkerType // マーカーの形状
  color?: string // マーカーの色 (CSS color string)
  fontSize?: MarkerFontSize // マーカーのラベルのフォントサイズ (デフォルト: 'sm' = 10px)
  style?: string // マーカーのカスタムスタイル (CSS文字列)
}
```

### RowReorderEventDetail

```typescript
interface RowReorderEventDetail {
  sourceId: string // 移動元の行ID（単一選択時）
  sourceIds?: string[] // 移動元の行ID配列（複数選択時）
  targetId: string // ドロップ先の行ID
  position?: 'top' | 'bottom' // ドロップ先に対する位置
  rows: GanttRow[] // 並び替え後の新しい行データの配列
}
```

### RowToggleCollapseEventDetail

```typescript
interface RowToggleCollapseEventDetail {
  rowId: string // 対象の行ID
  collapsed: boolean // 新しい折りたたみ状態 (true: 折りたたみ, false: 展開)
  row: GanttRow // 対象の行データ
}
```

### TaskUpdateEventDetail

```typescript
interface TaskUpdateEventDetail extends GanttTask {
  dx?: number // X方向の移動量 (px)
  dy: number // Y方向の移動量 (px)
  isDragging: boolean // ドラッグ操作中かどうか
  targetRowId?: string // 移動先の行ID（行をまたぐ移動の場合）
  x?: number // マウスのX座標（ドラッグ中のみ）
  y?: number // マウスのY座標（ドラッグ中のみ）
  barX?: number // タスクバーの中心X座標（ドラッグ中のみ）
  barTop?: number // タスクバーの上端Y座標（ドラッグ中のみ）
  barBottom?: number // タスクバーの下端Y座標（ドラッグ中のみ）
  mode: GanttTaskMoveMode // 移動モード ('move' | 'copy')
  selectedTaskIds?: string[] // 複数選択移動時の対象タスクID配列
  isOutside?: boolean // ガントチャート外にカーソルがあるかどうか
  isCancel?: boolean // ドラッグがキャンセルされたかどうか
}
```

### TaskProgressChangeEventDetail

進捗バーのドラッグ編集が完了した時（またはEscでキャンセルされた時）に `task-progress-change` イベントとして発火されます。

```typescript
interface TaskProgressChangeEventDetail {
  task: GanttTask // 対象のタスクデータ
  progress: number // 新しい進捗率 (0〜100)
  originalProgress?: number // 変更前の進捗率
  cancelled?: boolean // Escキー等でキャンセルされたかどうか
}
```

### TaskDropEventDetail

```typescript
interface TaskDropEventDetail {
  task: GanttTask // ドロップされたタスクの元データ
  dropDate: Date // ドロップされた位置に対応する日時
  targetRowId: string // ドロップ先の行ID
}
```

### RowHeaderResizeEventDetail

```typescript
interface RowHeaderResizeEventDetail {
  width: number // リサイズ後の新しい幅
}
```

### TaskClickEventDetail

```typescript
interface TaskClickEventDetail {
  task: GanttTask // クリックされたタスクデータ
  event: MouseEvent // 元のクリックイベント
}
```

### TaskContextMenuEventDetail

```typescript
interface TaskContextMenuEventDetail {
  task: GanttTask // 対象のタスクデータ
  event: MouseEvent // 元のコンテキストメニューイベント（座標取得などに使用）
}
```

### RowSelectionChangeEventDetail

```typescript
interface RowSelectionChangeEventDetail {
  selectedIds: string[] // 現在選択されている全ての行IDの配列
}
```

### BarSelectionChangeEventDetail

```typescript
interface BarSelectionChangeEventDetail {
  selectedIds: string[] // 現在選択されている全てのタスクIDの配列
}
```

### BarHoverEventDetail

```typescript
interface BarHoverEventDetail {
  task: GanttTask // 対象のタスクデータ
  x: number // マウスのX座標
  y: number // マウスのY座標（バー上辺）
  barBottom: number // バー下辺のY座標
}
```

### RowClickedEventDetail

```typescript
// row-clicked イベントの詳細（gantt-row から発火）
interface RowClickedEventDetail {
  rowId: string // クリックされた行ID
  event: MouseEvent // 元のクリックイベント
}
```

### RowHeaderClickEventDetail

```typescript
interface RowHeaderClickEventDetail {
  rowId: string // クリックされた行ID
  row: GanttRow // クリックされた行データ
  event: MouseEvent // 元のクリックイベント
  target: HTMLElement // クリックされたヘッダー要素
}
```

### RowHeaderDblClickEventDetail

```typescript
interface RowHeaderDblClickEventDetail {
  rowId: string // ダブルクリックされた行ID
  row: GanttRow // ダブルクリックされた行データ
  event: MouseEvent // 元のダブルクリックイベント
  target: HTMLElement // ダブルクリックされたヘッダー行要素 (.row-header)
  contentTarget?: HTMLElement // 行名コンテンツ要素（インデントスペーサーや展開トグルボタンを除いた行名表示領域 .row-header-content）
}
```

> **Tip:** 行名をインライン編集する入力欄（`<input>`）を配置したり、行名に合わせたポップオーバーを表示したい場合、`detail.contentTarget` の位置・寸法（`getBoundingClientRect()`）を参照することで、ツリーのインデント幅やトグルアイコンを考慮した正確な位置合わせが容易に行えます。


### RowHeaderContextMenuEventDetail

```typescript
interface RowHeaderContextMenuEventDetail {
  rowId: string // 右クリックされた行ID
  row: GanttRow // 右クリックされた行データ
  event: MouseEvent // 元のコンテキストメニューイベント
  target: HTMLElement // 右クリックされたヘッダー要素
}
```

### ChartContextMenuEventDetail

```typescript
interface ChartContextMenuEventDetail {
  event: MouseEvent // 元のコンテキストメニューイベント
  date: Date // クリックされた位置に対応する日時
  rowId: string // クリックされた行ID
}
```

### ThemeColorPalette

テーマカラーをカスタマイズする際に使用するキー定義です。

```typescript
interface ThemeColorPalette {
  bg: string // 背景色
  text: string // テキスト色
  border: string // ボーダー色
  gridLine: string // グリッド線色
  subGridLine: string // サブグリッド線色（スナップ単位など）
  monthGridLine?: string // 月の区切りの縦罫線色 (オプション)
  yearGridLine?: string // 年の区切りの縦罫線色 (オプション)
  showTimeDateLine?: string // 時間単位モードの日付区切り縦罫線色 (オプション)。未指定時は monthGridLine → border にフォールバック
  dragTarget: string // ドラッグ対象の背景色
  tooltipBg: string // ツールチップの背景色
  tooltipText: string // ツールチップのテキスト色
  dragOverlayBg: string // ドラッグオーバーレイの背景色
  dragOverlayText: string // ドラッグオーバーレイのテキスト色
  dragOverlaySubText: string // ドラッグオーバーレイのサブテキスト色
  dragOverlayDivider: string // ドラッグオーバーレイの区切り線色
  dependencyLine: string // 依存関係線の色
  calendarBg: string // カレンダー領域の背景色
  saturday: string // 土曜日の背景色
  sunday: string // 日曜日の背景色
  holiday: string // 祝日の背景色
  rowHeaderBg: string // 行ヘッダーの背景色
  rowSelected: string // 選択された行の背景色
  rowSelectedHeader: string // 選択された行のヘッダーの背景色
  rowHiddenBg: string // 非表示設定されている行の背景色
  currentTimeLine: string // 現在時刻線の色
  currentTimeLineText: string // 現在時刻線のバッジテキスト色
  monday?: string // 月曜日の背景色 (オプション)
  tuesday?: string // 火曜日の背景色 (オプション)
  wednesday?: string // 水曜日の背景色 (オプション)
  thursday?: string // 木曜日の背景色 (オプション)
  friday?: string // 金曜日の背景色 (オプション)
  criticalPath?: string // クリティカルパスのハイライト色 (オプション)
  minimapBg?: string // ミニマップの背景色 (オプション)
  minimapBorder?: string // ミニマップの枠線色 (オプション)
  minimapViewport?: string // ミニマップのビューポート枠背景色 (オプション)
  minimapViewportBorder?: string // ミニマップのビューポート枠ボーダー色 (オプション)
  minimapTask?: string // ミニマップのタスク描画色 (オプション)
  taskProgress?: string // タスク進捗バーの描画色 (オプション)
  taskProgressHandle?: string // タスク進捗変更ハンドルの描画色 (オプション)
  selectionMarqueeBorder?: string // 矩形範囲選択枠の色 (オプション)
  selectionMarqueeBg?: string // 矩形範囲選択背景の色 (オプション)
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
  /** クリティカルパスを表示するかどうか (デフォルト: false)。依存関係グラフの最長チェーンを自動計算し、該当するタスクバーと接続線をハイライト表示する */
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
  /** 自動スケジューリング時にタスクの movable 設定 ('none' | 'y') を尊重して移動対象から除外するか (デフォルト: true) */
  respectMovable?: boolean
  /** 組み込みの依存関係編集ポップオーバーを有効にするか (デフォルト: true、readOnly 時は無効) */
  enableEditPopover?: boolean
  /**
   * 選択中の線上に編集用（鉛筆アイコン）ボタンを表示するか (デフォルト: enableEditPopover !== false、readOnly 時は無効)
   * enableEditPopover: false と showEditButton: true を組み合わせることで、
   * 組み込みポップオーバーを出さずに dependency-edit イベントで独自ダイアログを開ける
   */
  showEditButton?: boolean
  /** 接続線操作から編集ポップオーバー（および dependency-edit イベント）を発火するトリガー (デフォルト: 'dblclick') */
  editPopoverTrigger?: 'dblclick' | 'click'
}
```

> **Note:** `lineStyle` のデフォルトは `'orthogonal'`（直角折れ線）です。右→左方向の依存関係の場合、自動的にコの字型の迂回ルートが計算されます。`'curve'` を指定した場合は従来通りベジェ曲線で描画されます。また、自動スケジューリング時の稼働日・非営業曜日・祝日除外設定は `option.calendar`（`calendarMode`, `nonWorkingDays`, `isHoliday`）を参照します。

### DependencyCreateEventDetail

```typescript
interface DependencyCreateEventDetail {
  sourceTaskId: string // 接続元のタスクID
  sourceEndpoint: DependencyEndpoint // 接続元のエンドポイント（start=左端, end=右端）
  targetTaskId: string // 接続先のタスクID
  targetEndpoint: DependencyEndpoint // 接続先のエンドポイント（start=左端, end=右端）
  type?: DependencyType // 作成された依存関係の種別 ('FS' | 'SS' | 'FF' | 'SF')
}
```

### DependencyClickEventDetail

```typescript
interface DependencyClickEventDetail {
  sourceTaskId: string // 接続元（依存元）のタスクID
  targetTaskId: string // 接続先（依存を持つ側）のタスクID
  event: MouseEvent // 元のマウスイベント ('click' | 'dblclick' | 'contextmenu')
}
```

### DependencySelectEventDetail

```typescript
interface DependencySelectEventDetail {
  /** 選択された依存関係。選択解除時は null */
  selected: {
    sourceTaskId: string
    targetTaskId: string
  } | null
}
```

### DependencyDeleteEventDetail

```typescript
interface DependencyDeleteEventDetail {
  sourceTaskId: string // 接続元（依存元）のタスクID
  targetTaskId: string // 接続先（依存を持つ側）のタスクID
  originalEvent?: Event // 元のイベント（Deleteキー時は KeyboardEvent、×ボタンクリック時は MouseEvent など）
}
```

### DependencyEditEventDetail / DependencyUpdateInput / DependencyUpdateEventDetail

```typescript
interface DependencyEditEventDetail {
  sourceTaskId: string // 接続元のタスクID
  targetTaskId: string // 接続先のタスクID
  event?: MouseEvent // 元のマウスイベント
}

interface DependencyUpdateInput {
  type?: DependencyType // 新しい依存関係の種別 ('FS' | 'SS' | 'FF' | 'SF')
  lag?: number // 新しいラグ期間（分単位。1日 = 1440）
  lagDays?: number // 新しいラグ日数（lag 未指定時に日数×1440分へ自動変換）
}

interface DependencyUpdateEventDetail {
  sourceTaskId: string // 先行タスク（接続元）のID
  targetTaskId: string // 後続タスク（接続先）のID
  dependency: Required<GanttDependencyLink> // 更新後の正規化済み依存関係リンク
  previousDependency: Required<GanttDependencyLink> // 更新前の正規化済み依存関係リンク
  affectedTasks?: Array<{
    task: GanttTask
    rowId: string
    oldStart: Date
    oldEnd: Date
  }>
}
```

### GanttChartOptionTaskCreation / TaskCreateEventDetail

タイムライン空白領域での新規タスク直接作成に関する設定およびイベント詳細です。

```typescript
type GanttTaskCreationTrigger = 'alt-drag-or-dblclick' | 'alt-drag' | 'dblclick' | 'drag'

interface GanttChartOptionTaskCreation {
  /** 新規タスク作成機能を有効にするか (デフォルト: false、taskCreation: true 指定時は true) */
  enabled?: boolean
  /** 作成操作のトリガー (デフォルト: 'alt-drag-or-dblclick') */
  trigger?: GanttTaskCreationTrigger
  /** ダブルクリック作成時または最小ドラッグ幅フォールバック時の期間（分）。未指定時は粒度に応じて自動決定（日以上: 1440分、時間粒度: 60分） */
  defaultDurationMinutes?: number
  /** 新規タスクの初期名称 (未指定時はロケールの taskCreation.defaultName) */
  defaultTaskName?: string
  /** 新規タスクの初期バー色 (CSSカラー文字列) */
  defaultBarColor?: string
  /** サマリー行（子を持つ親行）上でのタスク作成を許可するか (デフォルト: false) */
  allowOnSummaryRow?: boolean
  /** 作成確定時にタスクデータの初期値（独自IDやカスタムフィールド等）をカスタマイズするファクトリ関数 */
  createTask?: (context: { row: GanttRow; start: Date; end: Date }) => Partial<GanttTask>
}

interface TaskCreateEventDetail {
  task: GanttTask // 新規作成されたタスク
  rowId: string // 作成先の行ID
  row: GanttRow // 更新後の対象行データ
  source: 'drag' | 'dblclick' // 作成方法
}
```

### TaskDeleteEventDetail

```typescript
interface TaskDeleteEventDetail {
  taskIds: string[] // 削除対象のタスクID配列
  event: KeyboardEvent // 元のキーボードイベント
}
```

### ZoomChangeEventDetail

```typescript
interface ZoomChangeEventDetail {
  pxPerDay: number // ズーム後の pxPerDay
  pxPerMonth?: number // ズーム後の pxPerMonth（月単位モード時のみ）
  zoomScale: number // 現在のズーム倍率 (1.0 = 100%)
  zoomPercent: number // 現在のズームパーセンテージ
  semanticScale?: GanttSemanticZoomScale // セマンティック・ズーム有効時の現在の表示スケール
}
```

### MarkerDblClickEventDetail

```typescript
interface MarkerDblClickEventDetail {
  marker: GanttMarker // 対象のマーカー
  rowId: string // マーカーが属する行ID
  event: MouseEvent // 元のマウスイベント
}
```

### MarkerContextMenuEventDetail

```typescript
interface MarkerContextMenuEventDetail {
  marker: GanttMarker // 対象のマーカー
  rowId: string // マーカーが属する行ID
  event: MouseEvent // 元のマウスイベント
}
```

### GanttChartOptionMinimap

```typescript
interface GanttChartOptionMinimap {
  enabled?: boolean // ミニマップを表示するかどうか (デフォルト: false)
  width?: number // ミニマップの幅 (px、デフォルト: 200)
  height?: number // ミニマップの高さ (px、デフォルト: 120)
  maxHeight?: number // 縦横比維持時の最大高さ (px、デフォルト: height または 120)
  preserveAspectRatio?: boolean // ガントチャートコンテンツの縦横比（アスペクト比）に合わせて描画するかどうか (デフォルト: true)
  resizable?: boolean // ユーザーによるドラッグリサイズを許可するかどうか (デフォルト: true)
  minWidth?: number // リサイズ時の最小幅 (px、デフォルト: 120)
  maxWidth?: number // リサイズ時の最大幅 (px、デフォルト: 600)
  minHeight?: number // リサイズ時の最小高さ (px、デフォルト: 60)
  collapsible?: boolean // 折りたたみ（最小化）ボタンを表示するかどうか (デフォルト: true)
  collapsed?: boolean // 初期状態で折りたたまれているかどうか (デフォルト: false)
  showMilestones?: boolean // マイルストーンを表示するかどうか (デフォルト: true)
  showCurrentTime?: boolean // 現在時刻線を表示するかどうか (デフォルト: true)
  position?: MinimapPosition // ミニマップの初期位置（親要素に対する右下基準の座標 px）
  opacity?: number // ミニマップの不透明度 (0.1 〜 1.0、デフォルト: 1.0)
}
```

### MinimapPosition

```typescript
interface MinimapPosition {
  right: number // 親要素右端からの距離 (px)
  bottom: number // 親要素下端からの距離 (px)
}
```

### MinimapResizeEventDetail

```typescript
interface MinimapResizeEventDetail {
  width: number // リサイズ後の幅 (px)
  height: number // リサイズ後の高さ (px)
  position?: MinimapPosition // リサイズに伴う位置の変更 (px)
}
```

### MinimapMoveEventDetail

```typescript
interface MinimapMoveEventDetail {
  right: number // 親要素右端からの距離 (px)
  bottom: number // 親要素下端からの距離 (px)
}
```

### MinimapCollapseEventDetail

```typescript
interface MinimapCollapseEventDetail {
  collapsed: boolean // 最小化されているかどうか
}
```

### GanttChartOptionProgress

```typescript
interface GanttChartOptionProgress {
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
```

### GanttChartOptionSelection

```typescript
interface GanttChartOptionSelection {
  /** 矩形範囲選択（ラバーバンド選択）を有効にするかどうか (デフォルト: true) */
  marquee?: boolean
  /** 矩形選択枠の色 (CSSカラー文字列)。未指定時はテーマ色 */
  borderColor?: string
  /** 矩形選択背景の色 (CSSカラー文字列)。未指定時はテーマ色 */
  backgroundColor?: string
}
```

### GanttChartOptionTree

```typescript
interface GanttChartOptionTree {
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
```

### GanttChartOptionBaseline

当初計画（ベースライン）と実績の予実管理・遅延可視化を設定します。

```typescript
interface GanttChartOptionBaseline {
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
```

### GanttChartOptionDeadline / TaskDeadlineChangeEventDetail

タスクのデッドライン（期限マーカー）表示・ドラッグ変更・超過ハイライトに関する設定およびイベント詳細です。

```typescript
interface GanttChartOptionDeadline {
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

interface TaskDeadlineChangeEventDetail {
  /** 対象のタスク */
  task: GanttTask
  /** 新しい期限日時 */
  deadline: Date
  /** 変更前の期限日時 */
  originalDeadline?: Date
  /** キャンセルされたかどうか */
  cancelled?: boolean
}
```

### GanttChartOptionConstraint

タスクのスケジュール制約（`SNET`: 指定日以降に開始 / `FNLT`: 指定日までに終了）に対するドラッグ中の移動不可領域シェード・境界ライン・ラベルバッジ表示、およびドロップ・リサイズ確定時の境界クランプ制御に関する設定です（`option.dependency.autoSchedule` が無効の場合でも単独で機能します）。

```typescript
interface GanttChartOptionConstraint {
  /** スケジュール制約（SNET / FNLT）のガイド表示および境界制御を有効にするかどうか (デフォルト: true) */
  enabled?: boolean
  /** ドラッグ・リサイズ中に移動不可領域のシェード・境界ライン・ラベルバッジを表示するかどうか (デフォルト: true) */
  showDragGuide?: boolean
  /** ドロップ・リサイズ確定時（およびキーボード移動時）に SNET / FNLT 境界内へ自動クランプするかどうか (デフォルト: true) */
  clampOnDrop?: boolean
  /** ツールチップにスケジュール制約（SNET / FNLT）情報を表示するかどうか (デフォルト: true) */
  showTooltip?: boolean
}
```

### GanttChartOptionGrid

左側領域を複数カラムのテーブル（WBSデータグリッド）として表示するための設定です。

```typescript
interface GanttChartOptionGrid {
  /** マルチカラムグリッド表示を有効にするか (columnsが指定されている場合はデフォルト: true) */
  enabled?: boolean
  /** カラム定義の配列 */
  columns?: GanttColumn[]
  /** グリッド領域全体の表示幅 (px)。未指定時は全可視カラム幅の合計、または rowHeader.width */
  width?: number
  /** スプリッターによるグリッド領域全体の幅リサイズを許可するか (デフォルト: true) */
  splitterResizable?: boolean
  /** カラムヘッダーのドラッグ＆ドロップによる列の並び替えを許可するか (デフォルト: true) */
  reorderable?: boolean
  /** カラムヘッダークリックによる階層内ソートを許可するか (デフォルト: true) */
  sortable?: boolean
  /** 現在のカラムソート状態（外部制御または初期値指定用） */
  sortState?: GridSortState | null
  /** グリッド最下部に固定集計フッター行を表示するか (デフォルト: false) */
  showFooter?: boolean
  /** 固定フッター集計行のラベルテキスト (未指定時はロケールの footerLabel または '集計') */
  footerLabel?: string
  /** セル選択・範囲選択および TSV コピー＆ペーストを有効にするか (デフォルト: true) */
  cellSelection?: boolean
  /** セルの境界線を表示するか (デフォルト: true) */
  showBorders?: boolean
  /** セルのパディング (px)。デフォルト: 4 */
  cellPadding?: number
  /** グリッド全体のインライン編集を有効にするか (デフォルト: false) */
  editable?: boolean
  /** インライン編集を開始するトリガー操作 (デフォルト: 'dblclick') */
  editTrigger?: 'dblclick' | 'click'
}
```

#### GanttColumn

各カラムの定義です。組み込みカラム（`wbs`, `name`, `startDate`, `endDate`, `startMonth`, `endMonth`, `startDateTime`, `endDateTime`, `duration`, `workingDays`, `progress`, `deadline`）のプリセットに加え、任意のカスタムカラムを自由に追加できます。

```typescript
type GanttColumnEditorType = 'text' | 'number' | 'date' | 'datetime' | 'month' | 'select'

/** インラインセル編集時のキーボードナビゲーション方向 */
type GridCellNavigationDirection = 'next' | 'prev' | 'down' | 'up'

interface GanttColumnSelectOption {
  label: string
  value: any
}

interface GanttCellEditorContext<TRow = GanttRow, TTask = GanttTask> {
  /** 現在のセル値 */
  value: any
  /** 対象行オブジェクト */
  row: TRow
  /** 対象行のタスク配列 */
  tasks: TTask[]
  /** カラム定義 */
  column: GanttColumn<TRow, TTask>
  /** 編集を確定するコールバック（navigationDirection を渡すと確定後に隣接セルへ連続移動します） */
  commit: (newValue: any, navigationDirection?: GridCellNavigationDirection) => void
  /** 編集をキャンセルするコールバック */
  cancel: () => void
}

interface GanttColumn<TRow = GanttRow, TTask = GanttTask> {
  /** カラム識別子 ('wbs' | 'name' | 'startDate' | 'endDate' | 'startMonth' | 'endMonth' | 'startDateTime' | 'endDateTime' | 'duration' | 'workingDays' | 'progress' | 'deadline' またはカスタム文字列) */
  id: string
  /** ヘッダー表示名 (未指定時はロケール辞書または id を使用。startDate/endDate/deadline は月単位・時間単位モードに応じて自動切替) */
  title?: string
  /** 列幅 (px)。未指定時はデフォルト幅 */
  width?: number
  /** リサイズ可能な最小幅 (px)。デフォルト: 40 */
  minWidth?: number
  /** リサイズ可能な最大幅 (px) */
  maxWidth?: number
  /** テキストの水平配置 ('left' | 'center' | 'right') */
  align?: 'left' | 'center' | 'right'
  /** ユーザーによる幅ドラッグリサイズを許可するか (デフォルト: true) */
  resizable?: boolean
  /** ユーザーによるカラムヘッダーのドラッグ＆ドロップ並び替えを許可するか (デフォルト: true) */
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
   * セルのインライン編集を許可するかどうか（または行ごとの判定関数）
   * - `grid.editable: true` の場合、組み込みカラム（`wbs` 除く）および `field` / `valueSetter` を持つカラムはデフォルトで編集可能（サマリータスク行や複数タスク行の日付・期間・稼働日・進捗は自動的に編集不可）
   * - 単一タスク行の場合、日付・期間・稼働日カラムは `task.resizable !== false` かつ `task.movable !== 'none'`、進捗カラムは `task.progressResizable !== false` の設定とも自動連動します（マイルストーンタスク `type === 'milestone'` の場合は `duration` / `workingDays` / `progress` は自動的に編集不可となり、`startDate` / `endDate` の編集時は両者が同一日時へ同期されます）
   * - インライン編集有効時、編集可能セルには `.grid-cell-editable`、編集不可セルには `.grid-cell-readonly` クラスが付与され視覚的に区別されます
   */
  editable?: boolean | ((row: TRow, tasks: TTask[]) => boolean)
  /**
   * セルエディタの種類またはカスタムエディタ生成関数
   * - 未指定時はカラムIDに応じて自動推論 ('name'->'text', 'startDate'/'endDate'->表示モードに応じて 'date' | 'month' | 'datetime', 'duration'/'workingDays'/'progress'->'number')
   */
  editor?: GanttColumnEditorType | ((context: GanttCellEditorContext<TRow, TTask>) => HTMLElement)
  /** `editor: 'select'` 時の選択肢リスト（または行ごとの動的選択肢取得関数） */
  editorOptions?: GanttColumnSelectOption[] | ((row: TRow, tasks: TTask[]) => GanttColumnSelectOption[])
  /** `editor: 'number'` 時の最小値 */
  editorMin?: number
  /** `editor: 'number'` 時の最大値 */
  editorMax?: number
  /** `editor: 'number'` 時のステップ値 */
  editorStep?: number
  /**
   * 編集確定時に行・タスクデータを更新するカスタムセッター関数
   * - 更新後の `TRow` を返すとその行で置換されます。`false` を返すと編集をキャンセルします。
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
  /** リサイズされたカラムID */
  columnId: string
  /** 新しいカラム幅 (px) */
  width: number
  /** リサイズ前のカラム幅 (px・確定時のみ) */
  previousWidth?: number
  /** 更新後の全カラム定義配列 */
  columns: GanttColumn[]
  /** ドラッグ完了による確定イベントかどうか */
  isFinal?: boolean
}

interface ColumnReorderEventDetail {
  /** ドラッグされた移動元カラムID */
  columnId: string
  /** ドロップ対象の移動先カラムID */
  targetColumnId: string
  /** ドロップ位置（ターゲットカラムの左または右） */
  position: 'left' | 'right'
  /** 並び替え後の全カラム定義配列 */
  columns: GanttColumn[]
  /** 並び替え後のカラムID配列 */
  columnIds: string[]
}

interface CellEditEventDetail<TRow = GanttRow, TTask = GanttTask> {
  /** 編集された行ID */
  rowId: string
  /** 編集されたカラムID */
  columnId: string
  /** カラム定義 */
  column: GanttColumn<TRow, TTask>
  /** 変更前の値 */
  oldValue: any
  /** 変更後の新しい値 */
  newValue: any
  /** 更新後の行データ */
  row: TRow
  /** 更新前の行データ（スナップショット） */
  previousRow: TRow
  /** 更新対象のタスク（タスク連動カラム編集時） */
  task?: TTask
  /** 更新後の全行データ配列 */
  rows: TRow[]
}
```

### GanttFilterConfig / GanttFilterResult / FilterChangeEventDetail

WBS 階層構造を維持したまま行・タスクを検索・絞り込むフィルタリング機能の設定および結果インターフェースです。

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
  /** テキスト部分一致検索（大文字小文字区別なし。行名・タスク名・WBSコード・可視グリッド列・fields を対象） */
  query?: string
  /** query 検索対象とする GanttRow / GanttTask の追加フィールド名 */
  fields?: string[]
  /** 進捗・遅延ステータスフィルタ（デフォルト: 'all'） */
  status?: GanttFilterStatus
  /** タスク種別フィルタ */
  taskTypes?: Array<'task' | 'milestone' | 'summary'>
  /** 指定した期間と重なるタスクを持つ行に絞り込み */
  dateRange?: { start?: Date; end?: Date }
  /** カスタム判定関数（指定時は組み込み条件との AND 評価） */
  predicate?: (ctx: GanttFilterRowContext) => boolean
  /** 非一致行の表示モード（'hide': 祖先行を維持して非表示、'dim': 非一致要素を減光表示。デフォルト: 'hide'） */
  mode?: GanttFilterMode
  /** 'hide' モード時に一致した子孫を持つ折りたたみ親行を一時展開するか（デフォルト: true） */
  autoExpandMatches?: boolean
  /** 親行自体が一致した場合に配下の子孫行もすべて表示対象に含めるか（デフォルト: false） */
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

ドラッグ操作中にカレンダー表示期間の端へ到達した際の自動拡張設定およびイベント詳細です。

```typescript
interface GanttCalendarAutoExtendOption {
  /** 自動拡張を有効にするか (デフォルト: true) */
  enabled?: boolean
  /** 日・時間単位モード時に1回の拡張で広げる日数 (デフォルト: 14) */
  extendDays?: number
  /** 月単位モード (pxPerMonth 指定時) に1回の拡張で広げる月数 (デフォルト: 3) */
  extendMonths?: number
  /** カレンダー端から何px以内に到達したら拡張を発動するか (デフォルト: 60) */
  edgeThresholdPx?: number
}

interface CalendarRangeChangeEventDetail {
  /** 拡張後の新しい開始日 */
  start: Date
  /** 拡張後の新しい終了日 */
  end: Date
  /** 拡張前の開始日 */
  previousStart: Date
  /** 拡張前の終了日 */
  previousEnd: Date
  /** 拡張された方向 ('start' | 'end' | 'both') */
  direction: 'start' | 'end' | 'both'
}
```

### GanttChartOptionTouch

タブレット・スマートフォン等のタッチデバイス向け操作設定です。

```typescript
interface GanttChartOptionTouch {
  /** タッチ最適化機能を有効にするか (デフォルト: true) */
  enabled?: boolean
  /** 1本指のスクロール操作と区別し、タスクドラッグやコンテキストメニューを開始する長押し判定時間 (ms、デフォルト: 250) */
  longPressDelay?: number
  /** 長押し成立前にスクロール操作とみなして長押しをキャンセルする移動許容距離 (px、デフォルト: 8) */
  moveSlop?: number
  /** 2本指ピンチイン・ピンチアウトによる連続ズームを有効にするか (デフォルト: true) */
  pinchZoom?: boolean
  /** 長押し成立時にバイブレーション (navigator.vibrate) による触覚フィードバックを行うか (デフォルト: true) */
  hapticFeedback?: boolean
}
```

### GanttPlugin / GanttOverlayRenderContext / GanttViewportState

プラグインアーキテクチャのインターフェース定義です。ライフサイクルフック（前処理でのキャンセル・ペイロード書き換えを含む）およびチャート上へのオーバーレイ描画スロットを提供します。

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
  /** プラグインの一意な識別名 */
  readonly name: string
  /** バージョン文字列 (任意) */
  readonly version?: string
  /** chart.use(plugin, config) または option.plugins で登録された際に呼ばれる初期化処理 */
  install(chart: TChart, config?: TConfig): void
  /** チャート破棄時または再登録時に呼ばれるクリーンアップ処理 */
  uninstall?(chart: TChart): void
  /** チャート領域上に重ねて描画するカスタムオーバーレイ（Lit TemplateResult、HTMLElement、SVGElement 等を返却可能） */
  renderOverlay?(context: GanttOverlayRenderContext<TChart>): unknown
  /** 各種ライフサイクルフック */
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

ツールチップ・ドラッグオーバーレイの表示文字列や日付フォーマット、グリッドカラム見出しをカスタマイズできます。`jaLocale`（日本語）と `enLocale`（英語）があらかじめ用意されています。

```typescript
interface MoguchartLocale {
  monthFormat: string // デフォルトの月表示フォーマット (dayjs互換)
  monthRowFormat: string // 月単位モードの月表示フォーマット (例: 'M月' / 'MMM')
  dateFormat: (date: Date) => string // 日付のフォーマット関数
  timeUnitDateFormat: (date: Date) => string // 時間単位モードの日付フォーマット関数
  dateTimeFormat: (date: Date) => string // 日時のフォーマット関数
  yearMonthFormat: (date: Date) => string // 年月のみのフォーマット関数 (月単位モードのツールチップ・ドラッグオーバーレイ・グリッドで使用)
  duration: {
    days: (n: number) => string // 日数のフォーマット
    hours: (n: number) => string // 時間のフォーマット
    minutes: (n: number) => string // 分のフォーマット
    zero: string // 期間がゼロの場合の表示
  }
  tooltip: {
    duration: (days: number) => string // 所要日数の表示
    workingDays?: (days: number, workingDays: number) => string // 稼働日を含めた所要日数の表示 (例: (5, 3) → "所要日数: 5日 (稼働3日)") (オプション)
    progress?: (percent: number) => string // 進捗率の表示 (例: 75 → "進捗: 75%") (オプション)
    baseline?: (startStr: string, endStr: string, days: number) => string // ベースラインの表示 (オプション)
    delay?: (days: number) => string // 遅延状況の表示 (オプション)
    ahead?: (days: number) => string // 前倒し状況の表示 (オプション)
    onSchedule?: string // 予定通り状況の表示 (オプション)
  }
  dragOverlay: {
    noTitle: string // タイトル未設定時のフォールバック
    moveTo: (name: string) => string // 移動先の表示
    movingTasks: (count: number) => string // 複数タスク移動中の表示
  }
  grid?: {
    columns: {
      wbs: string // WBS番号列の見出し (例: 'WBS')
      name: string // タスク名列の見出し (例: 'タスク名')
      startDate: string // 開始日列の見出し (例: '開始日')
      endDate: string // 終了日列の見出し (例: '終了日')
      startMonth?: string // 月単位モード時の開始月見出し (例: '開始月')
      endMonth?: string // 月単位モード時の終了月見出し (例: '終了月')
      startDateTime?: string // 時間単位モード時の開始日時見出し (例: '開始日時')
      endDateTime?: string // 時間単位モード時の終了日時見出し (例: '終了日時')
      duration: string // 期間列の見出し (例: '期間')
      workingDays?: string // 稼働日列の見出し (例: '稼働日')
      progress: string // 進捗列の見出し (例: '進捗率')
      deadline?: string // 期限列の見出し (例: '期限')
    }
    footerLabel?: string // 固定フッター集計行のラベル (例: '集計')
  }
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
  taskCreation?: {
    defaultName: string
    commandDescription: string
  }
  aria?: {
    chartLabel: string
    toggleExpand: string
    toggleCollapse: string
    taskBarLabel: (name: string, startStr: string, endStr: string, progress?: number) => string
  }
}
```

#### 使用例

```javascript
import { enLocale } from '@mogura/moguchart-core'

const option = {
  locale: enLocale,
  // ...
}
```

カスタムロケールを作成する場合:

```javascript
const myLocale = {
  monthFormat: 'YYYY/MM',
  monthRowFormat: 'MM月',
  dateFormat: (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`,
  dateTimeFormat: (d) => {
    const h = d.getHours(),
      m = d.getMinutes()
    const date = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
    return h === 0 && m === 0 ? date : `${date} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  },
  yearMonthFormat: (d) => `${d.getFullYear()}/${d.getMonth() + 1}`,
  duration: {
    days: (n) => `${n}日`,
    hours: (n) => `${n}時間`,
    minutes: (n) => `${n}分`,
    zero: '0分',
  },
  tooltip: { duration: (days) => `所要: ${days}日` },
  dragOverlay: {
    noTitle: 'タイトルなし',
    moveTo: (name) => `→ ${name}`,
    movingTasks: (count) => `${count}件移動中`,
  },
}
```

## 複数タスクの選択とドラッグ

`Ctrl`（Mac: `Cmd`）キーを押しながらタスクバーをクリックすることで、複数のタスクを選択できます。選択状態は `bar-selection-change` イベントで通知されます。

### 複数選択時のドラッグ動作

複数のタスクバーが選択された状態で、いずれか1つのバーをドラッグすると、選択された全バーが連動して移動します。

- **水平方向のみ移動**: 複数選択時のドラッグは水平方向（日付方向）のみに制限されます。行間の移動（縦方向）はできません。
- **ゴースト表示**: ドラッグ中、直接ドラッグしているバー以外の選択されたバーは半透明のゴーストとして表示され、同じ水平移動量で連動して動きます。
- **`task-update` イベント**: ドロップ時に発火する `task-update` イベントの `selectedTaskIds` フィールドに、選択中の全タスクIDが含まれます。利用側はこのIDリストを参照して、全選択タスクに同じ `dx` を適用してください。

### 使用例

```javascript
const chart = document.querySelector('gantt-chart')

chart.addEventListener('task-update', (e) => {
  const detail = e.detail

  if (!detail.isDragging && detail.selectedTaskIds?.length > 1) {
    // 複数選択ドラッグのドロップ: 全選択タスクに同じdxを適用
    for (const taskId of detail.selectedTaskIds) {
      applyDxToTask(taskId, detail.dx)
    }
  }
})
```

### 矩形範囲選択（ラバーバンド選択 / Marquee Selection）

チャート背景（日付グリッド領域）をドラッグすることで、矩形枠で囲まれた複数のタスクバーを一括選択できます。

- **リアルタイム交差判定**: ドラッグ中、選択枠と交差するすべてのタスクがリアルタイムにハイライト選択されます。
- **修飾キーによる累積追加選択**: `Shift`、`Ctrl`、または `Cmd` キーを押しながらドラッグすると、既存の選択状態を保持したまま追加で選択できます。修飾キーなしでドラッグした場合は既存の選択がリセットされ、新しく囲んだ範囲のタスクのみが選択されます。
- **オートスクロール**: ドラッグ中にチャート端にカーソルが達すると、自動的にスクロールが追従します。
- **背景クリックとの共存**: 移動量が4px未満の微小なクリックは単なる選択解除として扱われ、矩形選択とクリック操作が競合しません。
- **一括操作との連携**: 選択されたタスク群は、そのまま一括ドラッグ移動、キーボード移動（`Shift+矢印キー`）、一括削除（`Delete` / `Backspace` キー）が可能です。

```javascript
const chart = document.querySelector('gantt-chart')

// 矩形選択のカスタマイズ（オプション）
chart.option = {
  ...chart.option,
  selection: {
    marquee: true, // 矩形選択の有効/無効 (デフォルト: true)
    borderColor: '#3b82f6', // 枠線の色 (省略時はテーマの selectionMarqueeBorder)
    backgroundColor: 'rgba(59, 130, 246, 0.15)', // 背景色 (省略時はテーマの selectionMarqueeBg)
  },
}

// 選択変更イベントをリッスン
chart.addEventListener('bar-selection-change', (e) => {
  console.log('選択されたタスクID一覧:', e.detail.selectedTaskIds)
})
```

## マイルストーン

`calendar.milestones` にマイルストーンの配列を渡すことで、チャート上に縦線とバッジを表示できます。

- 縦線はチャート本体に、名前バッジはカレンダーの年月行に表示されます。
- 通常時は半透明（opacity: 0.5）で表示され、バッジまたは線にマウスオーバーすると不透明になります。
- バッジと線のホバーエフェクトは連動します。

### 使用例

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
        name: 'α版リリース',
        start: new Date('2025-04-08'),
        color: '#8b5cf6',
        width: 4, // 太い線
      },
      {
        id: 'ms-2',
        name: '正式リリース',
        start: new Date('2025-05-01'),
        color: '#10b981',
      },
    ],
  },
}
```

## マーカー

各行の `markers` にマーカーの配列を渡すことで、行のタイムライン上にアイコンとラベルを表示できます。

- マーカーは6種類の形状から選択できます: 三角形（上・下・左・右）、ひし形（`diamond`）、正方形（`square`）。
- `anchor` でマーカーの基準位置を制御できます。
  - `'start'`: dateがマーカー左端。ラベルはアイコンの右側に表示。
  - `'end'`: dateがマーカー右端。ラベルはアイコンの左側に表示。
  - `'center'`: dateがマーカー中央。ラベルはアイコンの下部に中央揃えで表示。マーカーの下端が行の垂直中心に配置されます。
  - 未指定: dateがマーカー中央。ラベルはアイコンの右側に表示。
- `name` を設定するとテキストラベルが表示されます。

### 使用例

```javascript
const rows = [
  {
    id: 'row-1',
    name: 'プロジェクトA',
    tasks: [
      /* ... */
    ],
    markers: [
      {
        id: 'marker-1',
        name: 'レビュー期限',
        date: new Date('2025-04-10'),
        anchor: 'end',
        type: 'triangle-right',
        color: '#ef4444',
      },
      {
        id: 'marker-2',
        name: 'リリース予定',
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

## 表示モード

### 週表示モード

`calendar.showWeeks: true` を設定すると、上段に年月、下段に週番号を表示する2段カレンダーになります。`pxPerDay` が20未満の場合は自動的に有効化されます。

```javascript
const option = {
  calendar: {
    start: new Date('2025-01-01'),
    end: new Date('2025-12-31'),
    pxPerDay: 15,
    showWeeks: true,
    weekStartDay: 1, // 月曜始まり (デフォルト)
    weekFormat: (weekNum, startDate) => `W${weekNum}`, // カスタムフォーマット
    weekTextAlign: 'center',
  },
}
```

### 月表示モード

`calendar.pxPerMonth` を設定すると、各月が等幅で表示される月単位ビューになります。`snapDuration` は自動的に月単位のスナップに切り替わります。

```javascript
const option = {
  calendar: {
    start: new Date('2025-01-01'),
    end: new Date('2027-12-31'),
    pxPerDay: 1, // pxPerMonth 利用時は参照されません
    pxPerMonth: 120, // 1ヶ月あたり120px
    showMonthsRow: true, // 上段=年、下段=月の2段ヘッダー
    monthTextAlign: 'left',
  },
  snapDuration: 0, // 月単位スナップ (pxPerMonth 指定時は無視されスナップは月単位になる)
}
```

## フォントサイズ倍率 (Font Scale)

`option.fontScale`（または CSS カスタムプロパティ `--moguchart-font-scale`）を設定することで、ガントチャート全体の文字サイズを一括で拡大・縮小できます。

チャートの表示倍率（ズーム倍率や画面解像度）に合わせてフォントサイズを連動調整したい場合や、高密度・コンパクトな一覧表示を作成したい場合に最適です。

### 影響を受ける要素

フォント倍率はチャート内部の以下のテキスト要素に連動して適用されます：

- **カレンダーヘッダー**: 年月セル、週番号セル、日セル、時間セル
- **インジケーター**: 現在時刻バッジ、祝日バッジ
- **行ヘッダー**: 行名ラベル、WBSコードバッジ、ツリー開閉トグルボタン・スペーサー（ボタンの幅・高さ・角丸・マージン・アイコンサイズが連動スケーリング）
- **タスクバー**: バーラベル、進捗率ラベル
- **オーバーレイ & ポップアップ**: ツールチップ、ドラッグ情報オーバーレイ
- **マーカー**: マーカー表示名ラベル

### 使用例

```javascript
const chart = document.querySelector('gantt-chart')

// チャート全体のフォントサイズを80%に縮小
chart.option = {
  ...chart.option,
  fontScale: 0.8,
}

// チャート全体のフォントサイズを120%に拡大
chart.option = {
  ...chart.option,
  fontScale: 1.2,
}
```

また、CSS カスタムプロパティ `--moguchart-font-scale` を親要素または `<gantt-chart>` 要素に直接設定してスタイルシート側から制御することも可能です：

```css
gantt-chart {
  --moguchart-font-scale: 0.9;
}
```

## カーソル追従縦罫線

`calendar.showCursorLine: true` を設定すると、ガントチャート上にマウスカーソルが入った際、そのX座標に追従する縦罫線がリアルタイムで表示されます。

- チャート上にマウスが乗っている間のみ表示され、チャート外に出ると非表示になります。
- 行ヘッダー領域（行名が表示される左端の固定列）では非表示になります。
- 線の色は `cursorLineColor` で指定できます。省略した場合は `customTheme.currentTimeLine` と同じ色が使われます。

```javascript
const option = {
  calendar: {
    start: new Date('2025-01-01'),
    end: new Date('2025-12-31'),
    pxPerDay: 48,
    showCursorLine: true,
    cursorLineColor: 'rgba(99, 179, 237, 0.7)', // 省略可
  },
}
```

## 依存関係のドラッグ＆ドロップ作成

タスクバーにマウスをホバーすると、バーの左右の端にコネクターポイント（青い丸）が表示されます。このコネクターポイントからドラッグを開始し、別のタスクバー（またはその端）にドロップすることで、タスク間の依存関係を作成できます。

- ドラッグ中はベジェ曲線のプレビュー線が表示されます
- ターゲットタスクの近くに来ると、コネクターポイントに自動でスナップします
- ターゲットタスクは青いアウトラインでハイライトされます
- ドロップ成功時に `dependency-create` イベントが発火します
- `readOnly` モードではコネクターポイントは表示されません
- `dependency.showConnectors: false` を設定するとコネクターポイントを非表示にできます（既存の依存関係線は引き続き表示されます）

### 使用例

```javascript
const chart = document.querySelector('gantt-chart')

chart.addEventListener('dependency-create', (e) => {
  const { sourceTaskId, targetTaskId, sourceEndpoint, targetEndpoint } = e.detail
  console.log(`${sourceTaskId} (${sourceEndpoint}) -> ${targetTaskId} (${targetEndpoint})`)

  // rows のデータを更新して依存関係を追加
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

## 依存関係線のクリック

表示されている依存関係線（矢印付きベジェ曲線）をクリックすると `dependency-click` イベントが発火します。削除やその他の操作はイベントハンドラ側で実装してください。

- 依存関係線にマウスをホバーすると、線が太くなり光彩効果でハイライトされます
- クリックすると `dependency-click` イベントが発火します
- `readOnly` モードではクリックできません

### 使用例

```javascript
const chart = document.querySelector('gantt-chart')

chart.addEventListener('dependency-click', (e) => {
  const { sourceTaskId, targetTaskId } = e.detail
  console.log(`Dependency clicked: ${sourceTaskId} -> ${targetTaskId}`)

  // 例: 確認ダイアログを表示してから削除
  if (confirm('この依存関係を削除しますか？')) {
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

## クリティカルパスの表示

`dependency.showCriticalPath: true` を設定すると、依存関係グラフの中で最長のタスクチェーン（クリティカルパス）を自動的に計算し、該当するタスクバーと接続線を赤色でハイライト表示します。

- 依存関係を持つタスクのみが計算対象です。独立タスク（依存関係に参加していないタスク）はクリティカルパスの計算から除外されます
- 手動スケジュール（タスク間にギャップがある場合）にも対応しています
- ハイライトの色は `customTheme.criticalPath` でカスタマイズできます

### 使用例

```javascript
const option = {
  dependency: {
    showCriticalPath: true, // クリティカルパスを表示
    showArrows: true,
  },
  customTheme: {
    criticalPath: 'rgba(220, 38, 38, 0.85)', // ハイライト色（省略可）
  },
  // ...
}
```

### computeCriticalPath 関数

依存関係グラフからクリティカルパス上のタスクIDの集合（`Set<string>`）を直接計算するユーティリティ関数もエクスポートされています。

```typescript
import { computeCriticalPath } from '@mogura/moguchart-core'

const criticalTaskIds: Set<string> = computeCriticalPath(rows)
console.log('クリティカルパス上のタスクID:', Array.from(criticalTaskIds))
```

## キーボード操作

ガントチャートにフォーカスがある状態で、キーボードによるタスクのナビゲーション・選択・移動・削除が可能です。

### サポートされるキー操作

| キー | 動作 |
| :--- | :--- |
| `←` `→` | フォーカスを同一行内のタスク間で移動（端を超えると次/前行に移動） |
| `↑` `↓` | フォーカスを別の行のタスクに移動 |
| `Enter` / `Space` | フォーカス中のタスクを選択 |
| `Ctrl/Cmd + Enter` | フォーカス中のタスクの選択をトグル（複数選択） |
| `Shift + ←` `→` | 選択中のタスクを左右に移動（`moveStep` 単位） |
| `Delete` / `Backspace` | 選択中のタスク削除（`task-delete` 発火）または選択中の依存関係線削除（`dependency-delete` 発火） |
| `Ctrl+Z` / `Cmd+Z` | 直前の操作を取り消す (Undo) |
| `Ctrl+Y` / `Cmd+Shift+Z` | 直前に取り消した操作をやり直す (Redo) |
| `Ctrl/Cmd + +` | ズームイン（表示拡大） |
| `Ctrl/Cmd + -` | ズームアウト（表示縮小） |
| `Ctrl/Cmd + 0` | ズーム倍率を100%（標準）にリセット |
| `Ctrl/Cmd + ホイール` | カレンダーのズームイン / ズームアウト |
| `Escape` | 選択状態（タスク、依存関係線）とフォーカスをすべてクリア |
| `Home` | 現在の行の最初のタスクにフォーカス |
| `End` | 現在の行の最後のタスクにフォーカス |

### 設定

```javascript
const option = {
  keyboard: {
    enabled: true,    // キーボード操作を有効にするか (デフォルト: true)
    moveStep: 60,     // Shift+矢印キーでの移動量（分）。省略時は snapDuration を使用
  },
  // ...
}
```

### task-delete イベントの使用例

```javascript
chart.addEventListener('task-delete', (e) => {
  const { taskIds } = e.detail
  console.log('削除対象:', taskIds)

  // 例: 確認ダイアログを表示してから削除
  if (confirm(`${taskIds.length}件のタスクを削除しますか？`)) {
    rows = rows.map((row) => ({
      ...row,
      tasks: row.tasks.filter((t) => !taskIds.includes(t.id)),
    }))
    chart.rows = rows
  }
})
```

## ミニマップ（Overview Minimap）

`minimap` オプションを設定することで、ガントチャート全体のタスク配置やマイルストーン、現在時刻線を鳥瞰できるフローティング小窓型のミニマップを表示できます。

- **ビューポートナビゲーション**: ミニマップ内の半透明ファインダー枠をドラッグしてスクロール（パン）したり、クリックして目的の位置へジャンプ移動できます。
- **ドラッグ移動**: ミニマップのタイトルバーをドラッグして、チャート内の任意の位置へ自由に移動できます。移動完了時に `minimap-move` イベントが発火します。
- **ドラッグリサイズ**: ミニマップの四隅やエッジをドラッグして、サイズを自由に拡大・縮小できます。リサイズ完了時に `minimap-resize` イベントが発火します。
- **自動アンカーと配置追従**: チャートの表示領域（親要素）サイズ変更やコンテンツ更新時、右下アンカー基準でミニマップの表示位置が自動追従・クランプされ、表示領域外へのはみ出しを防ぎます。
- **不透明度（透過率）の調整**: `opacity` オプション（`0.1` 〜 `1.0`）でミニマップの不透明度を設定できます。ホバー時やドラッグ・リサイズ操作中は自動的に 1.0（不透明）になり視認性が保たれます。
- **折りたたみ**: 最小化ボタンでコンパクトに折りたたむことができます。
- **テーマ対応**: `customTheme` の `minimapBg` や `minimapViewport` などで色をカスタマイズできます。

### 使用例

```javascript
const chart = document.querySelector('gantt-chart')

chart.option = {
  // ...
  minimap: {
    enabled: true,
    width: 240,
    preserveAspectRatio: true,
    resizable: true,
    position: { right: 16, bottom: 16 }, // 初期表示位置（親要素右下基準 px）
    opacity: 0.85, // 不透明度 (0.1 〜 1.0)
  },
}

// リサイズイベントのハンドリング
chart.addEventListener('minimap-resize', (e) => {
  const { width, height, position } = e.detail
  console.log(`Minimap resized: ${width}x${height}`, position)
})

// ドラッグ移動イベントのハンドリング
chart.addEventListener('minimap-move', (e) => {
  const { right, bottom } = e.detail
  console.log(`Minimap moved to: right=${right}, bottom=${bottom}`)
})

// 折りたたみ（最小化）イベントのハンドリング
chart.addEventListener('minimap-collapse', (e) => {
  const { collapsed } = e.detail
  console.log(`Minimap collapsed: ${collapsed}`)
})
```

## 進捗管理（Progress Management）

各タスクの `progress` プロパティ（`0` 〜 `100`）を設定することで、タスクバー上に進捗状況を視覚的に表示できます。

- **進捗バー表示**: バー内に進捗率に応じたオーバーレイ（全面または下部/上部ライン）が描画されます。
- **ドラッグ編集**: `option.progress.editable: true`（またはタスクごとの `progressResizable: true`）を設定すると、進捗バー端のハンドルをドラッグして進捗率を直感的に変更できます（スナップ刻み `snapStep` に対応）。
- **進捗ラベル**: `option.progress.showLabel: true` で `50%` などの進捗ラベルを表示できます（位置: `inside` / `right` / `left` / `center`）。
- **イベント連携**: 進捗ドラッグ変更完了時に `task-progress-change` イベントが発火します。
- **ミニマップ反映**: ミニマップ上でもタスクの進捗が自動的に濃淡表示されます。

### 使用例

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
    editable: true, // ドラッグによる進捗編集を有効化
    showLabel: true, // 進捗ラベルを表示
    labelPosition: 'inside', // 'inside' | 'right' | 'left' | 'center'
    snapStep: 5, // 5% 刻みでスナップ
    indicatorPosition: 'full', // 'full' | 'bottom' | 'top'
  },
}

// 進捗変更イベント
chart.addEventListener('task-progress-change', (e) => {
  const { task, progress, originalProgress, cancelled } = e.detail
  console.log(`Task ${task.id} progress changed: ${originalProgress}% -> ${progress}%`)
})

// 進捗計算ユーティリティ
const rowAvg = calculateRowProgress(row) // 行の単純平均進捗率
const rowWeighted = calculateWeightedRowProgress(row) // 期間加重平均進捗率
const projectProgress = calculateProjectProgress(rows) // プロジェクト全体の加重平均進捗率
```

## WBS・階層ツリー構造 (WBS & Hierarchical Tree)

`parentId` を各行に設定することで、無制限の親子階層（大工程 ＞ 中工程 ＞ 詳細タスク）を簡単に構築できます。

- **インデント表示と開閉トグル**: 親行の左側には階層レベルに応じたインデントと開閉トグルアイコン（OS・フォントに依存しないインラインSVGシェブロン `svg.tree-toggle-icon`）が自動描画されます。
- **サマリータスク自動計算**: `option.tree.autoSummary: true`（デフォルト）の場合、配下の全子孫タスクから最小開始日・最大終了日・期間加重平均進捗率が自動集計され、親行にサマリータスクバー（ブラケット形状）が描画されます。
- **通常タスクとの共存描画**: 親行自身に通常タスクが登録されている場合、上段にサマリータスク、下段に通常タスクが2段で並んで描画されます。
- **サマリータスクの色設定**: `option.tree.summaryColor` で全体の既定色を指定でき、行側の `row.summaryColor` で個別上書きが可能です。
- **依存関係線の自動抑止**: サマリータスクは子タスクの集計結果であるため、依存関係線（矢印）の描画対象外となり、誤った依存関係の混乱や循環参照を防ぎます。
- **フィルタ・半透明状態の自動連動**: フィルタ等で配下の子タスクがすべて半透明化（`_isFilteredOut === true` または `style` に `opacity: 0.x`）されている場合、親のサマリータスク（およびベースラインバー）に対しても自動的に半透明スタイル（`opacity: 0.2`）およびラベルの半透明化が適用され、チャート全体の視覚的整合性を保ちます。
- **安全なドラッグ＆ドロップ並び替え**: 親行を移動すると子孫行もブロックとして一体となって追従移動し、自身の子孫へのドロップ（循環参照）は自動的に防止されます。

## ユーティリティ関数 (Utility Functions)

パッケージからエクスポートされている補助関数です。

```typescript
import {
  // 進捗率計算
  clampProgress,
  calculateRowProgress,
  calculateWeightedRowProgress,
  calculateProjectProgress,
  // 予実管理（Baseline）・デッドライン計算
  calculateTaskDelay,
  calculateTaskDeadline,
  calculateProjectBaselineSummary,
  // クリティカルパス計算
  computeCriticalPath,
  // 自動スケジューリング・依存関係ヘルパー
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
  // WBS・階層計算
  computeRowLevels,
  computeRowWbsCodes,
  computeChildRowIds,
  computeVisibleTreeRows,
  computeSummaryTask,
  canDropRow,
  // セキュリティ・スタイルサニタイズ
  sanitizeCssValue,
  sanitizeInlineStyle,
  // マルチカラムグリッド計算・ピン留め・ソート・フッター・TSV・インライン編集ヘルパー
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
  // WBS 階層維持フィルタリング・セマンティックズーム・タスク作成ヘルパー
  evaluateRowFilter,
  isFilterConfigActive,
  resolveSemanticZoomConfig,
  resolveSemanticScale,
  resolveTaskCreationConfig,
} from '@mogura/moguchart-core'
```

### clampProgress

進捗率の数値を `0` 〜 `100` の範囲に正規化・丸め処理します。

```typescript
function clampProgress(value: number, precision?: number): number
```

- **`value`**: 入力値（`NaN` や非数値は `0` にフォールバック）
- **`precision`**: 小数点以下の丸め桁数（デフォルト: `1`）
- **戻り値**: `0` 〜 `100` の範囲にクランプされた数値

### calculateRowProgress

指定した行またはタスク配列に含まれるタスクの単純平均進捗率を計算します。進捗率が未指定（`undefined`）のタスクは除外して計算されます。

```typescript
function calculateRowProgress(rowOrTasks: GanttRow | GanttTask[]): number
```

- **`rowOrTasks`**: 対象の `GanttRow` オブジェクトまたは `GanttTask[]` 配列
- **戻り値**: 単純平均進捗率（`0` 〜 `100`）。有効な進捗を持つタスクが存在しない場合は `0`

### calculateWeightedRowProgress

指定した行またはタスク配列に含まれるタスクの期間（ミリ秒）に応じた加重平均進捗率を計算します。タスクの長さに応じて重み付けされた進捗率が得られます。

```typescript
function calculateWeightedRowProgress(rowOrTasks: GanttRow | GanttTask[]): number
```

- **`rowOrTasks`**: 対象の `GanttRow` オブジェクトまたは `GanttTask[]` 配列
- **戻り値**: 期間加重平均進捗率（`0` 〜 `100`）。有効な進捗を持つタスクが存在しない場合は `0`

### calculateProjectProgress

全行（プロジェクト全体）に含まれるすべてのタスクの期間加重平均進捗率を計算します。

```typescript
function calculateProjectProgress(rows: GanttRow[]): number
```

- **`rows`**: ガントチャートの全行データ配列 (`GanttRow[]`)
- **戻り値**: プロジェクト全体の加重平均進捗率（`0` 〜 `100`）

### calculateTaskDelay

タスクの当初計画（ベースライン）に対する遅延・前倒し状況を計算します。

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

- **`task`**: 対象の `GanttTask` オブジェクト
- **戻り値**:
  - `isDelayed`: 実績終了日が計画終了日を超過している場合 `true`
  - `delayMs`: 遅延ミリ秒数
  - `delayDays`: 遅延日数（小数第1位丸め）
  - `isAhead`: 実績終了日が計画終了日より前倒しの場合 `true`
  - `aheadMs`: 前倒しミリ秒数
  - `aheadDays`: 前倒し日数（小数第1位丸め）

### calculateProjectBaselineSummary

プロジェクト全体（全行）におけるベースラインと実績の統計要約を計算します（サマリータスクは重複集計を避けるため除外されます）。

```typescript
function calculateProjectBaselineSummary(rows: GanttRow[]): {
  totalBaselineTasks: number
  delayedTasksCount: number
  aheadTasksCount: number
  onScheduleTasksCount: number
  maxDelayDays: number
}
```

- **`rows`**: ガントチャートの全行データ配列 (`GanttRow[]`)
- **戻り値**:
  - `totalBaselineTasks`: ベースラインが設定されているタスクの総数
  - `delayedTasksCount`: 遅延しているタスク数
  - `aheadTasksCount`: 前倒しになっているタスク数
  - `onScheduleTasksCount`: 計画通り（遅延・前倒しなし）のタスク数
  - `maxDelayDays`: プロジェクト内の最大遅延日数

### computeCriticalPath

タスク配列およびその依存関係からクリティカルパス（最も長い所要時間を持つ経路）を計算します。

```typescript
function computeCriticalPath(rows: GanttRow[]): Set<string>
```

- **`rows`**: ガントチャートの全行データ配列 (`GanttRow[]`)
- **戻り値**: クリティカルパスを構成するタスクIDの `Set<string>`

### computeRowLevels

全行の親子階層のツリー深さ（レベル: 0, 1, 2...）を計算します。

```typescript
function computeRowLevels(rows: GanttRow[]): Map<string, number>
```

- **`rows`**: 行データの配列
- **戻り値**: 行IDをキー、階層深さ（ルート=0）を値とする `Map<string, number>`

### computeRowWbsCodes

親子階層構造に基づき、WBSコード（"1", "1.1", "1.2.1" など）を自動採番します。

```typescript
function computeRowWbsCodes(rows: GanttRow[]): Map<string, string>
```

- **`rows`**: 行データの配列
- **戻り値**: 行IDをキー、WBSコード文字列を値とする `Map<string, string>`

### computeChildRowIds

指定した親行の配下にある子行IDのリストを取得します。

```typescript
function computeChildRowIds(rowId: string, rows: GanttRow[], recursive?: boolean): string[]
```

- **`rowId`**: 親行のID
- **`rows`**: 行データの配列
- **`recursive`**: 再帰的に全子孫行を取得するかどうか（デフォルト: `true`。`false` の場合は直下の子行のみ）
- **戻り値**: 一致する子行IDの配列

### computeVisibleTreeRows

折りたたみ状態（`collapsed: true`）を考慮し、現在画面上に表示されるべき行のみを抽出します。

```typescript
function computeVisibleTreeRows(rows: GanttRow[]): GanttRow[]
```

- **`rows`**: 全行データ配列
- **戻り値**: 折りたたまれた親行の配下を除いた、表示対象行の配列

### computeSummaryTask

指定した子タスク配列から、最小開始日・最大終了日・期間加重平均進捗率を算出し、親行用のサマリータスクオブジェクトを生成します。

```typescript
function computeSummaryTask(childTasks: GanttTask[], parentRowId: string): GanttTask | null
```

- **`childTasks`**: 集計対象の子タスク配列
- **`parentRowId`**: 親行のID
- **戻り値**: 生成されたサマリータスク（`type: 'summary'`）。子タスクが存在しない場合は `null`

### canDropRow

行のドラッグ＆ドロップ並び替え時に、移動元行が移動先行（または自身の子孫階層）へドロップ可能かどうか（循環参照にならないか）を判定します。

```typescript
function canDropRow(sourceId: string, targetId: string, rows: GanttRow[]): boolean
```

- **`sourceId`**: ドラッグ中の行ID
- **`targetId`**: ドロップ先候補の行ID
- **`rows`**: 全行データ配列
- **戻り値**: ドロップ可能な場合は `true`、循環参照となる場合は `false`

### マルチカラムグリッド用ヘルパー (`calculateRowSummaryDates`, `normalizeGridColumns`, `reorderGridColumns`, `findAdjacentEditableCell`, `getGridCellValue`, `formatGridCellValue`, `resolveColumnEditorType`, `isGridCellEditable`, `formatGridCellEditValue`, `applyGridCellEdit`)

マルチカラムデータグリッドの各セル値の解決・フォーマット・カラム並び替え・編集可否判定・隣接編集セル検索・編集結果の反映を行うヘルパー関数群です。

```typescript
// タスク配列から最小開始日・最大終了日・カレンダー期間日数・期間（ミリ秒）・加重平均進捗率を集計
function calculateRowSummaryDates(tasks: GanttTask[]): {
  start: Date | null
  end: Date | null
  durationDays: number
  durationMs: number
  progress: number | undefined
}

// カラム定義配列にロケールおよび表示モードに応じたデフォルトタイトル・幅・配置を補完
function normalizeGridColumns(
  columns?: GanttColumn[],
  locale?: MoguchartLocale,
  isMonthMode?: boolean,
  isTimeMode?: boolean
): GanttColumn[]

// カラム定義配列内で指定カラムをターゲットカラムの左または右へ移動した新しい配列を返す
function reorderGridColumns<TRow = GanttRow, TTask = GanttTask>(
  columns: GanttColumn<TRow, TTask>[],
  sourceColumnId: string,
  targetColumnId: string,
  position: 'left' | 'right'
): GanttColumn<TRow, TTask>[]

// 現在のセルから指定方向 ('next' | 'prev' | 'down' | 'up') にある次の編集可能セルを検索
function findAdjacentEditableCell<TRow extends GanttRow = GanttRow, TTask extends GanttTask = GanttTask>(
  displayRows: TRow[],
  allRows: TRow[],
  columns: GanttColumn<TRow, TTask>[],
  currentRowId: string,
  currentColumnId: string,
  direction: GridCellNavigationDirection,
  gridEditable?: boolean
): { rowId: string; columnId: string } | null

// 指定カラム・行の生のセル値を取得
function getGridCellValue(
  column: GanttColumn,
  row: GanttRow,
  tasks: GanttTask[],
  wbsCode?: string,
  calendarOptions?: AutoScheduleOptions
): any

// セル値をカラム定義・ロケール・表示モードに応じた表示文字列へフォーマット
function formatGridCellValue(
  column: GanttColumn,
  value: any,
  row: GanttRow,
  tasks: GanttTask[],
  locale?: MoguchartLocale,
  isMonthMode?: boolean,
  isTimeMode?: boolean
): string

// カラム定義と表示モードに応じた実効インライン編集コントロール種別を取得
function resolveColumnEditorType(
  column: GanttColumn,
  isMonthMode?: boolean,
  isTimeMode?: boolean
): GanttColumnEditorType

// 指定セルがインライン編集可能かどうかを判定（サマリー行・複数タスク行・マイルストーンや task.movable / resizable / progressResizable も考慮）
function isGridCellEditable(
  column: GanttColumn,
  row: GanttRow,
  tasks: GanttTask[],
  hasChildren?: boolean,
  gridEditable?: boolean
): boolean

// インライン編集用入力コントロールの初期値文字列を生成
function formatGridCellEditValue(
  column: GanttColumn,
  value: any,
  row: GanttRow,
  tasks: GanttTask[],
  isMonthMode?: boolean,
  isTimeMode?: boolean
): string

// インライン編集で入力された新しい値を行・タスクデータに適用し、変更有無と変更前後の値を返す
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

### マイルストーン・バーラベル用ヘルパー (`isMilestoneTask`, `estimateTaskLabelWidth`)

```typescript
// 指定されたタスクがマイルストーンタスク (task.type === 'milestone') かどうかを判定
function isMilestoneTask(task?: GanttTask | null): boolean

// タスク名ラベルの推定描画幅 (px) を算出 ('auto' ラベル配置モードの判定用)
function estimateTaskLabelWidth(text: string, fontScale?: number): number
```

### 自動スケジューリング・稼働日・休日・依存関係用ヘルパー (`propagateAutoSchedule`, `countWorkingDays`, `addWorkingDays`, `normalizeDependencyLink` など)

トポロジカルソートに基づく後続タスクの自動スケジューリング計算、稼働日・休日計算、および `GanttDependency`（`string | GanttDependencyLink`）の正規化・操作を行うヘルパー関数群です。

```typescript
// 変更起点タスク（省略時は全依存タスク）からトポロジカル順で後続タスクの日程をカスケード更新
function propagateAutoSchedule(
  rows: GanttRow[],
  changedTaskIds?: Iterable<string>,
  options?: AutoScheduleOptions
): AutoScheduleResult

// 単一の先行タスク制約に基づき、後続タスクに要求される開始時刻（ミリ秒）を算出
function computeRequiredStartMs(
  predStartMs: number,
  predEndMs: number,
  succDurationMs: number,
  type?: DependencyType,
  lagMinutes?: number,
  isNonWorkingDay?: ((dayStartMs: number) => boolean) | null
): number

// 指定された期間 [start, end) に含まれる稼働日数（営業日数）を算出
function countWorkingDays(
  start: Date,
  end: Date,
  options?: AutoScheduleOptions
): number

// 開始日時から指定した稼働日数（workingDays）を進めた日時を算出
function addWorkingDays(
  start: Date,
  workingDays: number,
  options?: AutoScheduleOptions
): Date

// カレンダー描画・行背景・稼働日計算で共通利用する休日リゾルバーを生成
function createCustomHolidayResolver(
  options?: { isHoliday?: GanttHolidayChecker; nonWorkingDays?: number[] }
): {
  isHolidayDate: (date: Date) => boolean
  getHolidayMeta: (date: Date) => GanttHolidayMeta | null
  isNonWorkingDayOfWeek: (date: Date) => boolean
  hasCustomNonWorkingDays: boolean
}

// isHoliday の戻り値を正規化（休日であれば GanttHolidayMeta、休日でなければ null）
function resolveHolidayMeta(result: GanttHolidayResult): GanttHolidayMeta | null

// Date または 'YYYY-MM-DD' / 'YYYY/MM/DD' 文字列をローカルタイムゾーンの 00:00:00.000 ミリ秒に変換
function parseLocalDateToStartOfDayMs(input: Date | string | undefined | null): number | null

// calendarMode, isHoliday, nonWorkingDays から非稼働日判定関数を生成（calendarMode === 'calendar' 時は null）
function createNonWorkingDayChecker(
  calendarMode?: AutoScheduleCalendarMode,
  isHoliday?: GanttHolidayChecker,
  nonWorkingDays?: number[]
): ((dayStartMs: number) => boolean) | null

// 非稼働日を除外した実稼働期間（ミリ秒）を算出
function computeWorkingDurationMs(
  startMs: number,
  endMs: number,
  isNonWorkingDay: (dayStartMs: number) => boolean
): number

// 指定時刻が非稼働日にあたる場合、翌営業日の開始（00:00）へスナップした時刻（ミリ秒）を返す
function snapToWorkingStartMs(
  ms: number,
  isNonWorkingDay: (dayStartMs: number) => boolean
): number

// 基準時刻に対して非稼働日をスキップしながら稼働時間（正または負のミリ秒）を加算・減算
function addWorkingTimeMs(
  anchorMs: number,
  deltaMs: number,
  isNonWorkingDay: (dayStartMs: number) => boolean
): number

// 文字列または GanttDependencyLink から先行タスクIDを取得
function getDependencyTaskId(dep: GanttDependency): string

// 文字列または GanttDependencyLink を Required<GanttDependencyLink> ({ taskId, type, lag }) に正規化
function normalizeDependencyLink(dep: GanttDependency): Required<GanttDependencyLink>

// 接続元・接続先エンドポイント ('start' | 'end') と DependencyType ('FS' | 'SS' | 'FF' | 'SF') の相互変換
function endpointsToDependencyType(
  sourceEndpoint?: DependencyEndpoint | string | null,
  targetEndpoint?: DependencyEndpoint | string | null
): DependencyType
function dependencyTypeToEndpoints(type?: DependencyType): {
  sourceEndpoint: DependencyEndpoint
  targetEndpoint: DependencyEndpoint
}

// 後方互換性を保ちつつ依存関係エントリを生成（FS かつ lag=0 の場合は文字列、それ以外は GanttDependencyLink）
function createDependencyEntry(sourceTaskId: string, type?: DependencyType, lag?: number): GanttDependency
function hasDependencyTarget(dependencies: GanttDependency[] | undefined, sourceTaskId: string): boolean
function removeDependencyTarget(dependencies: GanttDependency[] | undefined, sourceTaskId: string): GanttDependency[]
```

---

## ズーム機能 (Zoom Controls & Scaling)

`option.zoom` を有効化することで、マウスホイール、キーボードショートカット、またはパブリックメソッドを通じて、ガントチャートの表示倍率（50%〜200%）をスムーズに拡大・縮小できます。

### 特徴

- **連動スケーリング**: カレンダー列幅だけでなく、行ヘッダー幅、タスクバー高さ、フォントサイズ（CSS変数 `--moguchart-font-scale`）もズーム倍率に連動して自然にスケーリングされます（`scaleElements` で個別連動制御可能）。
- **プリセットレベル**: Chromeなどのブラウザ拡大縮小と親和性の高いプリセットズーム比率（50%, 67%, 75%, 80%, 90%, 100%, 110%, 125%, 150%, 175%, 200%）を標準装備。
- **ショートカット対応**: `Ctrl/Cmd + ホイール`、`Ctrl/Cmd + + / -`、`Ctrl/Cmd + 0`（リセット）に対応。

### 設定例

```typescript
const chart = document.querySelector('gantt-chart')

chart.option = {
  // ...
  zoom: {
    enabled: true, // ズーム機能を有効化
    minPercent: 50, // 最小倍率 (50%)
    maxPercent: 200, // 最大倍率 (200%)
    initialPercent: 100, // 初期倍率 (100%)
    shortcuts: true, // Ctrl/Cmd + +, -, 0 のショートカットを有効化
    scaleElements: {
      calendar: true,   // カレンダー列幅を連動
      rowHeader: true,  // 行ヘッダー幅を連動
      barHeight: true,  // タスクバー高さを連動
      fontScale: true,  // チャート全体フォントサイズを連動
    },
  },
}
```

### パブリックメソッドとイベント

```typescript
// ズーム操作
chart.zoomIn() // 1段階拡大
chart.zoomOut() // 1段階縮小
chart.zoomToPercent(125) // 125% に設定
chart.zoomToScale(1.5) // 1.5倍 に設定
chart.resetZoom() // 100% にリセット

// ズーム変更イベントの監視
chart.addEventListener('zoom-change', (e) => {
  const { zoomPercent, zoomScale, pxPerDay } = e.detail
  console.log(`現在のズーム: ${zoomPercent}% (scale: ${zoomScale}, pxPerDay: ${pxPerDay})`)
})
```

---

## 操作履歴管理・Undo / Redo (History Management)

`option.history` により、ガントチャート上での各種ユーザー操作（タスクの移動・リサイズ、進捗率の変更、タスク削除、行の並び替え、依存関係の作成・削除）を履歴スタックとして自動記録し、いつでも取り消し (Undo) およびやり直し (Redo) が可能です。

### 設定例

```typescript
chart.option = {
  // ...
  history: {
    enabled: true, // 履歴管理を有効化 (デフォルト: true)
    maxDepth: 50, // 保持する最大履歴数 (デフォルト: 50)
    keyboard: true, // Cmd+Z, Ctrl+Z, Ctrl+Y などのショートカットを有効化 (デフォルト: true)
    onUndo: (command) => {
      console.log('Undo実行直前:', command.type)
      // return false でUndoをキャンセル可能
    },
    onRedo: (command) => {
      console.log('Redo実行直前:', command.type)
    },
  },
}
```

### パブリックメソッドとイベント

```typescript
// Undo / Redo の実行
if (chart.canUndo) {
  await chart.undo()
}

if (chart.canRedo) {
  await chart.redo()
}

// 履歴スタックの全消去
chart.clearHistory()

// 履歴状態変更イベントの監視
chart.addEventListener('history-change', (e) => {
  const { canUndo, canRedo, historyLength } = e.detail
  undoButton.disabled = !canUndo
  redoButton.disabled = !canRedo
})
```

---

## 依存関係線の対話的編集 ＆ 自動スケジューリング（Auto-Scheduling）

タスク間の依存関係（矢印接続線）は、4種類の依存関係タイプ（`FS`, `SS`, `FF`, `SF`）およびラグ期間（`lag`: 分単位）、トポロジカルカスケード自動スケジューリング、クリック・ダブルクリック・右クリックによるイベント検知、ハイライト選択、およびワンクリックまたはキーボードによる削除に対応しています。

### 設定例

```typescript
chart.option = {
  calendar: {
    start: new Date('2026-04-01'),
    end: new Date('2026-04-30'),
    pxPerDay: 40,
    calendarMode: 'weekends-holidays', // 'calendar' (デフォルト) | 'weekends' | 'weekends-holidays'
    // nonWorkingDays: [0, 6], // 非営業曜日 (デフォルト: [0, 6])
    // isHoliday: (date) => false, // 祝日・休日判定関数 (boolean または { name, color } を返却)
  },
  dependency: {
    lineStyle: 'orthogonal', // 'orthogonal' (直角折れ線) または 'curve' (曲線)
    showArrows: true,
    showConnectors: true,
    creatable: true, // コネクタからのドラッグによる依存関係作成を許可 (デフォルト: true)
    deletable: true, // 依存関係の削除を許可 (デフォルト: true)
    showDeleteButton: true, // 選択時の削除「×」ボタンを表示 (デフォルト: true)
    autoSchedule: true, // 先行タスク変更時に後続タスクを自動カスケード移動 (デフォルト: false)
    scheduleMode: 'push-only', // 'push-only' (デフォルト: 制約違反時のみ押し出し) | 'strict' (常時追従)
    respectMovable: true, // movable: 'none' | 'y' のタスクを自動移動対象から除外 (デフォルト: true)
  },
}
```

### イベントとメソッド

```typescript
// 選択イベント
chart.addEventListener('dependency-select', (e) => {
  const { selected } = e.detail
  if (selected) {
    console.log(`選択された依存関係: ${selected.sourceTaskId} -> ${selected.targetTaskId}`)
  } else {
    console.log('依存関係の選択が解除されました')
  }
})

// クリック・ダブルクリック・右クリック（contextmenu）イベント
chart.addEventListener('dependency-click', (e) => {
  const { sourceTaskId, targetTaskId, event } = e.detail
  console.log(`依存関係 (${event.type}): ${sourceTaskId} -> ${targetTaskId}`)
})

// 削除イベント
chart.addEventListener('dependency-delete', (e) => {
  const { sourceTaskId, targetTaskId } = e.detail
  console.log(`依存関係が削除されました: ${sourceTaskId} -> ${targetTaskId}`)
})

// プログラムからの依存関係削除
chart.triggerDependencyDelete('task-1', 'task-2')

// プログラムからの自動スケジューリング一括再計算
const updatedTaskIds = chart.autoSchedule()
```

---

## 期間ハイライト・イナズマ線・フロート計算の型定義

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

## v1.12.0 追加 API リファレンス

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

### Sticky ラベル (`option.bar.stickyLabel` / `task.stickyLabel`)

- `option.bar.stickyLabel?: boolean`（デフォルト: `false`）
- `task.stickyLabel?: boolean`（タスク個別上書き）

### ナビゲーション・ビューポート・ツールチップ制御メソッド

- `chart.scrollToDate(date: Date, options?: ScrollToDateOptions): void`
- `chart.scrollToToday(options?: ScrollToDateOptions): void`
- `chart.scrollToRow(rowId: string, options?: ScrollToRowOptions): boolean`
- `chart.expandToRow(rowId: string, options?: ExpandToRowOptions): boolean`
- `chart.getViewportState(): GanttViewportState`
- `chart.hideTooltip(): void`

### カスタムレンダリング第2引数コンテキスト & エディタ拡張

- `customRendering.barContent(task, context?: BarContentRenderContext)`
- `customRendering.tooltip(task, context?: TooltipRenderContext)`
- `customRendering.rowHeaderContent(row, context?: RowHeaderRenderContext)`
- `GanttCellEditorContext.onChange?: (currentValue: any) => void` / `theme?: 'light' | 'dark'`
- 組み込みグリッドエディタ: `GanttColumn.editor = 'multiselect'`

### Shadow DOM `::part()` 公開パーツ一覧

`scroll-container`, `calendar`, `calendar-header`, `calendar-cell`, `row`, `row-header`, `grid-cell`, `grid-footer`, `bar`, `bar-label`, `progress-bar`, `baseline-bar`, `float-bar`, `deadline-marker`, `milestone`, `marker`, `time-range`, `tooltip`, `drag-overlay`, `minimap`, `dependency-svg`, `progress-line-svg`

### 純粋計算サブパスエクスポート & DST 日付ユーティリティ

- サブパスインポート: `import { computeScheduleFloats, diffCalendarDays } from '@mogura/moguchart-core/utils'`
- `diffCalendarDays(start: Date, end: Date): number`
- `diffExactCalendarDays(start: Date, end: Date): number`
- `addCalendarDays(date: Date, days: number): Date`
- 単一ソースイベントマップ: `GanttChartEventMap`, `GANTT_CHART_EVENT_NAMES`
- 共通拡張フィールド: `GanttTask.meta`, `GanttRow.meta`, `GanttMarker.meta`
- 操作履歴ロケール辞書: `MoguchartLocale.history`, `getHistoryLocale(locale)`
