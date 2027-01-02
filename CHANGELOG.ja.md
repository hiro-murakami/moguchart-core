# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.12.0] - 2027-01-02

### Added

- **ツールチップ基盤の抜本強化 (`option.tooltip`) ＆ 祝日ツールチップ**:
  - `GanttChartOptionTooltip`（`enabled`, `delay`, `position: 'bar-center' | 'cursor'`, `interactive: boolean | ((task) => boolean)`, `hideDelay`, `viewportMargin`, `showHolidayTooltip`）を追加（既存の `option.showTooltip` / `option.tooltipDelay` と 100% 後方互換）。
  - `position: 'cursor'` による再描画レスなカーソル X 座標追従＋ビューポート幅クランプ（`ResizeObserver` 連動）、透明ホバーブリッジ付きインタラクティブツールチップ、カレンダー日セルホバー時の `isHoliday` 祝日名標準表示、および `chart.hideTooltip()` 公開 API を実装。
- **長期間タスクバーの Sticky ラベル追従 (`option.bar.stickyLabel` / `task.stickyLabel`)**:
  - 横長バーをスクロールしてもバー内タスク名が可視領域の左端（`--moguchart-row-header-width` 連動）に滑らかに追従するオプトイン機能を追加（PNG/PDF エクスポート時は通常配置へ自動復帰）。
- **ナビゲーション＆ビューポート公開 API の充実**:
  - `scrollToDate()`, `scrollToToday()`, `scrollToRow()`, `expandToRow()`, `getViewportState()` を `GanttChartElement`（`ViewportController` へ分離）に追加し、`@mogura/moguchart-vue` でも `hideTooltip()`, `clearTooltip()`, `getDateX()`, `getScrollContainer()` と併せて公開。
- **DX・カスタマイズ性・組み込み `multiselect` エディタ・純粋サブパス出力**:
  - 主要要素へ Shadow DOM **`::part()`** 属性（`scroll-container`, `calendar`, `calendar-header`, `calendar-cell`, `row`, `row-header`, `grid-cell`, `grid-footer`, `bar`, `bar-label`, `progress-bar`, `baseline-bar`, `float-bar`, `deadline-marker`, `milestone`, `marker`, `time-range`, `tooltip`, `drag-overlay`, `minimap`, `dependency-svg`, `progress-line-svg`）および `exportparts` を公開。
  - `customRendering.barContent` / `tooltip` / `rowHeaderContent` に第2引数コンテキスト（`isExporting`, `theme`, `option`, `row`, `width`, `level`, `wbsCode`）を渡すよう拡張。
  - `GanttCellEditorContext` に `onChange` / `theme` を追加し、検索フィルタ＋チップ表示対応の組み込みグリッドエディタ **`editor: 'multiselect'`** を実装。
  - 単一ソースの `GanttChartEventMap` / `GANTT_CHART_EVENT_NAMES` と型付き `addEventListener` / `removeEventListener`、タスク・行・マーカー共通の `meta?: Record<string, unknown>`、および DOM 副作用なしの純粋計算サブパスエクスポート **`@mogura/moguchart-core/utils`**（gzip 約 26KB）を追加。
  - 全 Undo/Redo 操作履歴コマンド説明を `MoguchartLocale.history` 辞書で完全多言語化（日本語・英語）。
  - 夏時間（DST）切替日を跨いでも日差・座標がズレないカレンダー日付計算ユーティリティ（`diffCalendarDays`, `diffExactCalendarDays`, `addCalendarDays`）を導入・適用。
- **エクスポート系プラグインの最新機能パリティ追従**:
  - **`@mogura/moguchart-plugin-excel`**: 標準キー（`workingDays`, `deadline`, `totalFloat`, `freeFloat`, `baselineStart`, `baselineEnd`）、`respectFilter`、`respectCollapsed`、カスタム `nonWorkingDays` 継承、祝日カスタム色、および `showTimeRanges` に対応（`ja`/`en`/`zh` 辞書拡充）。
  - **`@mogura/moguchart-plugin-export`**: A4/A3/Letter 複数ページタイル PDF 出力（`pageSize`, `orientation`, `repeatCalendarHeader`, `repeatRowHeader`, `margin`）、`computePdfTileLayout()`、および巨大 Canvas 向け安全スケールガード `resolveSafeExportScale()` を追加。
- **キーボード操作の拡充**:
  - `Ctrl/Cmd + + / -` ズームショートカット、`Alt + Shift + ArrowLeft / ArrowRight` によるタスク期間リサイズ（制約・自動スケジュール・Undo/Redo 対応）、およびグリッドセルの `Home` / `End` / `PageUp` / `PageDown` 移動を追加。

### Changed

- **肥大コンポーネントの責務分離 ＆ ラッパー整合性テスト自動化**:
  - Static CSS モジュール（`gantt-bar-styles.ts`, `gantt-row-styles.ts`, `gantt-calendar-styles.ts`）、`gantt-row-editor.ts`、および `ViewportController` を切り出して保守性を向上（100% 後方互換）。
  - `core` / `react` / `vue` 間の全46公開イベント 1:1 整合性テストを追加。

### Fixed

- **エクスポートプラグインの CORS 有効化・Shadow DOM 内画像ロード待機・Blob URL による PNG ダウンロード (`@mogura/moguchart-plugin-export`)**: `html2canvas` 実行時に `useCORS: true` を有効化し、キャプチャ前に子 Lit 要素の描画完了およびネストされた Shadow DOM 内全 `<img>` 要素のロード・デコード完了を待機するよう修正。また、大規模 PNG でも安定してダウンロードできるよう Blob URL 経由のダウンロード処理へ変更。
- **キーボードタスク移動の Undo/Redo 未記録不具合を修正**: `KeyboardController` の `Shift + 矢印` 移動を `applyRowsChangeWithCommand()` 経由へ変更し、履歴コマンドとして確実に記録されるよう修正。
- **アンマウント時のリスナー／タイマー／ポップオーバー安全性強化**: ドラッグ・リサイズ・セル編集の途中で要素が DOM から切り離された際（`disconnectedCallback`）に `window` リスナー・オートスクロールタイマー・フローティングポップオーバーが確実に解放されるよう修正。

---

## [1.11.0] - 2026-12-29

### Added

- **期間ハイライト帯 (`calendar.timeRanges`)**:
  - スプリント期間・結合テスト期間・リリースフリーズなどをタイムライン全体で強調表示できる `calendar.timeRanges` を追加（ヘッダー／本文上部ラベル、塗りつぶし／斜線ハッチング背景パターン、境界線スタイル、ミニマップ表示、クリックイベントに対応）
  - `resolveVisibleTimeRanges`、`getTimeRangePatternCss`、`ResolvedTimeRange` を公開エクスポート
- **イナズマ線（進捗線）(`option.progressLine`)**:
  - 稼働日計算、WBS 折りたたみ親行の集計、マルチシリーズ対応、仮想スクロール対応 SVG オーバーレイ、ツールチップ、レポート API を備えた進捗線オーバーレイ（`gantt-chart-progress-line-svg`）を追加
  - `calculateTaskProgressVariance`、`resolveProgressLineSeriesList`、`computeProgressLine`、`computeAllProgressLines` および関連型を公開エクスポート
- **CPM スケジュールフロート／余裕日数計算・可視化 (`option.float`)**:
  - トータルフロート（全余裕）およびフリーフロート（自由余裕）の計算・バー右側表示、マルチカラムグリッド組み込み列（`totalFloat` / `freeFloat`）、タスクツールチップ表示、および `getTaskFloats` / `getTaskFloat` API を追加
  - `computeScheduleFloats`、`computeAllowedFinishMs`、`ComputeScheduleFloatsOptions` を公開エクスポート
- **React / Vue ラッパー・デモ・テスト・ドキュメント更新**:
  - `@mogura/moguchart-react` および `@mogura/moguchart-vue` で新オプション・イベント・公開 API をサポート
  - デモ UI、単体／パフォーマンステスト（`float.test.ts`, `progress-line.test.ts`, `time-ranges.test.ts`, `performance.test.ts`）、README、および API ドキュメントを更新

### Fixed

- **期間ハイライトラベルの重なり解消と進捗線ポイントのアクセシビリティ改善**:
  - 期間ハイライトのヘッダーリボンをカレンダーヘッダー上部へ移動し、不透明なティント背景を適用して日付数字との重なりを解消
  - 本文上部の期間ハイライトラベルをタスクバー／サマリーバーより前面の専用 z-index レイヤーで描画するよう修正
  - 進捗線の頂点マーカーに `role="button"`、`tabindex="0"`、`aria-label`、およびキーボード操作対応を追加

---

## [1.10.1] - 2026-12-20

### Changed

- **コア描画・インタラクション・アルゴリズムの包括的なパフォーマンス最適化 (`@mogura/moguchart-core`)**:
  - `displayRows`、フィルタ結果、グリッド列レイアウト、WBS メタデータ、フッター集計、クリティカルパス、および行レイアウトをメモ化し、`gantt-row` へのプロパティ伝播を局所化
  - 自動サマリー計算を循環参照ガード付きの `O(N)` ボトムアップ DFS に最適化
  - 依存関係 SVG ラインをビューポート単位で仮想化し、パスジオメトリのキャッシュ・クリティカルパス集合の再利用・SVG ポインター／マウスイベントの委譲を実装
  - ミニマップのビューポートおよびグリッド横スクロールを DOM 経由で直接同期し、チャート全体の再描画や Canvas 再描画を回避
  - 行背景セルと月次グリッド線をモジュールレベルの LRU キャッシュで全行共有し、動的テーマルールを静的スタイルとメモ化 CSS 変数へ移行
  - カーソルライン移動、タスクのドラッグ／リサイズ／進捗／期限編集、マーキー選択、非表示ツールチップ更新、プラグインフック実行時の不要な再描画・リフローを排除
  - コアアルゴリズム（シュワルツ変換による階層ソート、`O(depth)` の `canDropRow`、`O(N)` の子孫フィルタ・ツリー階層メモ化、二分探索による行検索、非稼働日判定のメモ化、算術的な月内日数計算）を高速化
  - パフォーマンス回帰テストおよびキャッシュ無効化テスト（`performance.test.ts`）を大幅に拡充

### Fixed

- **タスク進捗ハンドルノブとリサイズハンドルの重なりを解消 (`gantt-bar`)**:
  - 進捗率 0% / 100% 付近で左右のリサイズハンドルと干渉しないよう、進捗ハンドルノブをタスクバーの下側（下部余白が不足する場合は上側へ自動反転）にオフセット配置し、リサイズハンドルホバー時のノブ減光および非ドラッグ時の端ライン非表示を追加

---

## [1.10.0] - 2026-11-21

### Added

- **WBS 階層維持フィルタリング・検索エンジン (`option.filter` / `setFilter` / `filter-change`)**:
  - 行名・タスク名・WBS コード・可視グリッド列・追加指定フィールドに対する部分一致テキスト検索 (`query` / `fields`)、進捗・遅延ステータス (`status: 'all' | 'incomplete' | 'completed' | 'overdue' | 'inProgress'`)、タスク種別 (`taskTypes: Array<'task' | 'milestone' | 'summary'>`)、対象期間重複 (`dateRange`)、およびカスタム述語関数 (`predicate`) を組み合わせ可能な `GanttFilterConfig` (`option.filter`) を追加
  - 非一致行の表示制御として、一致行の WBS 祖先行を維持（折りたたみ親行の自動一時展開 `autoExpandMatches` 対応）しつつ非一致行を隠す `'hide'` モードと、全行を表示したまま非一致行・タスクを減光表示（`_isFilteredOut: true`）する `'dim'` モード、および一致した親行配下の子孫行を含める `includeDescendantsOfMatchedParent` オプションをサポート
  - パブリックメソッド `chart.setFilter(filter)`, `chart.clearFilter()`, `chart.getFilter()`, `chart.getFilterResult()`（および `@mogura/moguchart-vue` の `GanttChartPublicApi`）と、カスタムイベント `filter-change`（`FilterChangeEventDetail`、`@mogura/moguchart-react` の `onFilterChange`、`@mogura/moguchart-vue` の `@filter-change`）を追加
  - 純粋評価ユーティリティ `evaluateRowFilter`, `isFilterConfigActive` および関連型定義を公開エクスポート
- **マルチカラムデータグリッド：左固定（ピン留め）カラム (`GanttColumn.pinned`) ＆ Excel ウィンドウ枠固定連動**:
  - `GanttColumn.pinned?: 'left' | boolean` を追加し、グリッド横スクロール時も指定カラム（WBS やタスク名など）を左端へスティッキー固定表示できる 2 ペイン分割描画に対応（カラムドラッグ並び替え時は固定ペインとスクロールペイン間の境界越えを自動抑止）
  - カラム分割・判定ユーティリティ `isGridColumnPinned`, `partitionGridColumns`（`PartitionedGridColumns`）を公開エクスポート
  - `@mogura/moguchart-plugin-excel`: `ExcelExportColumn.pinned?: 'left' | boolean` および `ExportExcelOptions.frozenColumns?: number` を追加し、未指定時は `chart.option.grid.columns` のピン留め列設定を自動検出して Excel シートのウィンドウ枠固定列数（`xSplit`）へ反映するよう拡張
- **組み込み依存関係編集ポップオーバー・線上編集ボタン ＆ 依存関係更新 API (`option.dependency` / `dependency-edit` / `dependency-update`)**:
  - 依存関係線のダブルクリック（または `editPopoverTrigger: 'click'`）や選択時の線上編集（鉛筆）ボタンクリックから、依存関係種別（`FS` / `SS` / `FF` / `SF`）およびラグ／リード期間（スナップ粒度・月表示に応じた単位自動切替）をその場で変更・削除できる組み込みポップオーバー機能を追加（`enableEditPopover?: boolean`、デフォルト: `true`、`showEditButton?: boolean`）
  - `enableEditPopover: false` と `showEditButton: true` の組み合わせ（またはキャンセル可能な `dependency-edit` イベントでの `preventDefault()`）により、組み込みポップオーバーを表示せずホストアプリ独自の編集ダイアログを開く連携に対応
  - パブリックメソッド `chart.updateDependency(sourceTaskId, targetTaskId, updates)`（Undo / Redo コマンド `'dependency-update'` 記録および自動スケジューリング連動対応）、`chart.openDependencyEditPopover(sourceTaskId, targetTaskId)`、`chart.closeDependencyEditPopover()` を追加（`@mogura/moguchart-vue` の `GanttChartPublicApi` にも公開、併せて `clearSelection` / `clearDependencySelection` も追加公開）
  - カスタムイベント `dependency-edit` (`DependencyEditEventDetail`) および `dependency-update` (`DependencyUpdateEventDetail`) を `GanttChartElement`、`@mogura/moguchart-react`（`onDependencyEdit`, `onDependencyUpdate`）、`@mogura/moguchart-vue`（`@dependency-edit`, `@dependency-update`）に追加し、プラグインフック `beforeDependencyUpdate` / `afterDependencyUpdate` およびロケール辞書 `dependencyPopover` を追加
- **タイムライン上でのインタラクティブな新規タスク作成 (`option.taskCreation` / `task-create`)**:
  - タイムライン空白領域での `Alt(Option) + ドラッグ`（リアルタイムゴーストプレビュー＆グリッドスナップ対応）またはダブルクリックにより直接新規タスクを作成できる `option.taskCreation?: boolean | GanttChartOptionTaskCreation`（`enabled`, `trigger: 'alt-drag-or-dblclick' | 'alt-drag' | 'dblclick' | 'drag'`, `defaultDurationMinutes`, `defaultTaskName`, `defaultBarColor`, `allowOnSummaryRow`, `createTask` ファクトリ）を追加
  - Undo / Redo 操作履歴（コマンド種別 `'task-create'`）、カスタムイベント `task-create`（`TaskCreateEventDetail`、React `onTaskCreate`、Vue `@task-create`）、キャンセル可能なプラグインライフサイクルフック `beforeTaskCreate` / `afterTaskCreate`、設定解決ヘルパー `resolveTaskCreationConfig`、およびロケール辞書 `taskCreation` を追加
- **セマンティック・ズーム（連続ズームによる時間軸粒度の自動シームレス切替: `option.zoom.semanticScale`）**:
  - `option.zoom.semanticScale?: boolean | GanttSemanticZoomConfig` を追加し、ホイールズーム・ピンチズーム・ショートカット・メソッド操作による拡大縮小に応じて `Month ⇄ Week ⇄ Day ⇄ Hour` の表示スケールおよびスナップ間隔（`autoSnapDuration`）をアンカー日時を維持したまま連続的に自動切替する機能を実装
  - `ZoomChangeEventDetail.semanticScale`、`chart.activeSemanticScale` / `chart.effectiveSnapDuration` ゲッター、およびヘルパー関数・定数（`DAYS_PER_MONTH`, `DEFAULT_SEMANTIC_SCALES`, `resolveSemanticZoomConfig`, `resolveSemanticScale`）を公開エクスポート
- **WAI-ARIA アクセシビリティ対応 (`treegrid` ロール・属性・多言語ラベル)**:
  - `gantt-chart` ホスト（`role="treegrid"`, `aria-multiselectable`, `aria-label`, `aria-rowcount`, `aria-colcount`）、`gantt-calendar` 列ヘッダー（`role="columnheader"`, `aria-colindex`, `aria-sort`）、`gantt-row`（`role="row"`, `aria-rowindex`, `aria-level`, `aria-expanded`, `aria-selected`、ツリートグルボタンおよび `role="gridcell"`）、および `gantt-bar`（`role="button"`, `aria-label`、進捗バー `role="progressbar"` / `aria-valuenow`）に標準 WAI-ARIA 属性を実装し、`MoguchartLocale.aria`（`jaLocale` / `enLocale`）を追加

### Changed

- **外部ランタイム依存の完全排除（`lit` ピア依存のみのゼロ依存化）**:
  - `@mogura/moguchart-core` から `dayjs` および `lodash-es` の外部依存を削除し、軽量なネイティブ日時処理・フォーマット関数および `throttle` 実装へ置き換えることでバンドルサイズと依存ツリーを軽量化

### Fixed

- **Node16 / NodeNext モジュール解決における ESM 相対パス拡張子の厳密化 (Fixes #2)**:
  - 全公開パッケージ（`core`, `plugin-export`, `plugin-excel`, `react`, `vue`）の相対 `import` / `export` 指定子に明示的な `.js` 拡張子を付与し、`tsconfig.build.json` を `module: "NodeNext"` / `moduleResolution: "NodeNext"` に更新することで、利用側 TypeScript プロジェクトが `node16` / `nodenext` 環境であっても型定義（`.d.ts`）エラーが発生しないよう修正
- **チャート操作・セル編集フォーカス時の外側ページスクロール抑止 (`preventScroll: true`)**:
  - チャートクリック時（`pointerdown`）、コマンド適用時（`applyRowsChangeWithCommand`）、およびグリッドのインライン／カスタムセルエディタ起動時のフォーカス処理に `focus({ preventScroll: true })` を適用し、ページ内に埋め込まれたガントチャート操作時に親ページ全体が意図せずスクロールジャンプする問題を修正

---

## [1.9.0] - 2026-11-14

### Added

- **タスクのデッドライン（期限マーカー）＆ ドラッグ変更 ＆ スケジュール制約 (`task.deadline`, `task.constraintType`, `task.constraintDate`)**:
  - **デッドライン（期限マーカー）の描画・ドラッグ変更 ＆ 期限超過ハイライト (`option.deadline` / `task.deadline`)**:
    - `GanttTask.deadline?: Date` を追加し、タイムライン上に期限日を示す縦型ブラケット／矢印マーカー（`⇥`、`.deadline-marker`）およびタスクバー終端からの破線コネクタ（`.deadline-connector`）を描画（サマリータスクは対象外）
    - タスク終了日が期限を超過している場合（`task.end > task.deadline`）、タスクバーに超過ハイライト（`.task-overdue`）および超過日数バッジ（`+Xd`、`.deadline-overdue-badge`）を自動表示
    - **デッドラインマーカーのドラッグ＆ドロップ変更**: タイムライン上のデッドラインマーカーを直接左右にドラッグして期限日時を変更できる機能を追加（`option.deadline.editable?: boolean`、デフォルト: `true`、`readOnly` 時は無効）。変更確定時にカスタムイベント `task-deadline-change`（`TaskDeadlineChangeEventDetail`、`@mogura/moguchart-react` の `onTaskDeadlineChange`、`@mogura/moguchart-vue` の `@task-deadline-change`）を発火し、Undo / Redo 操作履歴（コマンド種別 `'task-deadline'`）にも対応
    - `option.deadline?: GanttChartOptionDeadline`（`enabled`, `color`, `overdueColor`, `highlightOverdue`, `showConnector`, `showOverdueBadge`, `showTooltip`, `editable`）による表示・編集制御に対応
    - 期限判定・超過／残日数計算ユーティリティ関数 `calculateTaskDeadline(task)` を公開エクスポート
    - 標準ツールチップ（`tooltip-controller.ts`）および多言語辞書（`jaLocale` / `enLocale`）にデッドライン・超過日数・残日数の表示を追加
  - **スケジュール制約（`SNET` / `FNLT`）の自動スケジューリング統合 ＆ ドラッグ可能範囲ガイド・境界クランプ (`task.constraintType` / `task.constraintDate` / `option.constraint`)**:
    - `TaskConstraintType = 'SNET' | 'FNLT'`（`SNET`: 指定日以降に開始 / Start No Earlier Than、`FNLT`: 指定日までに終了 / Finish No Later Than）および `task.constraintDate?: Date` を `GanttTask` に追加
    - `propagateAutoSchedule` において先行タスクの依存関係計算と併せてタスク自身の `SNET` / `FNLT` 制約（カレンダー通りおよび営業日ベース双方）を評価・適用し、後続タスクへカスケード伝播するよう拡張
    - **移動可能範囲ドラッグガイド（シェード・境界ライン・ラベルバッジ）＆ 自動クランプ**: `SNET` / `FNLT` が設定されたタスクをドラッグ移動・左右リサイズ（および複数タスク一括移動）した際、移動不可領域の斜線シェード・破線境界ライン・ビューポート追従ラベルバッジを表示し、違反領域へ入った際に赤色警告表示へ切り替え、ドロップ確定時（および `Shift+矢印キー` 移動時）に `autoSchedule` が無効の場合でも自動的に制約境界内へクランプする機能を標準搭載（`option.constraint?: GanttChartOptionConstraint`: `enabled`, `showDragGuide`, `clampOnDrop`, `showTooltip`）
    - 制約判定・クランプ計算ユーティリティ（`extractTaskConstraint`, `formatConstraintDateLabel`, `buildConstraintBadgeText`, `resolveEffectiveSnetDate`, `clampMovedTaskDates`, `clampResizedTaskDates`）を公開エクスポートし、標準ツールチップおよび多言語辞書（`jaLocale` / `enLocale`）に対応
  - **マルチカラムデータグリッド標準組み込みカラム `'deadline'`（期限）**:
    - `GanttBuiltinColumnId` に `'deadline'`（見出し: `期限` / `Deadline`）を追加。日・月・時間粒度に応じた日付フォーマット表示、超過時の赤字強調表示、ソート、フッター集計（最大期限日）、TSV コピー＆ペースト、およびダブルクリックによるインライン日付編集（空欄確定による期限クリア含む）に対応
- **マルチカラムデータグリッドの拡充：階層対応ソート・固定集計フッター行・セル範囲選択 ＆ TSV コピー＆ペースト**:
  - **カラムヘッダークリックによる階層対応ソート (`option.grid.sortable` / `sortState` / `column-sort`)**:
    - カラムヘッダーをクリックすることで `昇順 (▲)` → `降順 (▼)` → `ソート解除` を切り替え、WBS の親子階層構造を維持したまま同一親配下の兄弟行同士を並び替える階層ソート機能を追加（`wbs` カラムは自然順数値ソート `compareWbsCodes` に対応）
    - グリッド全体の有効・無効切り替え `option.grid.sortable?: boolean`（デフォルト: `true`）、初期／外部制御ソート状態 `option.grid.sortState?: GridSortState | null`、カラム個別の `GanttColumn.sortable?: boolean`（デフォルト: `true`）およびカスタム比較関数 `GanttColumn.comparator` を追加
    - パブリックメソッド `chart.sortByColumn(columnId, direction?)`、`chart.getSortState()`（および `@mogura/moguchart-vue` の `GanttChartPublicApi`）と、カスタムイベント `column-sort`（`ColumnSortEventDetail`、React `onColumnSort`、Vue `@column-sort`）を追加
    - ソート用ユーティリティ関数 `compareWbsCodes`, `compareGridRowValues`, `sortGridRowsHierarchically` を公開エクスポート
  - **固定集計フッター行 (`option.grid.showFooter` / `footerLabel`)**:
    - `option.grid.showFooter: true` を指定することで、グリッド最下部にスティッキー固定の集計フッター行（`.grid-footer`）を表示する機能を追加（総タスク数・最古開始日・最新終了日・合計期間・合計稼働日・平均進捗率・最大期限日を自動集計）
    - カラム単位のカスタム集計・描画プロパティ `footerValueGetter`, `footerFormatter`, `renderFooterCell` を `GanttColumn` に追加し、集計ユーティリティ `calculateGridFooterSummary`, `getGridFooterCellValue`, `formatGridFooterCellValue` を公開エクスポート
  - **スプレッドシート風セル選択・範囲選択 ＆ クリップボード TSV コピー＆ペースト (`option.grid.cellSelection`)**:
    - セルのクリック選択、`Shift + クリック` やドラッグによる矩形範囲選択、矢印キー（および `Shift + 矢印キー`）による選択移動・範囲拡張、`Enter` / `F2` による選択セルのインライン編集開始、`Escape` による選択解除に対応（`option.grid.cellSelection?: boolean`、デフォルト: `true`）
    - `Ctrl+C` / `Cmd+C` による選択セル範囲の TSV クリップボードコピー、および `Ctrl+V` / `Cmd+V` による Excel / Google スプレッドシート等からの一括 TSV ペースト（複数セルの編集を1回の Undo / Redo コマンドとして記録）に対応
    - パブリックメソッド `chart.selectGridCells(range)`, `chart.getSelectedGridCells()`, `chart.moveGridCellSelection(dRow, dCol, extendRange, wrapRow?)`, `chart.copySelectedCellsToTsv()`, `chart.pasteTsvToCells(tsv, targetRowId?, targetColumnId?)`（および `@mogura/moguchart-vue` の `GanttChartPublicApi`）を追加
    - カスタムイベント `cell-selection-change` (`CellSelectionChangeEventDetail`)、`cell-copy` (`CellCopyEventDetail`)、`cell-paste` (`CellPasteEventDetail`) を `GanttChartElement`、`@mogura/moguchart-react`（`onCellSelectionChange`, `onCellCopy`, `onCellPaste`）、および `@mogura/moguchart-vue`（`@cell-selection-change`, `@cell-copy`, `@cell-paste`）に追加
    - 範囲解決・TSV 変換ユーティリティ `resolveGridCellRange`, `formatGridRangeToTsv`, `parseTsvString` を公開エクスポート
- **セキュリティ強化 ＆ 防御的バリデーション**:
  - 動的 CSS プロパティ値およびインライン `style` 文字列から CSS インジェクションや外部参照（`url(...)` 等）を除去する `sanitizeCssValue`, `sanitizeInlineStyle` を導入・公開エクスポートし、タスクバー・マーカー・カスタム休日色・グリッドセルのスタイル描画に適用
  - カレンダー描画の最大日数上限 `MAX_CALENDAR_DAYS`（`36525`日）を追加し、極端な日付範囲指定によるメモリ枯渇・タブフリーズを防止
  - グリッドの `field` ドットパス解決・更新時のプロトタイプ汚染防止ガード（`isUnsafePropertyKey`）および TSV コピー時のスプレッドシート数式インジェクション無害化（`sanitizeSpreadsheetFormula`）を追加
  - `@mogura/moguchart-plugin-excel`: 文字列セルの先頭数式トリガー文字（`=`, `+`, `-`, `@`）を無害化するオプション `sanitizeFormulas?: boolean`（デフォルト: `true`、`sanitizeExcelFormulaString`）および最大タイムライン列数上限 `MAX_EXCEL_TIMELINE_COLUMNS`（`16000`列）を追加

### Fixed

- **ドラッグ＆ドロップ操作時のテキスト選択・ネイティブドラッグ誤発火の防止**:
  - `GanttBar` および `GanttRow` コンポーネントに `user-select: none` を設定し、タスクバー内部でのブラウザ標準 HTML5 `dragstart` 抑止およびダブルクリック時のテキスト選択解除を実装
  - `RowReorderController` において行並び替えドラッグ中以外のネイティブテキストドラッグイベントを無視するよう改善
- **タスクバー内部ラベルの文字色継承とシャドウ調整**:
  - タスクバーのラベルスタイルにおいて文字色の継承（`color: inherit !important`）を確実にし、不要なテキストシャドウ指定を整理して視認性を改善
- **依存パッケージのセキュリティ更新**:
  - `pnpm-workspace.yaml` のオーバーライド（`uuid`, `glob`, `minimatch`）およびリリースワークフローを更新

---

## [1.8.0] - 2026-11-07

### Added

- **マルチカラムデータグリッド：カラム（列）のドラッグ＆ドロップ並び替え (`option.grid.reorderable` / `column-reorder`)**:
  - グリッドのカラムヘッダーをドラッグ＆ドロップして列の表示順序を自由に入れ替えられる機能を追加
  - グリッド全体の有効・無効切り替え `option.grid.reorderable?: boolean`（デフォルト: `true`）およびカラム個別の並び替え可否 `GanttColumn.reorderable?: boolean`（デフォルト: `true`）を追加
  - ドラッグ中にドロップ先の左右位置を示す青い縦ラインインジケーター（`.drop-target-left` / `.drop-target-right`）をカレンダーヘッダーおよび各行のグリッドセルに連動表示
  - 並び替え確定時に発火するカスタムイベント `column-reorder`（`ColumnReorderEventDetail`: `{ columnId, targetColumnId, position, columns, columnIds }`）を `GanttChartElement`、`@mogura/moguchart-react`（`onColumnReorder`）、および `@mogura/moguchart-vue`（`@column-reorder`）に追加
  - カラム配列を並び替える純粋ユーティリティ関数 `reorderGridColumns(columns, sourceColumnId, targetColumnId, position)` を公開エクスポート
- **マルチカラムデータグリッド：連続セル編集ナビゲーション (`Tab` / `Shift+Tab` / `Enter` / `Shift+Enter` ＆ `navigateCellEdit`)**:
  - インラインセル編集中にキーボード操作で編集を確定しつつ隣接する編集可能セルへ連続移動できるスプレッドシート風のナビゲーション機能を追加:
    - `Tab` (`'next'`): 現在の編集を確定し、右側の次の編集可能セルへ移動（行末では次の行の先頭編集可能セルへ折り返し）
    - `Shift + Tab` (`'prev'`): 現在の編集を確定し、左側の前の編集可能セルへ移動（行頭では前の行の末尾編集可能セルへ折り返し）
    - `Enter` (`'down'`): 現在の編集を確定し、同じカラムの下の編集可能行へ移動
    - `Shift + Enter` (`'up'`): 現在の編集を確定し、同じカラムの上の編集可能行へ移動
  - 移動時は読み取り専用セル（`wbs` 列、サマリー行や複数タスク行の集計セル、マイルストーン行の期間・稼働日・進捗、または `editable: false` のセル）を自動的にスキップし、移動先セルが表示領域外（または仮想スクロールの未描画領域）にある場合はグリッド横スクロールおよびチャート縦スクロールを自動調整してインライン編集を開始
  - プログラムから隣接セルへ移動して編集を開始するパブリックメソッド `chart.navigateCellEdit(fromRowId, fromColumnId, direction)`（および `@mogura/moguchart-vue` の `GanttChartPublicApi.navigateCellEdit`）を追加
  - `chart.commitCellEdit(overrideValue?, navigationDirection?)` およびカスタムエディタ用の `GanttCellEditorContext.commit(newValue, navigationDirection?)` を拡張し、確定と同時に指定方向（`GridCellNavigationDirection`: `'next' | 'prev' | 'down' | 'up'`）へ移動する指定に対応
  - 隣接する編集可能セルを検索するユーティリティ関数 `findAdjacentEditableCell(displayRows, allRows, columns, currentRowId, currentColumnId, direction, gridEditable?)` を公開エクスポート
- **X軸（タイムライン横方向）仮想スクロール ＆ スパース背景レンダリング (`option.calendar.virtualScrollX`)**:
  - 長期間（数年規模）のタイムラインでも高速な描画を維持する横方向の仮想スクロールオプション `option.calendar.virtualScrollX?: boolean`（デフォルト: `true`）を追加
  - 可視範囲（＋オーバースキャン領域）外のカレンダーヘッダーセル（四半期・年月・週・日・時間）、行背景セル、タスクバー、マーカー、および縦線マイルストーンの DOM 生成を自動的にカリング（画像・PDFエクスポート実行時 `isExporting: true` は自動的に全期間を描画）
  - `GanttRowBackgroundElement` にスパース（疎）描画モードを導入し、標準表示時は着色が必要なセル（週末・祝日・カスタム非営業曜日）のみを絶対配置で描画することで DOM ノード数を大幅に削減
- **四半期（Q1〜Q4）カレンダーヘッダー ＆ 会計年度設定**:
  - カレンダー最上段に四半期（Q1〜Q4）ヘッダーを表示するオプションを追加:
    - `option.calendar.showQuarters?: boolean`（デフォルト: `false`）
    - `option.calendar.quarterStartMonth?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12`（会計年度の開始月。`1`=暦年、`4`=4月始まり日本年度、`10`=10月始まり米国年度など、デフォルト: `1`）
    - `option.calendar.quarterFormat?: (quarter: 1 | 2 | 3 | 4, fiscalYear: number, startDate: Date) => string`（カスタムラベルフォーマット関数）
    - `option.calendar.quarterTextAlign?: 'left' | 'center' | 'right'`（デフォルト: `'center'`）
  - `option.customRendering.calendarQuarterContent?: (context: CalendarQuarterCellContext) => string | unknown` による四半期セルのカスタムレンダリングに対応
- **ドラッグ時の端オートスクロール ＆ カレンダー表示期間の自動拡張 (`autoScrollOnDrag` / `autoExtend` / `calendar-range-change`)**:
  - `option.calendar.autoScrollOnDrag?: boolean`（デフォルト: `true`）：タスクバーの移動・期間リサイズ・依存関係コネクタのドラッグ中にビューポート端へ近づいた際、タイムラインを自動的に連続スクロール
  - `option.calendar.autoExtend?: boolean | GanttCalendarAutoExtendOption`（デフォルト: `false`）：タスクをカレンダー期間の左右端へドラッグ／ドロップ（またはグリッドから日付編集）した際に、`option.calendar.start` / `option.calendar.end` を自動的に拡張（過去方向への拡張時はスクロール位置を自動補正）
  - カレンダー期間が自動拡張された際に発火するカスタムイベント `calendar-range-change`（`CalendarRangeChangeEventDetail`: `{ start, end, previousStart, previousEnd, direction }`）を `GanttChartElement`、`@mogura/moguchart-react`（`onCalendarRangeChange`）、および `@mogura/moguchart-vue`（`@calendar-range-change`）に追加
- **タッチデバイス（タブレット・モバイル）操作最適化 (`option.touch` / ピンチズーム / ロングプレス移動)**:
  - タッチ操作に関する設定オプション `option.touch?: GanttChartOptionTouch` を追加:
    - `enabled?: boolean`（タッチ最適化の有効化、デフォルト: `true`）
    - `longPressDelay?: number`（1本指タッチでタスク移動を開始するまでのロングプレス待機時間 ms、デフォルト: `250`。通常の1本指スワイプはチャートスクロールとして動作）
    - `moveSlop?: number`（ロングプレス成立前にスクロールとみなしてキャンセルする移動閾値 px、デフォルト: `8`）
    - `pinchZoom?: boolean`（2本指ピンチイン・ピンチアウトによるスムーズズームの有効化、未指定時は `option.zoom?.enabled` に準拠）
    - `hapticFeedback?: boolean`（ロングプレス確定時の `navigator.vibrate` 微振動フィードバック、デフォルト: `false`）
  - タッチ操作で選択されたタスクバー（`touch-active` 属性および `@media (pointer: coarse)`）に対して、リサイズハンドル・依存関係コネクタ・進捗ノブのヒット領域拡大と視覚インジケーター表示を適用（マウス選択時はインジケーターを非表示に維持）
  - 指定したクライアントX座標のタイムライン位置をアンカーとして維持しながらズーム倍率を変更するパブリックメソッド `chart.zoomToPercentAtPoint(percent, clientX, anchorUnits?)` を `GanttChartElement` および `@mogura/moguchart-vue` に追加
- **プラグインライフサイクルフックの拡充 ＆ カスタムオーバーレイ描画スロット (`GanttPlugin`)**:
  - `GanttPlugin.hooks` に以下のライフサイクルフックを追加:
    - `beforeDependencyCreate` / `afterDependencyCreate`: 依存関係リンク作成の直前（`false` を返すと作成キャンセル）・直後フック
    - `beforeDependencyDelete` / `afterDependencyDelete`: 依存関係リンク削除の直前（`false` を返すと削除キャンセル）・直後フック
    - `beforeCellEdit` (`BeforeCellEditHookDetail`) / `afterCellEdit` (`CellEditEventDetail`): グリッドのインラインセル編集確定の直前（`false` を返すと編集キャンセル）・直後フック
    - `onViewportChange` (`GanttViewportState`): スクロールやズームによるビューポート状態変化時のフック
  - タイムライン上にカスタムオーバーレイ（共同編集プレゼンスカーソル、ヒートマップ、SVG注釈レイヤー等）を描画できるスロット関数 `renderOverlay?: (context: GanttOverlayRenderContext) => unknown` を `GanttPlugin`（および `GanttPlugin.hooks`）に追加

### Changed

- **WBS ツリー展開・折りたたみトグルアイコンのインライン SVG 化**:
  - `.tree-toggle-btn` のアイコンを OS・フォント依存の Unicode 三角文字（`▶` / `▼`）からインライン SVG（`svg.tree-toggle-icon`）に変更し、シングルカラムヘッダーおよびマルチカラムグリッド双方での視認性と配置精度を向上

---

## [1.7.0] - 2026-11-01

### Added

- **タスクレベルのマイルストーン対応 (`task.type === 'milestone'`)**:
  - `task.type: 'milestone'` を指定したタスクを、各行のタイムライン上にひし形（ダイヤモンド）シンボル（`.milestone-bar` / `.milestone-task-group`）として描画する機能を追加
  - `option.bar.milestoneColor`（CSSカラー文字列、デフォルト: `'#8b5cf6'`）および CSS カスタムプロパティ `--moguchart-milestone-bar-color` によるマイルストーン既定色のカスタマイズに対応（タスク個別の `task.style` 指定も併用可能）
  - マイルストーンタスクでは期間リサイズハンドル・進捗バー・進捗ドラッグ編集を自動的に無効化し、単一時点のタスクとしてドラッグ移動、左右コネクタからの依存関係作成、単一日付ツールチップ表示、ドラッグオーバーレイ表示、および全体鳥瞰ミニマップ（2D Canvas）上でのひし形描画に対応
  - `calculateTaskLanes` を拡張し、同一行・同一日時に複数のマイルストーンタスクが重なる場合に自動的に別レーンへ分離
  - **マルチカラムグリッド ＆ Excel エクスポート連携**:
    - マルチカラムグリッド（`option.grid`）において、マイルストーン行の期間（`duration`）・稼働日（`workingDays`）を `0日`（編集不可）として表示・集計し、`startDate` と `endDate` の両方に同一日付を表示。`startDate` または `endDate` をインライン編集した際は排他的オフセットなしで `start` と `end` の両方を同一タイムスタンプへ同期更新
    - `@mogura/moguchart-plugin-excel` において、マイルストーンの期間列を `0` として出力し、タイムラインセル上に紫系既定色（`#8B5CF6`）と `◆` シンボルを描画するよう対応
  - マイルストーン判定用ユーティリティ関数 `isMilestoneTask(task)` を公開エクスポート
- **稼働日（営業日）管理・カスタム休日メタデータ・ドラッグ時稼働日数維持の拡充**:
  - **カスタム定休日曜日の指定 (`option.calendar.nonWorkingDays`)**:
    - 非営業日とする曜日配列 `nonWorkingDays?: number[]`（`0=日曜, 1=月曜, ..., 6=土曜`、デフォルト: `[0, 6]`）を `option.calendar` および `AutoScheduleOptions` に追加（例: 火・水定休 `[2, 3]` などのカスタム定休日がカレンダーヘッダー・行背景色・稼働日計算・自動スケジューリングのすべてに連動）
  - **休日ごとのカスタムメタデータ・個別背景色 (`GanttHolidayChecker` / `GanttHolidayMeta`)**:
    - `option.calendar.isHoliday`（および `@mogura/moguchart-plugin-excel` の `isHoliday`）が従来の `boolean` 返却に加え、メタ情報オブジェクト `{ name?: string, color?: string }` の返却に対応。`color` 指定時はカレンダーヘッダー日セルおよび行背景にその休日固有の背景色を適用
  - **タスクドラッグ移動時の実稼働日数維持 (`option.calendar.preserveWorkingDaysOnDrag`)**:
    - `preserveWorkingDaysOnDrag?: boolean`（デフォルト: `false`）を追加。有効化すると、タスクバーのドラッグ移動（複数選択の一括移動含む）で週末や祝日を跨いだ際に、開始日を翌営業日へスナップしつつ元の実稼働日数を維持するよう終了日を自動伸縮
  - **マルチカラムグリッド標準組み込みカラム `workingDays`（稼働日）＆ ツールチップ稼働日表示**:
    - `GanttBuiltinColumnId` に `'workingDays'`（見出し: `稼働日` / `Working Days`）を追加。非営業曜日や祝日を除外した実稼働日数の自動算出・表示およびインライン数値編集（非稼働日をスキップした終了日の自動再計算）に対応
    - 日・週単位表示かつ `option.calendar.calendarMode` が `'weekends'` または `'weekends-holidays'` の場合、タスクホバー時のツールチップに暦日数と併せて稼働日数を自動表示（例: `所要日数: 5日 (稼働3日)`、`MoguchartLocale.tooltip.workingDays` でカスタマイズ可能）
  - 稼働日・休日計算ユーティリティ関数（`countWorkingDays`, `addWorkingDays`, `createCustomHolidayResolver`, `resolveHolidayMeta`, `parseLocalDateToStartOfDayMs`）を公開エクスポート
- **タスクバーラベルの表示位置制御・自動外側退避 (`labelPosition`)**:
  - チャート全体の既定値 `option.bar.labelPosition` およびタスク個別のオーバーライド `task.labelPosition`（`GanttBarLabelPosition`: `'inside' | 'right' | 'left' | 'auto'`）を追加:
    - `'inside'`: バー内部に表示（通常タスクのデフォルト）
    - `'right'`: バーの右外側に表示（マイルストーンタスクのデフォルト）
    - `'left'`: バーの左外側に表示
    - `'auto'`: バーの描画幅がラベル推定幅（`estimateTaskLabelWidth`、`fontScale` 考慮）より狭い場合のみ自動的に右外側（`'right'`）へ退避し、収まる場合はバー内部（`'inside'`）に表示

### Changed

- **稼働日・休日設定の `option.calendar` への一元化**:
  - カレンダー描画・ツールチップ・データグリッド・ドラッグ移動・自動スケジューリングの間で稼働日・休日設定を一元管理するため、`v1.6.0` で `option.dependency` に配置されていた `calendarMode` および `isHoliday` を削除し、`option.calendar.calendarMode` および `option.calendar.isHoliday` に統合（`chart.autoSchedule(ids, options)` や `propagateAutoSchedule(rows, ids, options)` 実行時の `AutoScheduleOptions` による個別指定は引き続き利用可能）

---

## [1.6.0] - 2026-10-25

### Added

- **自動スケジューリング（Auto-Scheduling）＆ 拡張依存関係タイプ（`FS` / `SS` / `FF` / `SF`）・ラグ設定のサポート**:
  - **拡張された依存関係リンク定義 (`GanttDependencyLink`)**:
    - `task.dependencies`（`GanttDependency[]`）において、従来のタスクID文字列（`string`）との完全な後方互換性を保ちつつ、オブジェクト形式 `GanttDependencyLink`（`{ taskId: string, type?: 'FS' | 'SS' | 'FF' | 'SF', lag?: number }`）の指定に対応
    - 4種類の標準依存関係タイプをサポート:
      - `FS` (Finish-to-Start / 終了-開始、デフォルト): 先行タスク終了後に後続タスクを開始
      - `SS` (Start-to-Start / 開始-開始): 先行タスク開始に合わせて後続タスクを開始
      - `FF` (Finish-to-Finish / 終了-終了): 先行タスク終了に合わせて後続タスクを終了
      - `SF` (Start-to-Finish / 開始-終了): 先行タスク開始に合わせて後続タスクを終了
    - 分単位のラグ（遅延: 正の値）およびリード（前倒し: 負の値）期間（`lag`）の設定に対応
  - **トポロジカルカスケード自動スケジューリングエンジン (`option.dependency.autoSchedule`)**:
    - `option.dependency` に `autoSchedule?: boolean`（デフォルト: `false`）、`scheduleMode?: 'push-only' | 'strict'`（デフォルト: `'push-only'`）、`respectMovable?: boolean`（デフォルト: `true`）、`calendarMode?: 'calendar' | 'weekends' | 'weekends-holidays'`（デフォルト: `'calendar'`）、`isHoliday?: (date: Date) => boolean`（未指定時は `option.calendar.isHoliday` にフォールバック）を追加
    - 依存制約に違反（逆転）する場合のみ後続タスクを後ろへ押し出す `'push-only'` モードと、先行タスクの移動およびラグに常時厳密追従させる `'strict'` モードをサポート
    - **営業日ベース（土日除外・土日祝日除外）の稼働日・ラグ計算 (`calendarMode`)**: `'weekends'`（土日除外）または `'weekends-holidays'`（土日・祝日除外）を指定した場合、後続タスクの着地日が非稼働日にあたる際に翌営業日へ自動スキップし、各タスクの実稼働日数（営業日数）および依存関係のラグ・リード期間（`lag`）を営業日ベースで維持したまま期間を自動伸縮
    - タスクバーのドラッグ移動・期間リサイズ、複数タスク一括移動、キーボード（`Shift + 矢印キー`）移動、マルチカラムグリッドのインラインセル編集（`startDate`, `endDate`, `duration`）のすべてと自動連動し、連鎖更新された全タスクの変更を単一の Undo / Redo 履歴コマンドとして記録
    - プログラムから任意のタイミングで後続タスクの再計算を実行できるパブリックメソッド `chart.autoSchedule(changedTaskIds?, options?)` を `GanttChartElement` および `@mogura/moguchart-vue`（`GanttChartPublicApi`）に追加
  - **エンドポイント連動の依存関係線描画・コネクタ作成・Excelエクスポート対応**:
    - 直角折れ線（`'orthogonal'`）およびベジェ曲線（`'curve'`）のSVGパス計算において、`FS` / `SS` / `FF` / `SF` の各始点・終点（左端 `start` / 右端 `end`）に応じた正確なルートおよび矢印向きの描画に対応
    - タスクバー左右端のコネクタドラッグによる依存関係作成時、接続元・接続先のエンドポイントから依存関係種別（`type: 'FS' | 'SS' | 'FF' | 'SF'`）を自動判定し、`DependencyCreateEventDetail.type` に格納
    - クリティカルパス計算（`computeCriticalPath`）および Excel エクスポートプラグイン（`@mogura/moguchart-plugin-excel`）で `GanttDependencyLink` に対応（Excel 出力時は `FS` 以外の種別を `1 (SS)` のように表記）
    - 操作履歴の `GanttCommandType` に `'dependency-update'` を追加
    - 自動スケジューリング・営業日計算および依存関係操作用のユーティリティ関数（`propagateAutoSchedule`, `computeRequiredStartMs`, `createNonWorkingDayChecker`, `computeWorkingDurationMs`, `snapToWorkingStartMs`, `addWorkingTimeMs`, `getDependencyTaskId`, `normalizeDependencyLink`, `endpointsToDependencyType`, `dependencyTypeToEndpoints`, `createDependencyEntry`, `hasDependencyTarget`, `removeDependencyTarget`）をエクスポート
- **依存関係線の操作性向上 ＆ 同一行内タスクのレーン配置改善**:
  - 依存関係線のヒット領域において、通常のクリック（`click`）に加えてダブルクリック（`dblclick`）および右クリック（`contextmenu`）での `dependency-click` イベント発火に対応（`e.detail.event.type` で判別可能）
  - 同一行内で `FS`（`lag: 0`）の依存関係を持ち、先行タスクの終了日時と後続タスクの開始日時が接している（`pred.end === succ.start`）場合に、依存関係線が潰れて選択不能になるのを防ぐため自動的に別レーン（上下段）へ分離する改善（`calculateTaskLanes`）
  - 依存関係線上のカーソル表示と削除「×」ボタンのヒット領域半径を調整

### Fixed

- **マルチカラムグリッドにおける排他的終了日時（翌日 `00:00`）タスクの表示・期間日数集計・インライン編集の修正**:
  - 日単位モードで終了日時が翌日 `00:00`（排他的終了境界）として保持されているタスクについて、`calculateRowSummaryDates` の期間日数（`durationDays`）計算、`formatGridCellValue` / `formatGridCellEditValue` の「終了日」表示（前日表記への補正）、および `applyGridCellEdit` での「終了日」「期間」インライン編集時に排他的終了日時のセマンティクスが正確に維持されるよう修正
- **複数タスク一括ドラッグ移動の状態委譲 ＆ Shadow DOM 内での矩形範囲選択（Marquee Selection）の修正**:
  - `GanttChartElement` と `DragDropController` 間で `TaskDragController` / `RowReorderController` のインスタンスを共有するよう修正し、複数選択したタスクのドラッグ＆ドロップ時に選択状態が維持され全選択タスクへ移動量が反映されるよう修正
  - `MarqueeController` で `composedPath()` および固定行ヘッダー領域の座標判定を行うよう修正し、行ヘッダーやスプリッター操作時に誤って矩形選択が開始される問題や、矩形ドラッグ中に行ヘッダーのテキストが選択される問題を解消
- **マルチカラムグリッド有効時のツリートグルボタン位置の整合性修正**:
  - グリッド表示モード時における階層展開・折りたたみボタン（`.tree-toggle-btn`）の配置位置を非グリッド表示時と一致するよう修正
- **タスクバーのリサイズハンドル優先度 ＆ 進捗操作ハンドルのヒット領域修正**:
  - タスクバー端において期間リサイズハンドル（`.resize-handle`）と依存関係コネクタ（`.connector-handle`）が重なる領域で、期間リサイズ操作を優先するよう修正
  - 進捗率ドラッグ操作ハンドルのヒット領域を下部の逆三角形ノブ部分のみに限定し、タスクバー本体のホバーやドラッグ時に意図せず進捗変更モードに入る問題を修正

---

## [1.5.0] - 2026-10-17

### Added

- **マルチカラムデータグリッド対応（Multi-Column Data Grid / WBS テーブル）**:
  - 行ヘッダー領域を本格的な複数カラムのテーブルとして表示・操作できる新オプション `option.grid` を追加
  - **標準組み込みカラムプリセット**:
    - `wbs`: WBS階層コード（例: 1, 1.1, 1.2.1）
    - `name`: タスク名・行名（階層ツリーインデント＋展開・折りたたみボタン内包）
    - `startDate` / `startMonth` / `startDateTime`: タスク開始日・開始月・開始日時（単一タスクは開始日時、サマリー行・複数タスク行は最小開始日時を自動集計）
    - `endDate` / `endMonth` / `endDateTime`: タスク終了日・終了月・終了日時（単一タスクは終了日時、サマリー行・複数タスク行は最大終了日時を自動集計）
    - `duration`: 期間・工数（カレンダー日数スパン、時間単位モード時は時間・分フォーマット）
    - `progress`: 進捗率（サマリー行・複数タスク行は期間加重平均進捗率を自動算出）
  - **表示モードに応じた自動カラム適応**:
    - 月単位モード（`pxPerMonth` 指定時）では `startDate` / `endDate` のヘッダーが自動的に「開始月」「終了月」（`Start Month` / `End Month`）に切り替わり、`YYYY/M` 形式で表示（終了月は前月表記に自動調整）
    - 時間単位モード（`showTime: true` 時）では `startDate` / `endDate` のヘッダーが自動的に「開始日時」「終了日時」（`Start Date/Time` / `End Date/Time`）に切り替わり、時刻付き表示および時間単位の期間表示に連動
  - **グリッドセルのインライン編集機能 (`option.grid.editable`, `cell-edit`)**:
    - セルのダブルクリック（またはクリック：`editTrigger: 'dblclick' | 'click'`）による直感的なインライン編集に対応
    - 組み込みエディタ種別（`text`, `number`, `date`, `datetime`, `month`, `select`）および独自の `HTMLElement` をマウントできるカスタムエディタ関数（`editor: (context) => HTMLElement`）をサポート
    - セレクトボックス用選択肢（`editorOptions`）、数値入力の最小・最大・ステップ値（`editorMin`, `editorMax`, `editorStep`）、行・タスクごとの編集可否判定（`editable`）、カスタムセッター（`valueSetter`）に対応
    - 単一タスクの `resizable`（`false` 時は日付・期間編集不可）、`movable`（`'none'` 時は日付・期間編集不可）、`progressResizable`（`false` 時は進捗率編集不可）の設定を考慮したセル編集可否判定に対応
    - **編集可能セルと読み取り専用セルの視覚的区別**: インライン編集有効時、編集可能なセル（`.grid-cell-editable`: テキストカーソル・ホバーハイライト）と編集不可のセル（`.grid-cell-readonly`: サマリー行・複数タスク行の集計セルやWBS番号セル等のグレーアウト背景・半透明表示）を視覚的に区別（画像・PDFエクスポート時は自動的に通常表示へ正規化）
    - グリッド有効時は行のドラッグ並び替えおよび行ヘッダーツールチップの表示対象をタスク名（ツリー）セル（`.grid-cell-name`, `.grid-tree-cell`）に限定し、インライン編集中は行のドラッグ並び替えを一時的に無効化することで入力欄内でのテキスト選択操作がスムーズに行えるよう改善
    - 編集確定時に `cell-edit` および `rows-change` イベントを発火し、操作履歴（Undo / Redo: `command.type === 'cell-edit'`）と完全連動
    - プログラムからセル編集を制御するパブリックメソッド `startCellEdit(rowId, columnId)`, `commitCellEdit(overrideValue?)`, `cancelCellEdit()` を追加
  - **`cornerContent` とグリッドヘッダーの2段レイアウト共存**:
    - グリッド有効時に `customRendering.cornerContent` が指定されている場合、左上コーナー領域を上段（`cornerContent`）と下段（グリッドカラムヘッダー）の2段構成で同時表示するよう対応
  - **カスタムカラム & 自由なデータマッピング**:
    - `field` による任意オブジェクトプロパティのバインド、および `valueGetter(row, tasks, wbsCode)` / `valueSetter(row, newValue, tasks, column)` による高度なカスタム値の取得・更新に対応
    - `formatter` による文字列整形、および `renderCell(value, row, tasks, locale)` による `HTMLElement` / HTML 文字列のカスタムレンダリングに対応
  - **カラム幅のドラッグリサイズ (`column-resize`)**:
    - カラムヘッダー右端のドラッグ操作により、各カラムの幅を直感的に個別リサイズ可能。リサイズ中・完了時に `column-resize` カスタムイベントを発火し、行クリックやオプション更新時もユーザーのリサイズ幅を保持しつつ、`option.grid.columns` からの明示的な列幅変更にも追従
  - **スプリッターリサイズ ＆ グリッド内独立横スクロール同期**:
    - グリッド領域とタイムライン領域を仕切るスプリッターリサイズを完全サポート
    - カラム合計幅が表示枠を超える場合、トラックパッド横スワイプ、`Shift + ホイール`、またはグリッドヘッダー上のマウスホイール操作による独立横スクロールに対応。ヘッダーセルと各行セルが1pxのズレもなく同期して横スクロール
  - **React / Vue ラッパーおよび公開ユーティリティの拡充**:
    - `@mogura/moguchart-react` に `onColumnResize`, `onCellEdit`, `onRowsChange` イベント Props を追加
    - `@mogura/moguchart-vue` に `@column-resize`, `@cell-edit`, `@rows-change` イベントおよび `startCellEdit`, `commitCellEdit`, `cancelCellEdit` 公開メソッドを追加
    - グリッド計算・編集用ヘルパー関数（`calculateRowSummaryDates`, `normalizeGridColumns`, `getGridCellValue`, `formatGridCellValue`, `resolveColumnEditorType`, `isGridCellEditable`, `formatGridCellEditValue`, `applyGridCellEdit`）をエクスポート
  - **多言語（i18n）自動連動 & 完全な後方互換性**:
    - 日本語（`jaLocale`）および英語（`enLocale`）の言語切り替えと標準カラム名・期間単位が自動連動
    - `option.grid` 未指定時は、従来の単一ヘッダー表示（`row.name`）として完全互換動作

---

## [1.4.0] - 2026-10-11

### Added

- **予実管理機能（Baseline / 計画 vs 実績の比較可視化）**:
  - タスクに当初計画（`task.baseline: GanttTaskBaseline`）を持たせることで、計画日程と現在の実績日程を同一レーン上に同時描画・比較できる機能を追加
  - **3つの柔軟な配置レイアウト (`option.baseline.position`)**:
    - `'bottom'` (デフォルト): 実績バーの下部にスマート分割して配置。行の高さや仮想スクロールのキャッシュ計算を壊さず、滑らかに表示
    - `'top'`: 実績バーの上部に配置
    - `'overlay'`: 実績バーの背後に同一高さで重ねて描画
  - **遅延ハイライト可視化 (`highlightDelay`, `delayColor`)**:
    - 実績終了日が計画終了日を超過（`task.end > baseline.end`）しているタスクを自動検知し、遅延アクセント線（`.task-delayed`）で視覚的に強調
  - **ツールチップの予実連携**:
    - タスクバーおよびベースラインバーへのホバー時、ツールチップに計画日程（期間・進捗率）および遅延/前倒し状況（「3日遅延」「2日前倒し」等）を多言語（日本語・英語）で自動表示
  - **サマリータスク（WBS階層）のベースライン自動集計 (`autoSummary`)**:
    - 配下の子タスク群が持つベースライン日程（最小開始日〜最大終了日）および加重平均進捗率を親のサマリータスクへ自動集計
  - **ミニマップ（Minimap）描画の完全同期**:
    - 全体鳥瞰ミニマップ（2D Canvas）にもベースラインバーを同期描画
  - **公開ユーティリティ関数**:
    - `calculateTaskDelay(task: GanttTask)`: 個別タスクの遅延・前倒しミリ秒/日数を計算
    - `calculateProjectBaselineSummary(rows: GanttRow[])`: プロジェクト全体の計画タスク数、遅延タスク数、前倒しタスク数、最大遅延日数等の統計を集計
- **行ヘッダーダブルクリック時のコンテンツ要素提供 (`contentTarget`)**:
  - `row-header-dblclick` イベントの detail に `contentTarget?: HTMLElement` を追加
  - インデントスペーサーやツリートグルアイコンを除いた行名表示領域のDOM要素を直接取得可能にし、行名のインライン編集入力欄の配置やカスタムポップオーバーの配置を容易に改善
- **フォント倍率に応じたWBSツリーUIの連動スケーリング (`--moguchart-font-scale`)**:
  - CSS変数 `--moguchart-font-scale`（`option.fontScale`）の値に応じて、ツリートグルボタン（`.tree-toggle-btn`）およびスペーサー（`.tree-toggle-spacer`）の幅、高さ、マージン、角丸、アイコンフォントサイズが動的にスケールするよう改善
- **WBSサマリータスクへの半透明・フィルタアウト状態の自動連動**:
  - サマリー行（親行）配下のタスクがフィルタ等で全て半透明化（`_isFilteredOut === true` または `style` に `opacity: 0.x`）されている場合、親のサマリータスク（およびそのベースラインバー）に対しても自動的に半透明スタイル（`opacity: 0.2`）および `labelStyle: 'opacity: 0.2;'` を適用
  - 遅延ハイライト線（`.task-delayed`）やバーラベル、進捗ラベルも半透明表示（`.filtered-out`）に連動
- **`scrollToTask` スクロール挙動の最適化 & Vue ラッパーへの公開**:
  - `packages/vue` の `GanttChart` コンポーネントの公開 API（`GanttChartPublicApi`）に `scrollToTask(taskId: string): void` を追加し、`ref` から目的のタスクへ直接スクロール可能に改善
  - `scrollToTask` のスクロール挙動を最適化：縦方向と横方向のスクロールが必要な場合に単一の `container.scrollTo` を呼び出し、滑らかに同時スクロール（`behavior: 'smooth'`）するよう改善
  - 横スクロール時、行ヘッダー幅に加えて左側マージン（40px）を確保し、タスクの開始位置が明瞭に見えるよう視認性を向上
- **デモ画面へのコントロール追加**:
  - デモページの操作パネルにベースライン表示切替（ON/OFF）、遅延ハイライト切替（ON/OFF）、配置位置（下部 / 上部 / 重ねて表示）のリアルタイム操作UIを追加

---

## [1.3.1] - 2026-10-01

### Fixed

- **読み取り専用モードにおける進捗率リサイズの制御を修正**:
  - `readOnly: true` が有効な場合でも、タスク単位で `progressResizable: true` が指定されている場合に、進捗率のリサイズ・変更操作が反映されるよう修正
  - `task.progressResizable === false` が明示指定されたタスクについて、進捗率の変更操作が確実に無効化されるガード処理を追加

---

## [1.3.0] - 2026-09-27

### Added

- **Excel エクスポートプラグイン (`@mogura/moguchart-plugin-excel`) の追加**:
  - ガントチャートを美しくスタイリングされた Excel（`.xlsx`）ファイルとしてブラウザ完結でエクスポートする新パッケージを追加
  - **タイムライン付き工程表エクスポート**:
    - 左側にタスク属性（WBS番号、タスク名、担当者、開始日、終了日、期間、進捗率、カスタム列）を配置
    - 右側にタイムラインカレンダー列を展開し、タスクの開始日〜終了日に対応するセルを自動着色（テーマカラーまたは個別バー色 `progressColor`）
    - サマリータスク（親タスク）のスタイル、進捗率パーセント表記、WBS階層に応じたインデント・太字装飾をサポート
    - 週末（土曜: 淡青、日曜: 淡赤）および祝祭日（淡赤）の列背景色分け表示
    - 今日の日付列の自動ハイライト
  - **マルチスケール & 列分割対応**:
    - タイムラインスケール（`hour` / `day` / `week` / `month`）の自動判定および明示指定をサポート
    - 1日・1時間あたりの列分割（`columnsPerUnit`, `snapDurationMinutes`）から列数を自動計算し、半日単位や30分刻みの時間割工程表を出力可能
  - **多言語対応 & カスタムロケールシステム**:
    - 標準で日本語（`ja`）、英語（`en`）、中国語簡体字（`zh`）の3言語ロケールを内包
    - `locale` オプションによりシート名、各列ヘッダー、日付・曜日フォーマットを言語ごとに最適化
    - `registerExcelLocale` 関数により、フランス語やドイツ語などの独自言語定義（`ExcelLocaleDefinition`）を追加登録可能
  - **プラグインおよび動的インポート API**:
    - `chart.use(excelPlugin(options))` による `chart.exportExcel()` の提供
    - `exportExcel(chart, options)` による必要な時だけのオンデマンド遅延読み込み（Dynamic Import）に対応
- **デモページの機能強化**:
  - デモ画面ツールバーに「Excelエクスポート」ボタンを追加
  - 画面上部の言語切り替え（日本語 / English）に連動して、エクスポートされる Excel ファイルの言語（ロケール）も自動切り替え

---

## [1.2.0] - 2026-09-22

### Added

- **ズーム機能の包括的強化 (Comprehensive Zoom Controls)**:
  - 従来のプリセット表示（日/週/月/年）に加え、パーセンテージ（50%〜200%）およびスケール倍率（0.5〜2.0）に基づく柔軟なズーム制御を導入
  - Chrome準拠のプリセットズームレベル（50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200%）をサポート
  - パブリックメソッドの追加:
    - `zoomToPercent(percent: number)`: 指定したパーセンテージでズーム
    - `zoomToScale(scale: number)`: 指定した倍率（例: `1.0` = 100%）でズーム
    - `zoomIn(step?: number)`: 1段階拡大（または指定ステップ拡大）
    - `zoomOut(step?: number)`: 1段階縮小（または指定ステップ縮小）
    - `getZoomPercent(): number`: 現在のズームパーセンテージを取得
    - `getZoomScale(): number`: 現在のズーム倍率を取得
    - `resetZoom()`: ズームを100%（標準倍率）にリセット
  - 一括連動スケーリングオプション `scaleElements`:
    - カレンダー列幅（`calendar`）、行ヘッダー幅（`rowHeader`）、バーの高さ（`barHeight`）、フォントサイズ（`fontScale`、`--moguchart-font-scale`）のズーム連動を個別ON/OFF可能
  - キーボードショートカット:
    - `Ctrl/Cmd + +`: ズームイン
    - `Ctrl/Cmd + -`: ズームアウト
    - `Ctrl/Cmd + 0`: 100%リセット
  - マウスホイールズーム:
    - `Ctrl/Cmd + ホイールスクロール` での直感的な拡大縮小操作
  - `zoom-change` イベントの詳細データ拡充（`pxPerDay`, `pxPerMonth`, `zoomScale`, `zoomPercent`）
  - デモ画面にパーセンテージ表示付きズームコントロールUI（スライダーおよびプリセットボタングループ）を追加

- **操作履歴管理・Undo / Redo 機能 (History Management)**:
  - コマンドパターンに基づく操作履歴マネージャー（`HistoryManager`）を実装
  - 以下の主要操作で自動的にコマンドを記録し、取り消し・やり直しが可能:
    - タスクのドラッグ移動・行間移動・リサイズ
    - 進捗率ハンドルのドラッグ変更
    - タスクの削除（Delete/Backspace）
    - 行のドラッグ＆ドロップ並び替え
    - 依存関係線のドラッグ作成および削除
  - パブリックAPI:
    - `undo(): Promise<boolean>`: 直前の操作を取り消す
    - `redo(): Promise<boolean>`: 直前に取り消した操作をやり直す
    - `canUndo`: 取り消し可能かどうか（getter）
    - `canRedo`: やり直し可能かどうか（getter）
    - `clearHistory(): void`: 履歴を全消去
    - `recordCommand(command: GanttCommand): void`: 外部から任意コマンドを履歴に追加
  - キーボードショートカット:
    - `Ctrl+Z` / `Cmd+Z`: Undo
    - `Ctrl+Y` / `Cmd+Shift+Z` / `Cmd+Y`: Redo
  - オプション `option.history`:
    - `enabled`: 履歴管理の有効/無効（デフォルト: `true`）
    - `maxDepth`: 保持する最大履歴数（デフォルト: `50`）
    - `keyboard`: ショートカットキー有効/無効（デフォルト: `true`）
    - `onUndo` / `onRedo`: Undo/Redo 実行直前のインターセプトフック（キャンセル可能）
  - イベント:
    - `command`: コマンド実行時に発火
    - `history-change`: 履歴状態変更時に発火（`canUndo`, `canRedo`, `historyLength` 等を含む）
  - 公式 React / Vue ラッパーでの props / emits / ref 経由メソッドの完全サポート
  - デモ画面に Undo / Redo ボタンおよびショートカットキー案内を追加

- **依存関係線の対話的操作・選択・削除サポート**:
  - 依存関係線（コネクションライン）のクリックによる選択機能を追加
  - 選択中の依存関係線をハイライト表示（太線化＋シャドウ）
  - 選択中の依存関係線の中央に削除「×」ボタンを表示（ワンクリックで削除可能）
  - キーボードによる削除: 依存関係線を選択した状態で `Delete` または `Backspace` キーを押すことで削除可能
  - パブリックメソッド `triggerDependencyDelete(sourceTaskId, targetTaskId)` を追加
  - プロパティ `selectedDependency: { sourceTaskId: string; targetTaskId: string } | null` を追加
  - オプション `option.dependency`:
    - `creatable`: 依存関係のドラッグ作成可否（デフォルト: `true`）
    - `deletable`: 依存関係の削除可否（デフォルト: `true`）
    - `showDeleteButton`: 選択時の削除「×」ボタン表示可否（デフォルト: `true`）
  - イベント:
    - `dependency-select`: 依存関係線の選択/解除時に発火
    - `dependency-delete`: 依存関係線の削除時に発火
  - 公式 React / Vue ラッパーでの props / emits バインディングのサポート

- **サマリータスクの進捗率表示の追加・改善**:
  - `showLabel: true` 設定時に、サマリータスク（親行の集計タスク）にも自動的に進捗ラベル（例: `72%`）が表示されるよう改善（`showSummaryLabel` の既定値を `true` に変更）
  - サマリータスク専用のプログレスバー視覚スタイル（CSSカスタムプロパティ `--moguchart-summary-progress-color`、既定値: `rgba(255, 255, 255, 0.28)`）を追加し、暗いサマリーバー上でも進捗度合いが明瞭に視認できるよう改善
  - `option.progress.summaryColor` を追加し、サマリータスク専用の進捗バー色を柔軟にカスタマイズ可能に
  - サマリータスクのブラケット形状（上部横棒）に合わせて進捗ラベルの垂直位置を最適化

- **エクスポートプラグインのズーム正規化 (`@mogura/moguchart-plugin-export`)**:
  - `normalizeZoom` オプション（デフォルト: `true`）を追加。ズーム拡大・縮小状態であっても、エクスポート時に一時的に100%（標準スケール）に正規化してキャプチャを行い、完了後に元のズーム倍率に自動復元する処理を追加

### Changed

- **内部アーキテクチャの大規模リファクタリング（Reactive Controllers への分離）**:
  - `GanttChartElement`（約2,000行）の内部ロジックを、Lit 公式の Reactive Controller パターンに基づき専任のコントローラーへ分離・モジュール化:
    - `ZoomController`: ズーム倍率・スケーリング・ホイール・ショートカット操作
    - `MarqueeController`: 矩形範囲選択（ラバーバンド選択）
    - `TooltipController`: ホバーツールチップ表示・追従
    - `KeyboardController`: キーボードナビゲーション・ショートカット処理
    - `DependencyController`: 依存関係線の選択・削除・ドラッグ接続作成
    - `TaskDragController`: タスクバー移動・複数選択ドラッグ・リサイズ・ドラッグオーバーレイ・外部ドロップ
    - `RowReorderController`: 行並び替え（D&D）・ツリー階層循環参照チェック・FLIPアニメーション
    - `TreeController`: WBS階層の展開/折りたたみ状態管理・サマリータスク自動集計・表示行（`displayRows`）計算
  - 1,074行に肥大化していた `DragDropController` を、タスクドラッグ専任の `TaskDragController`（約700行）と行並び替え専任の `RowReorderController`（約420行）に分割。既存の `DragDropController` は新コントローラーへ処理を委譲する後方互換ファサード（201行）として維持し、外部破壊的変更ゼロを達成。
  - `gantt-chart.ts` 内にインラインで展開されていた約160行のタスク間依存関係線（矢印マーカー、直交パス、削除ボタン、プレビュー線）の SVG 描画ロジックを独立ヘルパー `gantt-chart-dependency-svg.ts` へ完全抽出。
  - すべてのパブリック API、プロパティ、イベント名、型定義における 100% の後方互換性を保証。

## [1.1.1] - 2026-09-19

### Fixed

- **パッケージドキュメント同梱の修正**:
  - `@mogura/moguchart-core` パッケージ配布物（npmパッケージ）に `README.md`、`README.ja.md`、`LICENSE`、`CHANGELOG.md`、`CHANGELOG.ja.md` を直接同梱し、npm および GitHub 上でドキュメントが正しく表示されるよう修正
  - 各ラッパー・プラグインパッケージ（`@mogura/moguchart-plugin-export`, `@mogura/moguchart-react`, `@mogura/moguchart-vue`）に `LICENSE` ファイルを同梱
  - `packages/core/package.json` に `repository.directory` 設定を追加し、npm から GitHub へのリンク解決を適正化
  - ルートのビルドパイプラインにドキュメント自動同期（`sync:docs`）スクリプトを導入

## [1.1.0] - 2026-09-19

本バージョンでは、ライブラリの拡張性を飛躍的に高める **プラグインアーキテクチャ** を導入し、PNG / PDF エクスポート機能を独立パッケージ `@mogura/moguchart-plugin-export` としてプラグイン化・切り出しました。
これにより、コアライブラリ（`@mogura/moguchart-core`）から重量級ライブラリ（`html2canvas-pro`, `jspdf`、計約600KB）が完全に排除され、**コア本体の超軽量化（gzip約44KB）** を達成しました。

### Added

- **統一プラグインアーキテクチャ（`GanttPlugin` API）の導入**:
  - `GanttPlugin` 型定義および `PluginManager` を追加
  - `GanttChartElement.use(plugin, config?)`: プラグインを動的に登録・初期化するメソッドを追加
  - `GanttChartOption.plugins`: オプション経由で宣言的にプラグイン配列を渡して自動登録する機能を追加
  - プラグインのライフサイクルフック（`install`, `destroy`, `beforeTaskUpdate`, `afterTaskUpdate`, `afterRender`）をサポート
  - 未登録状態でプラグイン依存メソッド（`chart.exportImage` 等）が呼ばれた際、導入案内と登録方法を親切に伝えるエラーハンドリングを実装
- **独立プラグインパッケージ `@mogura/moguchart-plugin-export` を新設**:
  - PNG 画像および PDF への高解像度エクスポート（ヘッダー分割・スクロール位置保持対応）を独立パッケージへ移行
  - `exportPlugin(config?)`: ガントチャートインスタンスに登録して `chart.exportImage()` を有効化するプラグインファクトリ
  - `exportChart(chart, format, options)`: エクスポートボタン押下時など必要なタイミングでのみ遅延ロード（Dynamic Import）して直接呼び出せるスタンドアロン関数を提供
- **公式 React ラッパーパッケージ `@mogura/moguchart-react` を新設**:
  - Lit 公式の `@lit/react` (`createComponent`) を基盤に採用し、`<gantt-chart>` を型安全な React コンポーネント `<GanttChart />` として提供
  - 全25種類のカスタムイベントをキャメルケースの props（`onTaskUpdate`, `onTaskClick`, `onRowReordered` 等）として型安全にサポート
  - `ref` を通じた基底 `GanttChartElement` へのアクセスおよび命令的メソッド（`exportImage` 等）の呼び出しに対応
  - コアの型定義・関数・定数をすべて re-export
- **公式 Vue 3 ラッパーパッケージ `@mogura/moguchart-vue` を新設**:
  - Vue 3 の `defineComponent` を使用した公式 `<GanttChart />` コンポーネントを提供
  - Composition API（`<script setup>`）および Options API の双方に対応
  - リアクティブな props（`rows`, `option`, `theme` 等）の自動同期
  - 全25種類のカスタムイベントの Vue emits（`@task-update`, `@task-click` 等）バインディング
  - Template Ref から呼び出せる命令的メソッドの公開（`expose`）
  - Vue プラグイン（`app.use(MoguchartVue)`）としてのグローバル登録に対応
  - コアの型定義・関数・定数をすべて re-export
- **pnpm workspaces によるモノレポ構成への移行**:
  - `packages/core`: `@mogura/moguchart-core`（超軽量コア Web Component）
  - `packages/plugin-export`: `@mogura/moguchart-plugin-export`（PNG/PDF エクスポートプラグイン）
  - `packages/react`: `@mogura/moguchart-react`（React 公式ラッパー）
  - `packages/vue`: `@mogura/moguchart-vue`（Vue 3 公式ラッパー）

### Changed

- **`@mogura/moguchart-core` の dependencies から `html2canvas-pro` および `jspdf` を削除**:
  - エクスポート機能を使わないユーザーにも同梱されていた約600KB超の重量級コードがコアから完全に分離され、初期読み込み・バンドルサイズが大幅に改善されました。
- **デモ画面のエクスポート機能連携**:
  - デモ画面（`main.ts`）で `@mogura/moguchart-plugin-export` を登録し、PNG / PDF エクスポートボタンが継続してシームレスに動作するよう対応

## [1.0.0] - 2026-09-13

祝・正式リリース！🎉
本バージョンをもって `@mogura/moguchart-core` はメジャーバージョン 1.0.0 に到達し、プロダクションレディな安定版 API として正式にリリースされました。
本リリースでは、プロジェクト管理において極めて重要な **WBS（階層ツリー構造・行の開閉）** および **サマリータスク（親タスクの期間・進捗自動集計描画）** 機能を全面的にサポートしました。

### Added

- **スクロール位置制御メソッド (`resetScroll`, `scrollToPosition`) を追加**:
  - `GanttChartElement.resetScroll()`: ガントチャートのスクロール位置（横スクロール・縦スクロール）を左上（0, 0）にリセットする公開メソッドを追加。内部状態（`currentScrollLeft`, `currentScrollTop`, `virtualScrollTop`）も同期して初期化
  - `GanttChartElement.scrollToPosition(options)`: 任意のスクロール座標（`left`, `top`, `behavior`）へスクロール移動する公開メソッドを追加
  - プロジェクト切り替え時や新規読み込み時に前回のスクロール位置が残る問題を解消し、先頭位置へ確実にリセット可能に

- **チャート全体のフォントサイズ倍率スケーリング機能 (`fontScale`) を追加**:
  - `GanttChartOption.fontScale` オプション（`number`、デフォルト: `1`）を追加し、ガントチャート全体のフォントサイズを一括で拡大・縮小可能に
  - CSS カスタムプロパティ `--moguchart-font-scale` をホスト要素に動的に反映し、カレンダー（月・週・日・時・現在時刻バッジ・祝日バッジ）、行ヘッダー、WBSコードバッジ、ツリー開閉トグル、タスクバーラベル、進捗率ラベル、マーカーラベル、ツールチップ、ドラッグ情報オーバーレイのフォントサイズが `calc(.. * var(--moguchart-font-scale, 1))` で連動してスケーリングされるよう対応
  - 親アプリケーション側でチャートの表示倍率（ズーム）を変更する際に、バー幅だけでなくフォントサイズや行ヘッダーの視認性を同期して最適化可能に

- **WBS（階層ツリー構造・展開/折りたたみ）機能を追加**:
  - `GanttRow` に `parentId` プロパティを追加し、無制限の親子階層（大工程 ＞ 中工程 ＞ 詳細タスクなど）のツリー構造に対応
  - `GanttRow` に `collapsed` プロパティを追加し、行ごとの初期折りたたみ状態を指定可能に
  - `GanttRow` に `isSummary` プロパティを追加し、親サマリー行としての明示的なフラグ管理に対応
  - `GanttRow` に `wbsCode` プロパティを追加し、WBS番号（例: "1.2.1"）の保持・表示に対応
  - 行ヘッダー（左側グリッド）における階層インデント表示（階層レベルに応じた自動インデント）
  - 子階層を持つ親行の左側に開閉トグルアイコン（▶ / ▼）を表示し、クリックによる展開/折りたたみに対応
  - 行の開閉状態が変更された際に発火する `row-toggle-collapse` イベント（`RowToggleCollapseEventDetail` 型定義）を追加
  - 行の展開/折りたたみに伴うタスクバー描画、行グリッド、仮想スクロール、ミニマップの完全同期追従
  - `GanttChartOptionTree` 型定義および `GanttChartOption.tree` オプションを追加：
    - `enabled`: ツリー表示の有効/無効（デフォルト: `true`）
    - `indentWidth`: 階層レベルあたりのインデント幅（px、デフォルト: `16`）
    - `showToggleIcon`: 開閉トグルアイコンの表示/非表示（デフォルト: `true`）
    - `showWbsCode`: 行ヘッダーへの WBS コード自動表示（デフォルト: `false`）
    - `autoSummary`: 配下の子タスクからの期間・進捗率の自動集計有効化（デフォルト: `true`）
    - `summaryColor`: サマリータスクバーの既定色（デフォルト: `'#334155'`）
- **サマリータスク（Summary Task）自動計算＆描画機能を追加**:
  - 子階層を持つ親行において、配下の全タスクの最小開始日・最大終了日・期間加重平均進捗率を自動集計して描画するサマリータスクバー（ブラケット/矢じり形状のサマリーバー）をサポート
  - `GanttTask.type` に `'summary'` を追加
  - `GanttRow` に `summaryColor` プロパティを追加し、行単位でのサマリータスクバー色の個別オーバーライドに対応
  - 親行自身に通常タスクが登録されている場合でも、サマリータスクバーと通常タスクバーの共存・同時描画をサポート
  - `GanttChartOptionProgress.showSummaryLabel` オプション（デフォルト: `false`）を追加し、サマリータスク上での進捗率ラベル表示を制御可能に
  - ミニマップ（`<gantt-minimap>`）上でのサマリータスクバーのプレビュー描画および進捗率の濃淡描画に対応
- **階層構造に対応した安全なドラッグ＆ドロップ並び替え（D&D Reorder）**:
  - 親行をドラッグ移動した際、その配下の全子孫行がブロックとして一体となって追従移動
  - 自身の子孫階層へのドロップを自動検知して防止する循環参照防止ロジック（`canDropRow`）を実装
- **プログラムによる階層操作パブリックメソッドを追加**:
  - `chart.toggleRowCollapse(rowId: string, collapsed?: boolean)`: 指定行の開閉をトグル（または明示的に開閉）
  - `chart.collapseAll()`: 子行を持つすべての親行を一括折りたたみ
  - `chart.expandAll()`: すべての行を一括展開
- **WBS・階層計算ユーティリティ関数を公開**:
  - `computeRowLevels`: 全行のツリー深度（レベル）を計算
  - `computeRowWbsCodes`: WBS階層コード（1, 1.1, 1.2 等）の自動採番
  - `computeChildRowIds`: 指定行の直下または全子孫の行ID一覧を取得
  - `computeVisibleTreeRows`: 折りたたみ状態を考慮した表示対象行の抽出
  - `computeSummaryTask`: 子タスク配列から期間・進捗率を集計したサマリータスク情報を算出
  - `canDropRow`: 循環参照を防ぐ安全な行ドロップ可否判定
- **包括的な単体テストスイートを追加**:
  - `src/__tests__/gantt-chart-wbs.test.ts`, `src/__tests__/wbs.test.ts`, `src/__tests__/gantt-bar-connector.test.ts` を追加（計40件以上のテストを追加し、総テスト数207件すべてパス）

### Changed

- **サマリータスクの依存関係線（Connector）描画の抑止**:
  - サマリータスクは子タスクの集計結果であるため、意図しない依存関係線の混乱や循環参照を防ぐ目的で、サマリータスクからの依存関係線（矢印）の描画を自動的に無効化
- **ドキュメント・リポジトリ構成の刷新**:
  - 国際化標準に合わせて `README.md` を英語版とし、日本語版を `README.ja.md` に移行
  - API ドキュメントを言語別（`doc/API.ja.md`, `doc/API.md`）に集約・整備
  - デモ画面（`src/demo/main.ts`, `src/demo/data.ts`）に WBS ツリーデータおよび折りたたみ・サマリータスク操作のコントロールを追加

### Fixed

- **行ヘッダーの開閉トグルアイコンでのダブルクリック誤動作を修正**:
  - 親行の開閉トグルアイコン（▶ / ▼）をダブルクリックした際にイベント伝播を停止（`stopPropagation`）し、親行のダブルクリックイベント（行名インライン編集や行編集ダイアログ表示）が誤発火してしまう問題を解消

## [0.12.0] - 2026-09-05

### Added

- ガントバーの矩形範囲選択（ラバーバンド選択 / Marquee Selection）機能を追加
  - チャート背景（日付グリッド領域）をドラッグして、矩形で囲まれた複数のタスクバーを一括選択できる機能を追加
  - ドラッグ中に交差するタスクがリアルタイムにハイライト選択される AABB（Axis-Aligned Bounding Box）交差判定を実装
  - Shift / Ctrl / Cmd キーを押しながらのドラッグ操作による追加選択（複数選択の累積）に対応
  - 修飾キーなしの通常ドラッグ時は以前の選択をリセットして範囲内タスクのみを選択
  - ドラッグ中にチャート端に達した際のオートスクロール（自動スクロール）機能に対応
  - 単なるクリック操作（移動量4px未満）との競合を防ぎ、背景クリックによる選択解除とスムーズに共存
  - `GanttChartOptionSelection` 型定義および `GanttChartOption.selection` オプション（`marquee`, `borderColor`, `backgroundColor`）を追加
  - テーマカラー（`ThemeColorPalette`）に `selectionMarqueeBorder`, `selectionMarqueeBg` を追加（Light / Dark テーマごとの最適色を定義）
  - 選択完了時に `bar-selection-change` イベントを発火
  - 矩形選択された複数タスクの一括ドラッグ移動、キーボード移動（Shift+矢印キー）、一括削除（Deleteキー）と完全に連携
  - デモ画面（`src/demo/main.ts`）に矩形範囲選択のトグルコントロールを追加
  - 矩形範囲選択機能の包括的な単体テスト（`src/__tests__/gantt-chart-marquee-selection.test.ts`）を追加
- タスクの進捗状況（Progress）管理・追従機能を追加
  - `GanttTask` に `progress`（0〜100 の進捗率）、`progressColor`（カスタム色）、`progressStyle`（カスタムCSSスタイル）、`progressResizable`（ドラッグ編集可否）プロパティを追加
  - タスクバー内に進捗率に応じたインジケーター（`full`、`bottom`、`top` スタイル）を描画
  - 進捗バー端のハンドルをドラッグして直感的に進捗率を変更できるインタラクティブ編集機能を追加（`snapStep` によるスナップ刻み設定、Esc キーによるドラッグキャンセル対応）
  - 進捗変更ハンドルの視認性向上・UI改善（ホバー/ドラッグ時の拡大表示、ライン・ノブのスタイリング）
  - 進捗ラベル表示機能（`showLabel`: boolean、`labelPosition`: `'inside'` | `'right'` | `'left'` | `'center'`、カスタムフォーマッタ `labelFormatter`）を追加
  - 進捗変更完了時に発火する `task-progress-change` イベント（`TaskProgressChangeEventDetail` 型定義）を追加
  - `GanttChartOptionProgress` 型定義および `GanttChartOption.progress` オプション（`enabled`, `editable`, `color`, `showLabel`, `labelPosition`, `labelFormatter`, `snapStep`, `indicatorPosition`）を追加
  - テーマカラー（`ThemeColorPalette`）に `taskProgress`, `taskProgressHandle` を追加
  - ロケール（`MoguchartLocale`）に `tooltip.progress` を追加し、ツールチップで進捗率が表示されるよう対応
  - ミニマップ（`<gantt-minimap>`）のタスクバーに進捗率が自動的に反映・濃淡描画されるよう対応
  - 進捗計算・正規化ユーティリティ関数を公開：`clampProgress`, `calculateRowProgress`（行・タスク配列の単純平均進捗率）, `calculateWeightedRowProgress`（期間加重平均進捗率）, `calculateProjectProgress`（プロジェクト全体の期間加重平均進捗率）
  - デモ画面（`src/demo/main.ts`）に進捗表示・ドラッグ編集・進捗ラベル表示のトグルコントロールを追加
  - 進捗管理機能の包括的な単体テスト（`src/__tests__/task-progress.test.ts`）を追加

## [0.11.0] - 2026-08-29

### Added

- フローティング小窓型のミニマップ（Overview Minimap）コンポーネント（`<gantt-minimap>`）を追加
  - チャート全体の全タスク・マイルストーン・現在時刻線を `<canvas>` で高速・軽量に鳥瞰描画
  - 現在の表示領域（ビューポート）を半透明枠（ファインダー、角丸 8px）で可視化
  - ファインダー枠のドラッグによるスクロール同期（パン操作）およびミニマップクリックによるジャンプ移動に対応
  - ミニマップをドラッグしてチャート内の任意の位置へ自由に移動できる機能および `minimap-move` イベント（`MinimapMoveEventDetail` 型定義）を追加
  - ミニマップの表示位置・保存座標を親要素の右下基準（`MinimapPosition` 型: `right`, `bottom` オフセット）として管理し、画面リサイズ時や解像度変更時にも安定して右下相対位置を保持するよう設計
  - チャートのビューポート（親要素）サイズ変更やコンテンツ更新時に、右下アンカー基準でミニマップの表示位置を自動追従し、親コンテナ外へのはみ出しを防止
  - ミニマップの四隅やエッジをドラッグしてサイズを自由に変更（ドラッグリサイズ）できる機能および `minimap-resize` イベント（`MinimapResizeEventDetail` 型定義）を追加
  - 折りたたみ（最小化 / 展開）機能およびアニメーション、`minimap-collapse` イベント（`MinimapCollapseEventDetail` 型定義）を追加
  - `GanttChartOptionMinimap`, `MinimapPosition` 型定義および `GanttChartOption.minimap` オプション（`enabled`, `width`, `height`, `maxHeight`, `preserveAspectRatio`, `resizable`, `minWidth`, `maxWidth`, `minHeight`, `collapsible`, `collapsed`, `showMilestones`, `showCurrentTime`, `position`, `opacity`）
  - ミニマップの不透明度（`opacity`）設定およびホバー・ドラッグ・リサイズ時の視認性向上スタイルの追加
  - テーマカラー（`minimapBg`, `minimapBorder`, `minimapViewport`, `minimapViewportBorder`, `minimapTask`）のサポート
  - デモ画面（`src/demo/main.ts`）にミニマップ表示トグルを追加
  - ミニマップ単体およびガントチャート統合の単体テスト（`src/__tests__/gantt-minimap.test.ts`）を追加

### Fixed

- PNG/PDF エクスポート（`exportImage` / `exportGanttWithHtml2Canvas`）時に、中身が描画されず背景色のみが出力されてしまう問題を修正
  - `html2canvas` の描画対象を Web Components ホスト要素から Shadow DOM 内の実描画コンテナ（`.scroll-container`）に変更
  - キャプチャ座標およびスクロールオフセット（`scrollX: 0, scrollY: 0, x: 0, y: 0`）を明示的に指定
  - テーマ設定（Light / Dark / Custom）に応じた背景色が出力画像に反映されるよう改善
  - エクスポート実行時に現在のスクロール位置がリセットされず保持・復元されるよう改善
- エクスポート処理およびスクロール位置保持を検証する単体テストを追加

## [0.10.0] - 2026-08-23

### Added

- `enableCrossRowMove` オプション（デフォルト: `true`）を追加：タスクバーのドラッグ時に行を跨いだ移動（縦方向の移動）を許可するかどうかを設定可能（`false` の場合は同一行内でのみ移動可能）
- デモ画面（`src/demo/main.ts`）に `enableCrossRowMove` の設定トグルおよび多言語ラベルを追加
- ガントチャート領域外またはタスクが存在しない行外へカーソルが移動した際のドラッグキャンセル・復帰機能を追加
- `TaskUpdateEventDetail` にプロパティを追加：`barX`, `barTop`, `barBottom`（タスクバー座標情報）、`isOutside`（チャート領域外判定フラグ）、`isCancel`（キャンセル判定フラグ）
- ドラッグキャンセルおよび行間移動制御の単体テスト（`src/__tests__/gantt-bar-drag-cancel.test.ts`）を追加

### Improved

- ドラッグ中の情報オーバーレイの表示位置計算をマウス座標追従からタスクバー基準（上下配置）へと改善し、ドラッグ中のタスクとの視認性を向上
- ガントチャートの表示領域外や有効な行が存在しない場所へドラッグした際、タスクバーが初期位置に戻り、オーバーレイが非表示になるよう挙動を改善。また、その位置でドロップされた場合は移動処理をキャンセルするように改善

## [0.9.1] - 2026-08-15

### Removed

- `devDependencies` から不要になった `@holiday-jp/holiday_jp` への依存を削除

### Changed

- デモ環境（`src/demo/`）およびテストにおける祝日判定を、内製の祝日判定モジュール（`src/demo/holidays.ts`）およびモック関数を利用する構成へ移行
- 祝日判定ロジックの単体テスト（`src/__tests__/holidays.test.ts`）を追加

## [0.9.0] - 2026-08-14

### Added

- デモページ（`src/demo/main.ts`）のヘッダーに npm パッケージおよび GitHub リポジトリへの外部リンクを追加
- `gantt-row` コンポーネントに `row-header-mouseleave` カスタムイベントのハンドリングを追加

### Changed

- パッケージを純粋な ES Module (`"type": "module"`) として再構成し、Vite 設定およびビルド出力を最適化
- パッケージマネージャーを pnpm 11 (`pnpm@11.21.0`) へ移行・更新
- `package.json` のメタデータ（`description`, `keywords`, `files` に `README.md` を追加）を拡充
- `README.md` および `README.en.md` にオンラインデモサイト（Vercel）へのリンクを追加

## [0.8.1] - 2026-07-05

### Added

- `BarHoverEventDetail` に `barBottom` プロパティ（バー下辺のY座標）を追加：ツールチップをバーの下方向に表示する際の位置計算に使用

### Improved

- タスクバーのツールチップが、バーが画面上部に近い場合はバーの下方向に表示されるように位置決定ロジックを改善。ツールチップの z-index も引き上げ、他の要素に隠れにくくなった
- タスクバーのクリックとドラッグを正しく区別するため、ドラッグ開始に3pxの移動閾値を導入。バーをクリックして選択する際に意図しない移動（スナップ単位への吸着）が発生しなくなった

## [0.8.0] - 2026-06-26

### Added

- `marker-dblclick` イベント（`MarkerDblClickEventDetail` 型定義）：マーカーのダブルクリック時に発火
- `marker-contextmenu` イベント（`MarkerContextMenuEventDetail` 型定義）：マーカーの右クリック時に発火
- `GanttMarker` に `fontSize` プロパティ（`MarkerFontSize` 型: `'xs'` | `'sm'` | `'md'` | `'lg'` | `'xl'`）を追加：マーカーラベルのフォントサイズを指定可能
- `GanttRow` に `selectedMarkerId` プロパティを追加：現在選択中（編集中）のマーカーを指定可能（選択時にパルスアニメーション・グローエフェクトが適用される）
- `customRendering.rowHeaderTooltip` を追加：行ヘッダーにマウスホバーした際にツールチップを表示する機能。文字列・HTMLElement・Lit TemplateResult を返す関数を設定可能。表示遅延は `tooltipDelay` を共有し、テーマに応じた配色が自動適用される

### Improved

- マイルストーンのホバー時にz-indexが正しく適用され、重なり順序が改善
- マーカーサイズがフォントサイズに応じて動的に調整されるように改善
- ツールチップがビューポートからはみ出さないよう位置自動調整を追加

## [0.7.0] - 2026-06-13

### Added

- Ctrl/Cmd + マウスホイールによるズームイン・ズームアウト機能を追加（`zoom` オプションで有効化）
- `zoomTo(value)` メソッド：指定した `pxPerDay`（月単位モードでは `pxPerMonth`）にズームレベルを設定
- `zoomToFit()` メソッド：全タスクが表示領域に収まるようズームレベルを自動調整
- `resetZoom()` メソッド：ズームをリセットし、`option` で設定された元のスケールに復元
- `zoom-change` イベント（`ZoomChangeEventDetail` 型定義）：ズーム変更時に `pxPerDay` / `pxPerMonth` を通知
- `zoom` オプション（`enabled`, `min`, `max`, `step`）：ズーム機能の有効化と制限値・倍率の設定
- `dependency.showConnectors` オプション：接続ポイント（丸印）の表示/非表示を制御（デフォルト: `true`）。`false` に設定するとバーのホバー時にコネクターが表示されなくなり、ドラッグによる依存関係の新規作成を無効化できる
- `dependency.showCriticalPath` オプション：依存関係グラフからクリティカルパス（最長チェーン）を自動計算し、該当するタスクバーと接続線を赤色でハイライト表示する機能を追加。テーマカラー `criticalPath` でハイライト色をカスタマイズ可能
- `getRowPositions()` メソッド：各行のY座標レイアウト情報（`top`, `height`, `bottom`）を取得

### Changed

- 画像/PDFエクスポートの分割時、`splitHeight` による分割位置が行の途中で切れないよう、行の境界に合わせて自動調整するように改善

### Fixed

- エクスポート時に現在時刻線（タイムインジケーター）およびバッジが出力画像に描画されてしまう問題を修正
- エクスポート時にホスト要素の `border-radius` と `border` が出力画像に影響する問題を修正

## [0.6.0] - 2026-06-06

### Added

- ガントチャートの行マーカー（マイルストーン等）が重なる場合に、自動的にマルチレーン配置するレイアウト機能を実装
- 同一行にある複数選択されたタスクを、まとめて別の行へ垂直移動できる機能を追加
- ガントバーにホバーした際、近接する接続線のみを表示するプロキシミティベースのコネクタ表示切替機能を追加
- GitHub Release 自動化ワークフロー（`.github/workflows/release.yml`）および設定ファイルを追加

## [0.5.3] - 2026-05-30

### Security

- ツールチップのカスタムレンダリングで使用していた `unsafeHTML` を削除し、文字列コンテンツは `textContent` で安全に挿入するように変更（XSS 防止）
- ドラッグ情報オーバーレイの `innerHTML` 直接代入を Lit の `render()` + `html` テンプレートリテラルに置換し、自動エスケープを有効化
- カレンダーヘッダーのカスタムコンテンツ注入（`injectCustomContent`）で使用していた `innerHTML` を `textContent` に変更

### Fixed

- 外部からドロップされたタスクデータ（`handleExternalTaskDrop`）に対して、必須フィールド（`id`, `name`, `start`, `end`）の存在・型検証および `Date` 変換のバリデーションを追加
- エクスポート機能（`gantt-chart-export.ts`）に残っていたデバッグ用 `console.log` を削除

## [0.5.2] - 2026-05-24

### Changed

- パッケージ互換性とバンドルサイズ最適化のため、`lodash` から `lodash-es` に移行
- 祝日判定用パッケージ `@holiday-jp/holiday_jp` を `dependencies` から `devDependencies` へ移動し、利用側のインストール容量を削減
- デモビルドの出力先を `dist-demo` に分離し、ライブラリ成果物（`dist`）との混在を防止
- `package.json` にパブリック公開用のスコープ設定を追加し、英語ドキュメント `README.en.md` をパッケージに同梱

### Fixed

- ビルド出力される型定義ファイル（`.d.ts`）内で、パスエイリアス（`@/`）がそのまま残ってしまい、利用側でコンパイルエラーになる問題を解消するため、すべてのインポートを相対パスに修正

## [0.5.1] - 2026-05-23

### Fixed

- 曲線（S字）モードの接続線で、開始と終了のX座標が同じ場合にただの垂直線になっていた問題を修正し、直線モードと同様にS字（クランク状）に回り込むように描画するよう改善
- ドラッグ中の情報オーバーレイがドラッグ中タスクバーに追従するよう改善

## [0.5.0] - 2026-05-20

### Added

- キーボード操作のサポート（矢印キーによるナビゲーション・選択、Shift+矢印キーによるタスク移動、Delete/Backspaceキーによる削除）
- `keyboard` オプション（`enabled`, `moveStep`）
- `task-delete` イベント（`TaskDeleteEventDetail` 型定義）
- `MoguchartLocale` に `timeUnitDateFormat` フィールドを追加（時間単位モードの日付フォーマット）
- `ThemeColorPalette` に `showTimeDateLine` フィールドを追加（時間単位モードの日付区切り罫線色）

## [0.1.0] - 2025-05-18

### Added

- ガントチャート Web Component の初回リリース
- Lit ベースのフレームワーク非依存アーキテクチャ（Vue / React / Angular / Svelte 等で利用可能）
- タスクバーのドラッグ＆ドロップによる移動・リサイズ
- 日・週・月・年単位のタイムスケール切り替え
- 日本の祝日表示（`@holiday-jp/holiday_jp`）
- PDF / 画像エクスポート機能（`jspdf` / `html2canvas-pro`）
- UMD / ESM 両形式のビルド出力
- TypeScript 型定義の同梱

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
