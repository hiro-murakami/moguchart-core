# @mogura/moguchart-core

![demo-light.png](https://raw.githubusercontent.com/hiro-murakami/qiita-content/main/images/moguchart-core-introduction/demo-light.png)

[English](./README.md) | [Demo](https://moguchart-core.vercel.app/)

Vue, React, Angular, Svelte など、どのフレームワークでも動作する、軽量で高機能な Web Components 製ガントチャートコンポーネントです。Lit で構築されています。

- **デモ**: [https://moguchart-core.vercel.app/](https://moguchart-core.vercel.app/)
- **npm パッケージ**: [@mogura/moguchart-core](https://www.npmjs.com/package/@mogura/moguchart-core)

## 特徴

- 🚀 **フレームワーク非依存 ＆ 外部ランタイム依存ゼロ**: Web Components (Custom Elements) として実装され、`lit`（ピア依存）以外の外部ランタイム依存を持たない超軽量設計であらゆるフレームワーク環境で動作します（Node16 / NodeNext の厳格な ESM 型解決にも対応）。
- ⚡ **縦・横2軸の仮想スクロール ＆ スパース背景描画**: 行方向（Y軸）だけでなくタイムライン横方向（X軸：`calendar.virtualScrollX`）の仮想スクロールとスパース背景描画により、数百行×複数年にわたる大規模データでもスムーズに動作します。
- ↩️ **操作履歴管理 (Undo / Redo)**: コマンドパターンによる直感的な履歴管理。タスクの新規作成・移動・リサイズ・進捗変更・期限変更・削除、行の並び替え、依存関係の作成・更新・削除、グリッドセル編集など主要な編集操作の取り消し・やり直しを完全サポート（`Ctrl+Z` / `Ctrl+Y` 対応）。
- 🔍 **包括的なズーム制御 ＆ セマンティック・ズーム (`option.zoom.semanticScale`)**: パーセンテージ（50%〜200%）やスケール倍率（0.5〜2.0）に基づく拡大縮小（カレンダー列幅・行ヘッダー幅・タスクバー高さ・フォントサイズ `--moguchart-font-scale` の一括連動）に加え、連続ズームに応じて **`Month ⇄ Week ⇄ Day ⇄ Hour` の時間軸粒度とスナップ間隔をアンカー位置を維持したまま自動切替するセマンティック・ズーム** に対応。ショートカットキー（`Ctrl/Cmd + + / - / 0`）、ホイール操作、およびタッチデバイスの2本指ピンチズームに対応。
- 📱 **タッチデバイス（タブレット・モバイル）最適化 (`option.touch`)**:
  - 1本指の通常スワイプによる自然なチャートスクロールと、タスクバーのロングプレス（長押し）によるドラッグ移動の自動判別
  - 2本指ピンチイン・ピンチアウトによるアンカー位置維持スムーズズーム（`zoomToPercentAtPoint`）
  - タッチ選択時のリサイズハンドル・依存関係コネクタ・進捗ノブのヒット領域拡大と視覚インジケーター表示、および微振動（Haptic）フィードバック対応
- 🖱️ **インタラクティブ**:
  - タイムライン空白領域での `Alt(Option) + ドラッグ` またはダブルクリックによる新規タスク直接作成（`option.taskCreation` / `task-create` イベント）
  - ドラッグ＆ドロップによるタスク移動（行間移動・ビューポート端オートスクロール `autoScrollOnDrag` 対応）
  - ハンドル操作による期間リサイズ
  - ドラッグ＆ドロップによる行の並び替え
  - 列ヘッダーの幅リサイズおよびドラッグ＆ドロップによる列の並び替え（`column-reorder`）
  - 矩形範囲選択（ラバーバンドドラッグ選択）による複数タスク一括選択（Shift/Ctrl/Cmdキーでの追加選択対応）
  - 複数タスクの選択＆一括ドラッグ（Ctrl/Cmd + クリック、矩形選択）
  - ダブルクリック（`contentTarget` で行名DOM要素の直接参照に対応）や右クリックイベントのハンドリング
- 🎨 **高度なカスタマイズ**:
  - タスクバー、行ヘッダー、四半期/月/週/日/時間カレンダーセル、ツールチップ、ドラッグ情報のコンテンツを自由にレンダリング可能（第2引数コンテキスト `{ isExporting, theme, option, ... }` 受け渡し対応）
  - タスクバー名ラベルの柔軟な配置制御（`labelPosition: 'inside' | 'right' | 'left' | 'auto'`）に加え、長期間バーの横スクロール時にラベルが可視左端へ追従する **Sticky ラベル (`option.bar.stickyLabel`)** に対応
  - カーソル位置追従（`position: 'cursor'`）・画面端クランプ・ホバー維持インタラクティブ化（`interactive`, `hideDelay`）・祝日名標準表示（`showHolidayTooltip`）・`hideTooltip()` を備えた **強化ツールチップ基盤 (`option.tooltip`)**
  - ライト/ダーク/システムテーマの切り替え＋カスタムカラーテーマ
  - タスクバーの塗りつぶしパターン（ストライプ、ドット、チェッカーボードなど13種類）
  - CSS 変数および Shadow DOM **`::part()`** 公開パーツ（`bar`, `bar-label`, `row`, `row-header`, `grid-cell`, `calendar`, `tooltip`, `minimap` 等）による柔軟な外部スタイリング
- 🔗 **依存関係の対話的操作 ＆ 自動スケジューリング**:
  - 4種類の標準依存関係タイプ（`FS`: 終了-開始、`SS`: 開始-開始、`FF`: 終了-終了、`SF`: 開始-終了）およびラグ・リード期間（`lag`: 分単位）を `GanttDependencyLink` で指定可能（文字列タスクIDとも100%後方互換）
  - トポロジカルソートによる **自動スケジューリング（Auto-Scheduling）** に対応（`autoSchedule`, `scheduleMode: 'push-only' | 'strict'`, `respectMovable`）。`option.calendar` の稼働日設定（`calendarMode`, `nonWorkingDays`, `isHoliday`）と連動した非稼働日スキップと実稼働期間・ラグ維持、ドラッグ移動・リサイズ、複数選択移動、キーボード移動、グリッドのインラインセル編集、および `chart.autoSchedule()` メソッドと完全連動
  - タスク間の依存関係を矢印付き直線・曲線（直角折れ線/ベジェ曲線）で左右端エンドポイントに応じて可視化
  - 依存関係線のクリック選択・ハイライト表示に加え、**組み込み依存関係編集ポップオーバー ＆ 線上の編集（鉛筆）ボタン** による種別（`FS` / `SS` / `FF` / `SF`）・ラグ期間の対話的変更（`dependency-edit` / `dependency-update` イベント、`updateDependency()` メソッド対応）およびダブルクリック・右クリック（`contextmenu`）イベントに対応
  - 選択中の線上の削除「×」ボタンまたは `Delete` / `Backspace` キーによるワンクリック削除
  - クリティカルパス（最長チェーン）の自動検出＋ハイライト表示
- 📅 **柔軟なカレンダー ＆ 稼働日管理**:
  - 日単位 / 週単位 / 月単位の表示切り替えに加え、最上段への **四半期（Q1〜Q4）ヘッダー表示**（`showQuarters`）および会計年度開始月（`quarterStartMonth`: 1月始まり・4月始まり・10月始まり等）の設定に対応
  - タスクをカレンダー左右端へ移動・編集した際の **表示期間の自動拡張**（`autoExtend` / `calendar-range-change` イベント）に対応
  - ズームレベル（1日・1ヶ月あたりの幅）や表示期間の調整が可能
  - 現在時刻ラインの表示（バッジ付き、自動更新対応）
  - 稼働日計算モード（`calendarMode: 'calendar' | 'weekends' | 'weekends-holidays'`）、カスタム定休日曜日（`nonWorkingDays`）、および休日ごとの個別背景色・メタデータ返却に対応した祝日・休日判定ロジック（`isHoliday`）
  - ドラッグ移動時の実稼働日数維持（`preserveWorkingDaysOnDrag`）およびツールチップでの稼働日数併記
  - 週の始まり曜日の設定
  - ロケール対応（日本語・英語、カスタムロケールも可能）
- 🔤 **フォントサイズ倍率 (`fontScale`)**: `fontScale` オプションや CSS 変数 `--moguchart-font-scale` でチャート全体のフォントサイズを一括スケーリング。カレンダーヘッダーやタスクバーだけでなく、WBSツリートグルボタンやスペーサーの寸法も連動し、高DPIや高密度表示に最適化
- 🏁 **マイルストーン ＆ 期間ハイライト (`calendar.timeRanges`)**: チャート全体の縦線＋バッジ表示（`calendar.milestones`）、行内のひし形マイルストーンタスク（`task.type: 'milestone'`）に加え、スプリント期間やリリースフリーズなどを帯表示する **タイムライン期間ハイライト (`calendar.timeRanges`)**（斜線ハッチング／SVGパターン、ヘッダー追従ラベル、ミニマップ連動、`time-range-click` イベント）に対応
- ⚡ **イナズマ線（進捗線 / `option.progressLine`）**: 基準日に対して遅れているタスクを左へ、先行しているタスクを右へ折れ線で結ぶイナズマ線を描画。営業日ベースの進捗点計算、WBS 折りたたみ親行の自動集約、複数基準日の比較重ね描き（`lines`）、縦仮想スクロール最適化、頂点ツールチップ＆クリックイベント、`getProgressLineReport()` 集計 API をサポート
- 📏 **フロート／スラック計算＆可視化 (`option.float` / `'totalFloat'`・`'freeFloat'` 列)**: CPM の前方・後方パスにより `FS`/`SS`/`FF`/`SF` 依存関係＋ラグ・営業日カレンダー・`SNET`/`FNLT` 制約・期限を考慮した **Total Float（全余裕）** と **Free Float（自由余裕）**（負のフロート含む）を算出。タイムライン上のフロートバー（`'total' | 'free' | 'both'`）、ツールチップ、グリッド標準列（`'totalFloat'` / `'freeFloat'`）、および `getTaskFloats()` / `getTaskFloat()` API に対応
- 📍 **マーカー**: 行のタイムライン上に三角形アイコンとラベルで目印を表示
- 🗺️ **ミニマップ（Overview Minimap）**: チャート全体の鳥瞰プレビュー表示、ドラッグによるスクロール同期・パン操作、クリックジャンプ、ドラッグ移動・リサイズ、折りたたみ対応
- 📊 **タスク進捗管理**:
  - タスクバー上への進捗バー（オーバーレイ/下部・上部インジケーター）描画
  - ハンドル操作による直感的な進捗率のドラッグ編集（スナップ対応）
  - 進捗ラベル表示（配置カスタマイズ・カスタムフォーマット対応）
  - サマリータスク（親集計バー）への進捗ラベル自動表示および専用カスタム色（`summaryColor`）対応
  - 進捗変更イベント（`task-progress-change`）の発火
  - 行・プロジェクト全体の進捗率計算ユーティリティ関数
- 🧩 **プラグインアーキテクチャ・サブパスユーティリティ ＆ オーバーレイ描画スロット**: 外部ランタイム依存ゼロの設計に加え、DOM 登録副作用なしで純粋計算モジュールのみを読み込める `@mogura/moguchart-core/utils` サブパスエクスポート（gzip 約 26KB）、キャンセル可能な `before*` / `after*` ライフサイクルフック、`onViewportChange` フック、およびタイムライン上へのカスタムオーバーレイ描画スロット（`renderOverlay`）を提供
- 📷 **画像・マルチページPDFエクスポート（プラグイン）**: `@mogura/moguchart-plugin-export` による PNG 画像および A4/A3/Letter 複数ページタイル分割 PDF（行境界分割、カレンダーヘッダー＆行ヘッダー毎ページ再掲、巨大 Canvas 安全スケールガード、ズーム正規化 `normalizeZoom`）エクスポート
- 📊 **Excelタイムラインエクスポート（プラグイン）**: `@mogura/moguchart-plugin-excel` による工程表・タイムライン付き Excel (.xlsx) エクスポート（多言語 `ja`/`en`/`zh`、WBS 階層・左固定列連動、`workingDays`/`deadline`/`totalFloat`/`freeFloat`/`baselineStart`/`baselineEnd` 列対応、`respectFilter`/`respectCollapsed`、カスタム `nonWorkingDays`、`showTimeRanges`、土日祝日の色分け）
- ✨ **高度なインテグレーション**:
  - 外部からのドラッグ＆ドロップによるタスク作成、移動/コピーモード、スナップ機能
  - `GanttChartEventMap` による型付き `addEventListener` とタスク／行／マーカー共通の `meta` 拡張フィールド
  - ナビゲーション＆ビューポート API: `hitTest`, `selectTask`, `scrollToTask`, `scrollToDate`, `scrollToToday`, `scrollToRow`, `expandToRow`, `getViewportState`, `getRowPositions`
- 🌳 **WBS（階層ツリー・展開/折りたたみ）**:
  - `parentId` による無制限の親子階層構造
  - インデント表示と視認性に優れたインラインSVG開閉トグルボタン（▶/▼）
  - 配下の子タスクから自動計算されるサマリータスクバー（ブラケット形状）
  - サマリータスクバーの色設定（プロジェクト既定色および行単位の個別色指定）
  - 親行におけるサマリータスクと通常タスクの共存・同時描画
  - 子タスクの半透明化（フィルタアウト）に連動したサマリータスク・ベースラインの自動半透明化
  - 仮想スクロールやミニマップと完全に連動する折りたたみ
  - 階層を壊さない安全なD&D並び替え（子タスクのブロック連動移動・循環参照防止）
  - プログラムからの開閉操作（`toggleRowCollapse`, `collapseAll`, `expandAll`）
- 📈 **予実管理（Baseline / 計画 vs 実績）**:
  - タスクの当初計画（`task.baseline`）と実績日程を同一レーン上に同時描画
  - 3つの配置レイアウト（下部分割 `bottom` / 上部 `top` / 重ねて表示 `overlay`）
  - 遅延タスク（実績終了日 > 計画終了日）の自動検知と遅延アクセント線（`.task-delayed`）でのハイライト表示
  - ツールチップでの計画期間・進捗率および遅延/前倒し状況（多言語対応）の表示
  - WBSサマリータスクにおける配下子タスクの計画日程・進捗率の自動集計
  - 全体鳥瞰ミニマップ（2D Canvas）との同期描画
  - タスク遅延計算（`calculateTaskDelay`）およびプロジェクト予実統計集計（`calculateProjectBaselineSummary`）関数
- ⏰ **デッドライン（期限マーカー）＆ スケジュール制約**:
  - タスクごとの期限日時（`task.deadline`）をタイムライン上にマーカー＆破線コネクタとして描画し、ドラッグ＆ドロップによる期限変更（`task-deadline-change`、Undo/Redo 対応）が可能
  - 期限超過タスク（`task.end > task.deadline`）の自動ハイライト（`.task-overdue`）、超過日数バッジ（`+Xd`）表示、およびツールチップでの超過・残日数表示
  - 自動スケジューリングと連動するスケジュール制約（`SNET`: 指定日以降に開始 / `FNLT`: 指定日までに終了、`task.constraintType` / `task.constraintDate`）に加え、ドラッグ移動・リサイズ時の移動可能範囲ガイド（斜線シェード・境界ライン・ラベルバッジ）表示およびドロップ／`Shift+矢印キー`移動時の自動クランプ（`option.constraint`）に対応
  - 期限判定ユーティリティ関数（`calculateTaskDeadline`）およびグリッド標準組み込み `'deadline'` カラム対応
- 📋 **マルチカラムデータグリッド（WBS テーブル）**:
  - 行ヘッダー領域を本格的な複数列のテーブルとして表示・操作
  - 標準組み込みカラム（WBS番号 `wbs`、タスク名 `name`、開始日・開始月・開始日時 `startDate`/`startMonth`/`startDateTime`、終了日・終了月・終了日時 `endDate`/`endMonth`/`endDateTime`、期間 `duration`、稼働日 `workingDays`、進捗率 `progress`、期限 `deadline`）および表示モード（日・週・月・時間）に応じた自動ヘッダー名・フォーマット切り替え
  - サマリー行・複数タスク行の最小開始日〜最大終了日、カレンダー期間、加重平均進捗率を自動算出するほか、グリッド最下部への **スティッキー固定集計フッター行**（`option.grid.showFooter`）の表示に対応
  - **階層対応カラムソート**（`option.grid.sortable: true`、`column-sort` イベント）：カラムヘッダークリックで WBS 親子階層構造を保ったまま昇順・降順ソート（WBS 番号の自然順ソート対応）
  - **スプレッドシート風セル範囲選択 ＆ TSV コピー＆ペースト**（`option.grid.cellSelection: true`）：クリック・ドラッグ・`Shift+矢印キー` による矩形セル選択と、`Ctrl/Cmd+C` / `Ctrl/Cmd+V` による Excel / Google スプレッドシート互換の一括コピー＆ペースト（Undo/Redo 対応）
  - **インラインセル編集 ＆ 連続セル移動**（`option.grid.editable: true`）：ダブルクリックまたはクリック（または選択セルでの `Enter` / `F2`）による直接編集、`text` / `number` / `date` / `datetime` / `month` / `select` の組み込みエディタおよびカスタムエディタ関数、編集中に `Tab` / `Shift+Tab`（左右セル移動・行折り返し）や `Enter` / `Shift+Enter`（上下行の同一カラム移動）で読み取り専用セルを自動スキップして連続入力できるキーボードセルナビゲーション（`navigateCellEdit`）、単一タスクの `movable` / `resizable` / `progressResizable` 設定との自動連動、編集可能セル（`.grid-cell-editable`）と読み取り専用セル（`.grid-cell-readonly`）の視覚的区別、Undo/Redo 履歴連動、`cell-edit` イベントに対応
  - カスタムカラム（`field`、`valueGetter`、`valueSetter`、`formatter`、`renderCell`、`comparator`、`footerValueGetter`、`footerFormatter`、`renderFooterCell`）および `customRendering.cornerContent` との上下2段レイアウト共存
  - カラム境界ドラッグによる幅のリサイズ（`column-resize` イベント）、**左端へのカラムピン留め固定**（`pinned: 'left' | true`）、および **カラムヘッダーのドラッグ＆ドロップによる列の並び替え**（`reorderable`、`column-reorder` イベント）
  - グリッド領域とタイムライン領域のスプリッターリサイズ＆グリッド内独立横スクロール同期（トラックパッド横スワイプ、Shift+ホイール、ヘッダー上のホイールに対応）
- 🔎 **WBS 階層維持フィルタリング ＆ 検索 (`option.filter` / `setFilter`)**:
  - テキスト部分一致（行名・タスク名・WBSコード・グリッド列・任意フィールド）、進捗・遅延ステータス（`incomplete` / `completed` / `overdue` / `inProgress`）、タスク種別、期間範囲、カスタム述語関数を組み合わせた高速絞り込み
  - 一致行の WBS 祖先行を自動維持・展開して非一致行を隠す `'hide'` モードと、全行を維持しつつ非一致要素を減光する `'dim'` モードに対応（`filter-change` イベント対応）
- ♿ **WAI-ARIA アクセシビリティ対応**: `role="treegrid"`、`role="columnheader"`（`aria-sort` 連動）、`role="row"`（`aria-level` / `aria-expanded` / `aria-selected`）、タスクバーの `role="button"` / `role="progressbar"` および多言語 ARIA ラベル（`MoguchartLocale.aria`）を標準装備
- ⌨️ **キーボード操作**: 矢印キーでのナビゲーション・選択・Shift+矢印キーでのタスク移動・Deleteキーでのタスク/依存関係線削除・グリッドセルの矢印移動/範囲選択・`Ctrl/Cmd+C` / `Ctrl/Cmd+V` でのTSVコピー＆ペースト・グリッド編集中の `Tab`/`Shift+Tab`/`Enter`/`Shift+Enter` セル間移動・Undo/Redo・ズームショートカット

## パッケージ一覧（エコシステム）

Moguchart は柔軟なモノレポ構成となっており、用途やフレームワークに合わせてパッケージを選択できます：

| パッケージ | 説明 |
|---|---|
| **[@mogura/moguchart-core](https://www.npmjs.com/package/@mogura/moguchart-core)** | コア Web Component（Lit製）。フレームワーク非依存で単体動作します。 |
| **[@mogura/moguchart-react](https://www.npmjs.com/package/@mogura/moguchart-react)** | **公式 React ラッパー**。型安全な Props、イベント、ref を提供します。 |
| **[@mogura/moguchart-vue](https://www.npmjs.com/package/@mogura/moguchart-vue)** | **公式 Vue 3 ラッパー**。Composition API、リアクティブ Props、emits を提供します。 |
| **[@mogura/moguchart-plugin-export](https://www.npmjs.com/package/@mogura/moguchart-plugin-export)** | **公式エクスポートプラグイン**。高解像度 PNG および PDF 出力を提供します。 |
| **[@mogura/moguchart-plugin-excel](https://www.npmjs.com/package/@mogura/moguchart-plugin-excel)** | **公式 Excel プラグイン**。タイムライン付き工程表やタスク一覧の Excel (.xlsx) 出力を提供します。 |

---

## インストール

お使いの環境に合わせてインストールしてください：

```bash
# Core (Web Components / Vanilla JS)
pnpm add @mogura/moguchart-core

# React アプリケーションの場合
pnpm add @mogura/moguchart-react @mogura/moguchart-core

# Vue 3 アプリケーションの場合
pnpm add @mogura/moguchart-vue @mogura/moguchart-core
```

## APIリファレンス

詳細な API リファレンスは [API.ja.md](./packages/core/doc/API.ja.md) または [英語版 (API.md)](./packages/core/doc/API.md) を参照してください。

---

## React での使用例（公式ラッパー）

[`@mogura/moguchart-react`](./packages/react/README.ja.md) を使用すると、React の合成イベントや Props、`ref` を通じた命令的メソッド呼び出しが完全に型安全に動作します：

```tsx
import React, { useRef } from 'react'
import {
  GanttChart,
  type GanttChartElement,
  type GanttRow,
  type GanttChartOption,
  type TaskUpdateEventDetail,
} from '@mogura/moguchart-react'
import { ExportPlugin } from '@mogura/moguchart-plugin-export'

export default function App() {
  const chartRef = useRef<GanttChartElement>(null)

  const rows: GanttRow[] = [
    {
      id: 'row-1',
      name: '開発フェーズ',
      tasks: [
        {
          id: 'task-1',
          name: '要件定義',
          start: new Date('2026-04-01'),
          end: new Date('2026-04-10'),
          progress: 100,
        },
        {
          id: 'task-2',
          name: '実装',
          start: new Date('2026-04-11'),
          end: new Date('2026-04-25'),
          progress: 50,
        },
      ],
    },
  ]

  const option: GanttChartOption = {
    calendar: {
      start: new Date('2026-04-01'),
      end: new Date('2026-04-30'),
      pxPerDay: 40,
    },
    plugins: [new ExportPlugin()],
  }

  const handleTaskUpdate = (e: CustomEvent<TaskUpdateEventDetail>) => {
    console.log('タスクが更新されました:', e.detail)
  }

  const handleExportPng = async () => {
    await chartRef.current?.exportImage({ format: 'png', scale: 2 })
  }

  return (
    <div style={{ height: '600px' }}>
      <button onClick={handleExportPng}>PNGエクスポート</button>
      <GanttChart
        ref={chartRef}
        rows={rows}
        option={option}
        theme="light"
        onTaskUpdate={handleTaskUpdate}
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  )
}
```

---

## Vue 3 での使用例（公式ラッパー）

[`@mogura/moguchart-vue`](./packages/vue/README.ja.md) を使用すると、Composition API（`<script setup>`）でリアクティブな Props や Vue 標準のイベントハンドリング（`@task-update` 等）を直感的に扱えます：

```vue
<script setup lang="ts">
import { ref } from 'vue'
import {
  GanttChart,
  type GanttChartInstance,
  type GanttRow,
  type GanttChartOption,
  type TaskUpdateEventDetail,
} from '@mogura/moguchart-vue'
import { ExportPlugin } from '@mogura/moguchart-plugin-export'

const chartRef = ref<GanttChartInstance | null>(null)

const rows = ref<GanttRow[]>([
  {
    id: 'row-1',
    name: '開発フェーズ',
    tasks: [
      {
        id: 'task-1',
        name: '要件定義',
        start: new Date('2026-04-01'),
        end: new Date('2026-04-10'),
        progress: 100,
      },
    ],
  },
])

const option: GanttChartOption = {
  calendar: {
    start: new Date('2026-04-01'),
    end: new Date('2026-04-30'),
    pxPerDay: 40,
  },
  plugins: [new ExportPlugin()],
}

const handleTaskUpdate = (detail: TaskUpdateEventDetail) => {
  console.log('タスクが更新されました:', detail)
}

const handleExportPng = async () => {
  await chartRef.value?.exportImage({ format: 'png', scale: 2 })
}
</script>

<template>
  <div style="height: 600px;">
    <button @click="handleExportPng">PNGエクスポート</button>
    <GanttChart
      ref="chartRef"
      :rows="rows"
      :option="option"
      theme="light"
      @task-update="handleTaskUpdate"
      style="width: 100%; height: 100%;"
    />
  </div>
</template>
```

---

## Web Components (Vanilla JS) での使用例

フレームワークを使わずにプレーンな HTML / JavaScript で使用する場合：

```html
<!DOCTYPE html>
<html>
<head>
  <script type="module">
    import '@mogura/moguchart-core'

    const chart = document.querySelector('gantt-chart')
    chart.rows = [
      {
        id: 'row-1',
        name: 'タスクグループ 1',
        tasks: [
          {
            id: 'task-1',
            name: 'タスク 1',
            start: new Date('2026-04-01'),
            end: new Date('2026-04-10'),
          },
        ],
      },
    ]
    chart.option = {
      calendar: {
        start: new Date('2026-04-01'),
        end: new Date('2026-04-30'),
        pxPerDay: 40,
      },
    }

    chart.addEventListener('task-update', (e) => {
      console.log('Updated:', e.detail)
    })
  </script>
</head>
<body>
  <gantt-chart style="width: 100%; height: 500px;"></gantt-chart>
</body>
</html>
```

## 主要機能

### テーマ

ライト/ダーク/システムの3つのテーマモードをサポートしています。`customTheme` で個別のカラーを上書きすることも可能です。

```javascript
const option = {
  theme: 'dark', // 'light' | 'dark' | 'system'
  customTheme: {
    bg: '#1a1a2e',
    text: '#e0e0e0',
    currentTimeLine: '#ff6b6b',
  },
  // ...
}
```

### マイルストーン（縦線マイルストーン ＆ タスクレベルのマイルストーン）

1. **チャート縦線マイルストーン (`calendar.milestones`)**: チャート全体を貫く縦線とバッジを表示できます。マウスオーバーで透明度が変化するホバーエフェクト付きです。
2. **タスクレベルのマイルストーン (`task.type: 'milestone'`)**: 行内の個別タスクに `type: 'milestone'` を設定すると、タイムライン上にひし形（ダイヤモンド）シンボルとして描画されます。ドラッグ移動、依存関係線の接続、ミニマップ上のひし形描画、マルチカラムグリッド（期間・稼働日 `0日` 表示、開始日/終了日の同期編集）、および Excel エクスポート（`◆` マーク出力）と完全連動します。

```javascript
// 1. チャート縦線マイルストーン
option.calendar.milestones = [
  {
    id: 'ms-1',
    name: 'α版リリース',
    start: new Date('2025-04-08'),
    color: '#8b5cf6',
    width: 4,
  },
  {
    id: 'ms-2',
    name: '正式リリース',
    start: new Date('2025-05-01'),
    color: '#10b981',
  },
]

// 2. 行内のマイルストーンタスク (type: 'milestone')
option.bar = {
  milestoneColor: '#8b5cf6', // マイルストーンタスクの既定色 (デフォルト: '#8b5cf6')
}
const milestoneRow = {
  id: 'row-gate',
  name: '設計ゲートレビュー',
  tasks: [
    {
      id: 'task-ms-1',
      name: '設計承認完了',
      type: 'milestone',
      start: new Date('2025-04-15'),
      end: new Date('2025-04-15'),
      dependencies: ['task-design'],
    },
  ],
}
```

### タスクバーのラベル表示位置 (`labelPosition`)

チャート全体の `option.bar.labelPosition` または個別タスクの `task.labelPosition` で、タスク名ラベルの表示位置を制御できます（`'inside'` | `'right'` | `'left'` | `'auto'`）。`'auto'` を指定すると、バー幅が狭くて文字が収まらない場合のみ自動的にバーの右外側（`'right'`）へ退避します。

```javascript
const option = {
  bar: {
    labelPosition: 'auto', // 'inside' (デフォルト) | 'right' | 'left' | 'auto'
  },
  // ...
}
```

### 稼働日・カスタム休日設定 (`calendarMode` / `nonWorkingDays` / `isHoliday` / `preserveWorkingDaysOnDrag`)

`option.calendar` でプロジェクトの稼働日（営業日）ルールを一元設定できます。設定されたルールはカレンダー・行背景の着色、ツールチップの稼働日数併記、マルチカラムグリッドの `workingDays` 列、タスクドラッグ時の稼働日数維持、および自動スケジューリングのすべてに反映されます。

```javascript
const option = {
  calendar: {
    start: new Date('2026-04-01'),
    end: new Date('2026-05-31'),
    pxPerDay: 40,
    calendarMode: 'weekends-holidays', // 'calendar' (暦日, デフォルト) | 'weekends' | 'weekends-holidays'
    nonWorkingDays: [0, 6], // 非営業日とする曜日 (0=日曜 .. 6=土曜、デフォルト: [0, 6])
    preserveWorkingDaysOnDrag: true, // ドラッグ移動で休日を跨いだ際に元の実稼働日数を維持して終了日を自動伸縮
    // boolean または { name, color } オブジェクトを返却可能
    isHoliday: (date) => {
      if (date.getMonth() === 4 && date.getDate() === 5) {
        return { name: 'こどもの日', color: '#fee2e2' } // 休日ごとの個別背景色にも対応
      }
      return false
    },
  },
}
```

### マーカー

各行の `markers` プロパティにマーカーの配列を渡すことで、タイムライン上に三角形アイコンとラベルを表示できます。

```javascript
const rows = [
  {
    id: 'row-1',
    name: 'タスクA',
    tasks: [/* ... */],
    markers: [
      {
        id: 'marker-1',
        name: 'レビュー期限',
        date: new Date('2025-04-10'),
        anchor: 'end',
        type: 'triangle-right',
        color: '#ef4444',
      },
    ],
  },
]
```

### タスクバーのパターン

タスクバーに13種類の塗りつぶしパターンを適用できます。プリセット定数も用意されています。

```javascript
import { PATTERN_DIAGONAL_STRIPE } from '@mogura/moguchart-core'

const task = {
  id: 't-1',
  name: 'WIP',
  start: new Date('2024-01-01'),
  end: new Date('2024-01-05'),
  style: 'background-color: #60a5fa',
  pattern: PATTERN_DIAGONAL_STRIPE, // プリセット使用
  // または直接指定:
  // pattern: { type: 'checkerboard', color: '#ffffff80' }
}
```

利用可能なパターン: `diagonal-stripe` `diagonal-stripe-thin` `diagonal-stripe-thick` `diagonal-stripe-reverse` `vertical-stripe` `horizontal-stripe` `checkerboard` `dots` `dots-dense` `triangle` `circle` `grid` `diagonal-grid`

### 行の並び替え

`enableRowReordering: true` でドラッグ＆ドロップによる行の並び替えが有効になります。

```javascript
const option = {
  enableRowReordering: true,
  // ...
}

chart.addEventListener('row-reordered', (e) => {
  console.log('並び替え後の行データ:', e.detail.rows)
})
```

### 行を跨いだタスク移動の制御 (enableCrossRowMove)

デフォルトでは、タスクバーを上下にドラッグすることで別の行へ移動できます（`enableCrossRowMove: true`）。`false` に設定すると同一行内での日付移動のみに制限されます。

```javascript
const option = {
  enableCrossRowMove: false, // 行間移動を無効化（横方向の移動のみに限定）
  // ...
}
```

### 複数タスクの選択＆一括操作

`Ctrl`（Mac: `Cmd`）キーを押しながらタスクバーをクリックして複数選択し、一括でドラッグ移動できます。

```javascript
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

### スナップ機能

`snapDuration`（分単位）でタスクのドラッグ時のスナップ間隔を制御できます。月表示モード（`pxPerMonth` 指定時）では、スナップは自動的に月単位になります。

```javascript
const option = {
  snapDuration: 60, // 1時間ごとにスナップ (デフォルト: 1440 = 1日)
  // ...
}
```

### 表示モード

#### 週表示モード

`calendar.showWeeks: true` で週番号表示の2段カレンダーになります。`pxPerDay` が20未満の場合は自動的に有効化されます。

```javascript
const option = {
  calendar: {
    start: new Date('2025-01-01'),
    end: new Date('2025-12-31'),
    pxPerDay: 15,
    showWeeks: true,
    weekStartDay: 1, // 1=月曜始まり (デフォルト)
    weekFormat: (weekNum) => `W${weekNum}`,
  },
}
```

#### 月表示モード

`calendar.pxPerMonth` を設定すると、各月が等幅で表示される月単位ビューになります。

```javascript
const option = {
  calendar: {
    start: new Date('2025-01-01'),
    end: new Date('2027-12-31'),
    pxPerDay: 1,
    pxPerMonth: 120, // 1ヶ月あたり120px
    showMonthsRow: true, // 上段=年、下段=月の2段ヘッダー
  },
}
```

#### 四半期（Q1〜Q4）ヘッダー ＆ 会計年度設定 (`showQuarters` / `quarterStartMonth`)

`calendar.showQuarters: true` を設定すると、カレンダー最上段に四半期（Q1〜Q4）ヘッダーを表示できます。`quarterStartMonth` で会計年度の開始月（`1`=暦年、`4`=4月始まり日本年度、`10`=10月始まり米国年度など）を指定できます。

```javascript
const option = {
  calendar: {
    start: new Date('2026-04-01'),
    end: new Date('2027-03-31'),
    pxPerDay: 20,
    showQuarters: true, // 四半期ヘッダーを表示 (デフォルト: false)
    quarterStartMonth: 4, // 4月始まり (FY2026 Q1〜Q4)
    quarterTextAlign: 'center', // 'left' | 'center' | 'right'
    // quarterFormat: (q, fy) => `FY${fy} 第${q}四半期`, // カスタムラベルフォーマット
  },
}
```

#### ドラッグ時の端オートスクロール ＆ カレンダー期間の自動拡張 (`autoScrollOnDrag` / `autoExtend`)

タスクのドラッグ中やリサイズ中にビューポート端へ近づくと自動的にスクロール（`autoScrollOnDrag: true`）するほか、`autoExtend` を有効化するとタスクをカレンダー左右端へ移動・編集した際に表示期間（`calendar.start` / `calendar.end`）を自動的に拡張できます。

```javascript
const option = {
  calendar: {
    start: new Date('2026-04-01'),
    end: new Date('2026-04-30'),
    pxPerDay: 40,
    virtualScrollX: true, // 横方向（X軸）の仮想スクロールを有効化 (デフォルト: true)
    autoScrollOnDrag: true, // ドラッグ時のビューポート端自動スクロール (デフォルト: true)
    autoExtend: {
      enabled: true,
      extendDays: 7, // 日単位モード時の1回あたり拡張日数 (デフォルト: 7)
      extendMonths: 1, // 月単位モード時の1回あたり拡張月数 (デフォルト: 1)
      edgeThresholdPx: 40, // 端からの判定マージン px (デフォルト: 40)
    },
  },
}

// カレンダー期間が自動拡張された際のイベント
chart.addEventListener('calendar-range-change', (e) => {
  const { start, end, previousStart, previousEnd, direction } = e.detail
  console.log(`カレンダー期間が拡張されました (${direction}):`, start, '〜', end)
})
```

### タッチデバイス（タブレット・モバイル）操作最適化 (`option.touch`)

タブレットやスマートフォンなどのタッチ画面において、1本指の通常スワイプによるスクロールと、タスクバーの長押し（ロングプレス）によるドラッグ移動を自動で判別します。また、2本指でのピンチイン・ピンチアウトによるスムーズなズーム操作に対応しています。

```javascript
const option = {
  zoom: { enabled: true },
  touch: {
    enabled: true, // タッチ最適化を有効化 (デフォルト: true)
    longPressDelay: 250, // タスク移動開始までの長押し待機時間 ms (デフォルト: 250)
    moveSlop: 8, // 長押し成立前にスクロールとみなす移動閾値 px (デフォルト: 8)
    pinchZoom: true, // 2本指ピンチイン・ピンチアウトによるズーム (未指定時は zoom.enabled に準拠)
    hapticFeedback: false, // 長押し確定時の微振動フィードバック (デフォルト: false)
  },
}
```

### フォントサイズ倍率 (`fontScale`)

`fontScale` オプション（または CSS カスタムプロパティ `--moguchart-font-scale`）を指定することで、ガントチャート全体のフォントサイズを一括で拡大・縮小できます。

チャートの表示倍率（ズーム）に合わせて文字の大きさを連動させたい場合や、高密度・コンパクトな一覧表示を作成したい場合に最適です。

```javascript
const option = {
  // フォントサイズを80%に縮小
  fontScale: 0.8,
  // ...
}
```

CSS 変数から制御することも可能です：

```css
gantt-chart {
  --moguchart-font-scale: 0.85;
}
```

フォント倍率はカレンダーヘッダー（年月・週・日・時・バッジ）、行ヘッダー、WBSコードバッジ、ツリー開閉トグル、タスクバーラベル、進捗率ラベル、マーカー、ツールチップ、ドラッグ情報オーバーレイに自動反映されます。

### 依存関係線の設定 ＆ 自動スケジューリング

`dependency` オプションで依存関係線の表示や操作、および先行タスク変更時の自動スケジューリング（カスケード移動）をカスタマイズできます。

- `task.dependencies` の各要素には、シンプルなタスクID文字列（`'task-1'`：`FS` / ラグ `0` として扱われます）または拡張オブジェクト `GanttDependencyLink`（`{ taskId: 'task-1', type: 'FS' | 'SS' | 'FF' | 'SF', lag: 1440 }`、`lag` は分単位）を指定できます。
- 線のクリック・ダブルクリック・右クリック（`dependency-click`）、選択（`dependency-select`）、選択時の削除「×」ボタンや `Delete` / `Backspace` キーによる直感的な削除に対応しています。

```javascript
const rows = [
  {
    id: 'row-1',
    name: 'バックエンド開発',
    tasks: [
      { id: 't-1', name: 'スキーマ設計', start: new Date('2026-04-01'), end: new Date('2026-04-05') },
      {
        id: 't-2',
        name: 'API実装',
        start: new Date('2026-04-06'),
        end: new Date('2026-04-12'),
        // タスクID文字列、または GanttDependencyLink ({ taskId, type: 'FS' | 'SS' | 'FF' | 'SF', lag }) を指定可能
        dependencies: [{ taskId: 't-1', type: 'FS', lag: 1440 }], // +1日 (1440分) のラグ
      },
    ],
  },
]

const option = {
  calendar: {
    start: new Date('2026-04-01'),
    end: new Date('2026-04-30'),
    pxPerDay: 40,
    calendarMode: 'weekends-holidays', // 'calendar' (暦日, デフォルト) | 'weekends' (非営業曜日除外) | 'weekends-holidays' (非営業曜日・祝日除外)
    // nonWorkingDays: [0, 6], // 非営業曜日 (デフォルト: 土日 [0, 6])
    // isHoliday: (date) => false, // 祝日・休日判定関数 (boolean または { name, color } を返却)
  },
  dependency: {
    lineStyle: 'orthogonal', // 接続線の形状 ('orthogonal': 角丸直角折れ線, 'curve': ベジェ曲線)
    cornerRadius: 8, // 直角折れ線時の角丸半径 (px)
    showArrows: true, // 矢印を表示するかどうか (デフォルト: true)
    arrowSize: 10, // 矢印の大きさ (px、デフォルト: 8)
    showConnectors: true, // コネクター接続ポイント（丸印）を表示するかどうか (デフォルト: true)
    showCriticalPath: true, // クリティカルパス（最長チェーン）を自動計算しハイライト表示
    creatable: true, // コネクタからのドラッグによる依存関係作成を許可 (デフォルト: true)
    deletable: true, // 依存関係の削除を許可 (デフォルト: true)
    showDeleteButton: true, // 選択時の削除「×」ボタンを表示 (デフォルト: true)
    enableEditPopover: true, // ダブルクリックまたは編集ボタンで組み込み依存関係編集ポップオーバーを表示 (デフォルト: true)
    showEditButton: true, // 選択時の編集（鉛筆）ボタンを表示 (デフォルト: enableEditPopover !== false)
    editPopoverTrigger: 'dblclick', // 編集トリガー ('dblclick' | 'click'、デフォルト: 'dblclick')
    autoSchedule: true, // 先行タスク変更時に後続タスクを自動カスケード移動 (デフォルト: false)
    scheduleMode: 'push-only', // 'push-only' (制約違反時のみ押し出し) | 'strict' (常に厳密追従)
    respectMovable: true, // movable: 'none' | 'y' のタスクを自動移動対象から除外 (デフォルト: true)
  },
  // ...
}

// プログラムから全依存関係または指定タスク起点で自動スケジューリングを実行
const updatedTaskIds = chart.autoSchedule()

// 依存関係の選択・編集・更新・削除イベント
chart.addEventListener('dependency-select', (e) => {
  console.log('選択された依存関係:', e.detail.selected)
})
chart.addEventListener('dependency-edit', (e) => {
  console.log('編集アクション:', e.detail.sourceTaskId, '->', e.detail.targetTaskId)
  // e.preventDefault() を呼ぶ（または enableEditPopover: false）と独自ダイアログを開けます
})
chart.addEventListener('dependency-update', (e) => {
  console.log('更新された依存関係:', e.detail.previousDependency, '->', e.detail.dependency)
})
chart.addEventListener('dependency-delete', (e) => {
  console.log('削除された依存関係:', e.detail.sourceTaskId, '->', e.detail.targetTaskId)
})

// プログラムから依存関係の種別・ラグを更新（Undo/Redo・自動スケジュール対応）
chart.updateDependency('t-1', 't-2', { type: 'SS', lagDays: 2 })
```

### タイムライン上での新規タスク作成 (`option.taskCreation`)

`option.taskCreation` を有効にすると、タイムラインの空白領域を `Alt(Option) + ドラッグ`（またはダブルクリック）することで直感的に新しいタスクを作成できます（Undo / Redo 履歴 `'task-create'` および `beforeTaskCreate` / `afterTaskCreate` プラグインフック対応）。

```javascript
const option = {
  taskCreation: {
    enabled: true,
    trigger: 'alt-drag-or-dblclick', // 'alt-drag-or-dblclick' (デフォルト) | 'alt-drag' | 'dblclick' | 'drag'
    defaultTaskName: '新規タスク',
    defaultBarColor: '#3b82f6',
    allowOnSummaryRow: false,
    // 任意: 作成されるタスクの初期値をカスタマイズ
    createTask: ({ row, start, end }) => ({
      id: `task-${Date.now()}`,
      name: `${row.name} の作業`,
      progress: 0,
    }),
  },
}

chart.addEventListener('task-create', (e) => {
  const { task, rowId, source } = e.detail
  console.log(`行 ${rowId} にタスクが作成されました (${source}):`, task)
})
```

### タスク進捗管理

各タスクの `progress` プロパティ（`0` 〜 `100`）を設定することで、タスクバー上に進捗状況を視覚的に表示できます。`editable: true` を設定すると、進捗ハンドルのドラッグによる直感的な進捗率変更が可能になります。また、`showLabel: true` の場合、サマリータスクにも自動的に進捗ラベルが表示されます。

```javascript
import {
  clampProgress,
  calculateRowProgress,
  calculateWeightedRowProgress,
  calculateProjectProgress,
} from '@mogura/moguchart-core'

const option = {
  progress: {
    enabled: true,
    editable: true, // ドラッグによる進捗編集を有効化
    color: '#3b82f6', // 通常タスクの進捗バー色
    summaryColor: 'rgba(255, 255, 255, 0.35)', // サマリータスク専用の進捗バー色
    showLabel: true, // 進捗ラベルを表示 (例: "50%")
    showSummaryLabel: true, // サマリータスクにも進捗ラベルを表示するかどうか (デフォルト: true)
    labelPosition: 'inside', // 'inside' | 'right' | 'left' | 'center'
    snapStep: 5, // 5%刻みでスナップ
    indicatorPosition: 'full', // 'full' | 'bottom' | 'top'
  },
}

// 進捗変更イベント
chart.addEventListener('task-progress-change', (e) => {
  const { task, progress, originalProgress, cancelled } = e.detail
  console.log(`Task ${task.id}: ${originalProgress}% -> ${progress}%`)
})

// 行・プロジェクト全体の進捗率計算
const rowSimpleAvg = calculateRowProgress(row)
const rowWeightedAvg = calculateWeightedRowProgress(row)
const projectWeightedAvg = calculateProjectProgress(rows)
```

### 矩形範囲選択（ラバーバンド選択）

チャートの空白背景領域をマウスでドラッグすることで、矩形に重なる複数のタスクバーを一括選択できます。
`Shift`、`Ctrl`、または `Cmd` キーを押しながらドラッグすると、既存の選択を保持したまま追加選択できます。

```javascript
const option = {
  selection: {
    marquee: true, // 矩形範囲選択を有効化 (デフォルト: true)
    borderColor: '#3b82f6', // 選択枠線の色 (オプション)
    backgroundColor: 'rgba(59, 130, 246, 0.15)', // 選択背景色 (オプション)
  },
}

// バー選択変更イベント
chart.addEventListener('bar-selection-change', (e) => {
  console.log('Selected task IDs:', e.detail.selectedIds)
})
```

### ミニマップ（Overview Minimap）

チャート全体のタスク配置やマイルストーンを鳥瞰できるフローティング小窓型のミニマップを表示できます。

```javascript
const option = {
  minimap: {
    enabled: true,
    width: 240,
    preserveAspectRatio: true,
    resizable: true,
    collapsible: true,
    collapsed: false,
    position: { right: 16, bottom: 16 }, // 右下基準の初期位置 (px)
    opacity: 0.85,
  },
}

// ミニマップの操作イベント
chart.addEventListener('minimap-move', (e) => console.log('位置変更:', e.detail.position))
chart.addEventListener('minimap-resize', (e) => console.log('サイズ変更:', e.detail.width, e.detail.height))
chart.addEventListener('minimap-collapse', (e) => console.log('折りたたみ変更:', e.detail.collapsed))
```

### ロケール

ツールチップやドラッグオーバーレイの表示文字列を変更できます。`jaLocale`（デフォルト）と `enLocale` が内蔵されています。`MoguchartLocale` インターフェースを実装することでカスタムロケールも作成可能です。

```javascript
import { enLocale } from '@mogura/moguchart-core'

const option = {
  locale: enLocale,
  // ...
}
```

カスタムロケールの実装例（フランス語の場合）:

```typescript
import type { MoguchartLocale } from '@mogura/moguchart-core'

const frLocale: MoguchartLocale = {
  monthFormat: 'MMM YYYY',
  monthRowFormat: 'MMM',
  dateFormat: (d) => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`,
  timeUnitDateFormat: (d) =>
    `${d.getDate()} ${['jan', 'fév', 'mar', 'avr', 'mai', 'jun', 'jul', 'aoû', 'sep', 'oct', 'nov', 'déc'][d.getMonth()]} ${d.getFullYear()}`,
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
  tooltip: {
    duration: (d) => `Durée: ${d} jour${d > 1 ? 's' : ''}`,
    progress: (p) => `Progression: ${p}%`,
  },
  dragOverlay: {
    noTitle: 'Sans titre',
    moveTo: (name) => `Déplacer vers: ${name}`,
    movingTasks: (c) => `Déplacement de ${c} tâche${c > 1 ? 's' : ''}`,
  },
}
```

### WBS（階層ツリー・展開/折りたたみ・サマリータスク）

各行に `parentId` を指定するだけで、無制限の階層ツリー（大工程 ＞ 中工程 ＞ タスク）を構築できます。
親行には自動的に開閉トグルボタン（▼/▶）が表示され、配下の子タスクから自動計算されたサマリータスクバー（ブラケット形状）が描画されます。親行自身に通常タスクが存在する場合、上段にサマリータスク、下段に通常タスクが並んで表示されます。

```javascript
const rows = [
  {
    id: 'project-1',
    name: 'プロジェクト Alpha',
    parentId: null,
    tasks: [], // autoSummary: true により配下タスクから自動集計
  },
  {
    id: 'task-1-1',
    name: '要件定義',
    parentId: 'project-1',
    tasks: [
      {
        id: 't-1',
        name: 'ヒアリング',
        start: new Date('2025-04-01'),
        end: new Date('2025-04-10'),
        progress: 100,
      },
    ],
  },
  {
    id: 'task-1-2',
    name: '基本設計',
    parentId: 'project-1',
    tasks: [
      {
        id: 't-2',
        name: '設計書作成',
        start: new Date('2025-04-11'),
        end: new Date('2025-04-25'),
        dependencies: ['t-1'],
        progress: 50,
      },
    ],
  },
]

const option = {
  tree: {
    enabled: true, // ツリー表示を有効化 (デフォルト: true)
    indentWidth: 16, // レベルあたりのインデント幅 (px)
    showToggleIcon: true, // 開閉トグルアイコン (デフォルト: true)
    showWbsCode: true, // "1", "1.1" 等のWBS番号を表示
    autoSummary: true, // 子タスクから期間・進捗率を自動集計
    summaryColor: '#334155', // サマリータスクバーの既定色 (行側の summaryColor で個別上書き可能)
  },
}

// 折りたたみ切り替えイベント
chart.addEventListener('row-toggle-collapse', (e) => {
  const { rowId, collapsed } = e.detail
  console.log(`行 ${rowId} が ${collapsed ? '折りたたまれました' : '展開されました'}`)
})
```

### 予実管理（Baseline / 計画 vs 実績の比較可視化）

タスクに当初計画（`task.baseline`）を設定することで、計画日程と現在の実績日程を視覚的に比較できます。
行の高さや仮想スクロールのキャッシュ計算を崩さず、実績バーの下部または上部・背後にスマートにレイアウトされます。

```javascript
import { calculateTaskDelay, calculateProjectBaselineSummary } from '@mogura/moguchart-core'

const rows = [
  {
    id: 'row-1',
    name: '機能開発',
    tasks: [
      {
        id: 'task-1',
        name: 'UIコンポーネント実装',
        start: new Date('2026-04-01'),
        end: new Date('2026-04-14'), // 実績: 4/14まで延長
        progress: 80,
        baseline: {
          start: new Date('2026-04-01'),
          end: new Date('2026-04-10'), // 計画: 4/10完了予定だった（4日遅延）
          progress: 100,
        },
      },
    ],
  },
]

const option = {
  baseline: {
    enabled: true, // ベースライン表示を有効化 (デフォルト: false)
    position: 'bottom', // 'bottom' (下部分割) | 'top' (上部) | 'overlay' (重ねて表示)
    highlightDelay: true, // 実績が計画を超過した場合にハイライト表示 (デフォルト: true)
    delayColor: '#ef4444', // 遅延ハイライト色
    showTooltip: true, // ツールチップに計画日程と遅延日数を表示 (デフォルト: true)
    autoSummary: true, // WBS親タスクに子タスクの計画日程を自動集計 (デフォルト: true)
  },
}

// 個別タスクの遅延・前倒し計算
const delayInfo = calculateTaskDelay(rows[0].tasks[0])
console.log(`遅延判定: ${delayInfo.isDelayed}, 遅延日数: ${delayInfo.delayDays}日`)

// プロジェクト全体の予実統計サマリー
const summary = calculateProjectBaselineSummary(rows)
console.log(`計画タスク数: ${summary.totalBaselineTasks}, 遅延タスク数: ${summary.delayedTasksCount}, 最大遅延: ${summary.maxDelayDays}日`)
```

### デッドライン（期限マーカー）＆ スケジュール制約 (`deadline` / `constraintType`)

各タスクに期限日時（`task.deadline`）を設定すると、タイムライン上に期限マーカーと破線コネクタを描画し、期限を超過したタスク（`task.end > task.deadline`）を超過日数バッジ（`+Xd`）付きで自動ハイライトします。タイムライン上のデッドラインマーカーはドラッグ＆ドロップで直接変更でき（`task-deadline-change` イベント・Undo/Redo 対応）、自動スケジューリングと連動するスケジュール制約（`SNET`: 指定日以降に開始 / `FNLT`: 指定日までに終了）も設定可能です。

```javascript
const rows = [
  {
    id: 'row-1',
    name: 'API実装',
    tasks: [
      {
        id: 'task-1',
        name: '認証エンドポイント開発',
        start: new Date('2026-04-05'),
        end: new Date('2026-04-12'),
        deadline: new Date('2026-04-10'), // 期限日（2日超過としてハイライト表示）
        constraintType: 'SNET', // 'SNET' (指定日以降に開始) | 'FNLT' (指定日までに終了)
        constraintDate: new Date('2026-04-03'),
      },
    ],
  },
]

const option = {
  deadline: {
    enabled: true, // デッドライン表示を有効化 (デフォルト: true)
    color: '#f59e0b', // 通常の期限マーカー色
    overdueColor: '#ef4444', // 期限超過時の強調色
    highlightOverdue: true, // 期限超過タスクのハイライト (デフォルト: true)
    showConnector: true, // タスクバーとマーカー間の破線コネクタ表示 (デフォルト: true)
    showOverdueBadge: true, // 超過日数バッジ (+Xd) の表示 (デフォルト: true)
    showTooltip: true, // ツールチップへの期限・超過/残日数表示 (デフォルト: true)
    editable: true, // デッドラインマーカーのドラッグ変更を許可 (デフォルト: true)
  },
  constraint: {
    enabled: true, // SNET / FNLT 制約の連携およびツールチップ表示を有効化 (デフォルト: true)
    showDragGuide: true, // ドラッグ・リサイズ時の移動不可領域シェード＆境界ガイド表示 (デフォルト: true)
    clampOnDrop: true, // ドロップ時および Shift+矢印キー移動時に制約境界内へ自動クランプ (デフォルト: true)
    showTooltip: true, // ツールチップへの制約種別・制約日表示 (デフォルト: true)
  },
}

// デッドラインマーカーのドラッグ変更イベント
chart.addEventListener('task-deadline-change', (e) => {
  const { task, deadline, originalDeadline } = e.detail
  console.log(`タスク ${task.name} の期限が変更されました:`, originalDeadline, '->', deadline)
})
```

### タイムライン期間ハイライト（Time Ranges / `calendar.timeRanges`）

スプリント期間・結合テスト期間・リリースフリーズなど、開始〜終了を持つ期間帯をタイムライン全体（タスクバーより背面）およびカレンダーヘッダー・ミニマップに描画できます。斜線ハッチング（`pattern: 'hatched'`）や既存 SVG パターン、ヘッダー追従ラベル、インタラクティブなクリックイベント（`time-range-click`）に対応しています。

```javascript
const option = {
  calendar: {
    start: new Date('2026-04-01'),
    end: new Date('2026-04-30'),
    pxPerDay: 40,
    timeRanges: [
      {
        id: 'sprint-1',
        name: 'スプリント1',
        start: new Date('2026-04-01'),
        end: new Date('2026-04-11'),
        color: 'rgba(59, 130, 246, 0.08)',
        borderColor: 'rgba(59, 130, 246, 0.45)',
        interactive: true,
      },
      {
        id: 'freeze',
        name: 'リリースフリーズ',
        start: new Date('2026-04-25'),
        end: new Date('2026-04-30'),
        color: 'rgba(239, 68, 68, 0.1)',
        borderColor: '#ef4444',
        pattern: 'hatched',
        labelPosition: 'both', // 'header' (デフォルト) | 'body-top' | 'both' | 'none'
        interactive: true,
      },
    ],
  },
}

chart.addEventListener('time-range-click', (e) => {
  console.log('クリックされた期間帯:', e.detail.timeRange.name)
})
```

### イナズマ線（進捗線 / `option.progressLine`）

基準日（デフォルトは現在日時）を基準軸とし、各タスクの進捗率に応じた進捗点を折れ線で結ぶことで、プロジェクト全体の遅延（左へ屈曲）・先行（右へ屈曲）を一目で把握できます。営業日モード連動、WBS 折りたたみ親行の自動集約、`lines` 配列による複数基準日の重ね描き比較、縦仮想スクロール最適化、ミニマップ描画、および集計 API（`getProgressLineReport()`）を備えています。

```javascript
const option = {
  progressLine: {
    enabled: true,
    baseDate: new Date('2026-04-15'),
    colorByStatus: true, // 遅延頂点を赤系、先行頂点を緑系で色分け
    showBaseLine: true, // 基準日の垂直破線ガイドを表示
    useWorkingDays: true, // calendarMode の営業日設定を反映
    // 複数基準日の重ね描き比較も可能
    // lines: [
    //   { id: 'last-week', label: '先週', baseDate: new Date('2026-04-08'), strokeDasharray: '4 4', color: '#94a3b8' },
    //   { id: 'this-week', label: '今週', baseDate: new Date('2026-04-15'), color: '#ef4444' },
    // ],
  },
}

const report = chart.getProgressLineReport()
console.log('遅延タスク数:', report?.summary.behindCount, '最大遅延:', report?.summary.maxDelayDays)
```

### フロート／スラック計算＆可視化（`option.float` ＆ `'totalFloat'` / `'freeFloat'` 列）

CPM（Critical Path Method）の前方パス・後方パスにより、4種の依存関係（`FS`/`SS`/`FF`/`SF`）＋ラグ・営業日カレンダー・`SNET`/`FNLT` 制約・期限を考慮した **Total Float（全余裕）** および **Free Float（自由余裕）** を自動算出します。タイムライン上のフロートバー表示に加え、マルチカラムグリッド標準列（`'totalFloat'` / `'freeFloat'`）やツールチップ、パブリック API（`getTaskFloats()` / `getTaskFloat()`）から参照できます。

```javascript
const option = {
  float: {
    enabled: true,
    mode: 'both', // 'total' (デフォルト) | 'free' | 'both'
    showLabel: true, // バー右端に '+3d' / '-2d' ラベルを表示
    showTooltip: true, // タスクツールチップに余裕日数を表示
    respectConstraints: true, // SNET/FNLT 制約を計算に反映 (デフォルト: true)
    respectDeadlines: false, // true で task.deadline を最遅終了上限に反映
  },
  grid: {
    enabled: true,
    columns: [
      { id: 'wbs' },
      { id: 'name' },
      { id: 'totalFloat' },
      { id: 'freeFloat' },
    ],
  },
}

const floatResult = chart.getTaskFloats()
const taskFloat = chart.getTaskFloat('task-1')
console.log('全余裕:', taskFloat?.totalFloatDays, '自由余裕:', taskFloat?.freeFloatDays)
```

### マルチカラムデータグリッド（WBSテーブル ＆ インライン編集）

行ヘッダー領域を本格的な複数カラムのテーブルとして表示できます。WBS階層コード、タスク名、期間、稼働日、進捗率、期限（`deadline`）、カスタム列を柔軟に構成できるほか、`editable: true` を設定することでセルのダブルクリック（またはクリック、選択セルでの `Enter` / `F2`）によるインライン編集が可能です（編集可能セルには `.grid-cell-editable`、サマリー行や複数タスク行の集計セル・`wbs` 列などの読み取り専用セルには `.grid-cell-readonly` クラスが付与され視覚的に区別されます。単一タスク行の日付・期間・進捗セルはタスクの `movable` / `resizable` / `progressResizable` 設定とも自動連動します）。

さらに、以下のスプレッドシート操作にも対応しています：
- **連続セル編集ナビゲーション**: インライン編集中に `Tab` / `Shift+Tab`（左右の編集可能セルへ移動・行端で次行/前行へ折り返し）および `Enter` / `Shift+Enter`（同じカラムの上下の編集可能行へ移動）で読み取り専用セルを自動スキップして連続入力
- **カラム並び替え ＆ 階層対応ソート**: カラムヘッダーのドラッグ＆ドロップによる列の並び替え（`reorderable: true`）と、カラムヘッダークリックによる WBS 階層構造を維持した昇順・降順ソート（`sortable: true`）
- **固定集計フッター行**: グリッド最下部に総タスク数・期間・稼働日・平均進捗率・最大期限日を集計表示するスティッキーフッター行（`showFooter: true`）
- **セル範囲選択 ＆ TSV コピー＆ペースト**: クリック・ドラッグ・矢印キー（`Shift+矢印キー`）による矩形セル範囲選択と、`Ctrl/Cmd+C` / `Ctrl/Cmd+V` によるクリップボード TSV コピー＆一括ペースト（Undo/Redo 対応）

表示モードに応じて、`startDate` / `endDate` / `deadline` の列タイトルや表示フォーマット・エディタ種別は自動的に切り替わります（月単位モード時は「開始月」「終了月」、時間単位モード時は「開始日時」「終了日時」）。また、`customRendering.cornerContent` と併用した場合は、左上コーナー領域の上段に `cornerContent`、下段にグリッドカラムヘッダーが2段構成で表示されます。

```javascript
const option = {
  // グリッド表示設定
  grid: {
    enabled: true, // グリッド表示を有効化 (デフォルト: columns 指定時は true)
    width: 780, // グリッド領域全体の初期幅 (px)
    splitterResizable: true, // スプリッターによるグリッド幅変更を許可 (デフォルト: true)
    reorderable: true, // ドラッグ＆ドロップによるカラム（列）の並び替えを許可 (デフォルト: true)
    sortable: true, // カラムヘッダークリックによる階層内ソートを許可 (デフォルト: true)
    showFooter: true, // グリッド最下部に固定集計フッター行を表示 (デフォルト: false)
    cellSelection: true, // セル範囲選択および TSV コピー＆ペーストを有効化 (デフォルト: true)
    showBorders: true, // セル罫線を表示 (デフォルト: true)
    editable: true, // セルのインライン編集を有効化 (デフォルト: false)
    editTrigger: 'dblclick', // 編集開始トリガー ('dblclick' | 'click'、デフォルト: 'dblclick')
    columns: [
      { id: 'wbs', width: 60, pinned: 'left', reorderable: false }, // WBS番号 (pinned: 'left' で横スクロール時も左端固定)
      { id: 'name', width: 220, pinned: 'left' }, // タスク名 (左端固定・ツリー開閉トグル付き・テキスト編集)
      { id: 'startDate', width: 125 }, // 開始日 (日/月/日時エディタに自動連動)
      { id: 'endDate', width: 125 }, // 終了日 (日/月/日時エディタに自動連動)
      { id: 'duration', width: 80 }, // 期間 (暦日数・数値エディタ)
      { id: 'workingDays', width: 80 }, // 稼働日 (非営業日・祝日を除いた営業日数・数値エディタ)
      { id: 'progress', width: 70 }, // 進捗率 (0〜100% 数値エディタ)
      { id: 'deadline', width: 125 }, // 期限 (超過時ハイライト・日付エディタ)
      {
        id: 'assignee',
        title: '担当者',
        width: 100,
        field: 'assignee', // row.assignee を参照・更新
        editor: 'select', // 'text' | 'number' | 'date' | 'datetime' | 'month' | 'select' またはカスタム関数
        editorOptions: [
          { label: '山田', value: '山田' },
          { label: '佐藤', value: '佐藤' },
          { label: '鈴木', value: '鈴木' },
        ],
        renderCell: (value) => {
          // カスタムDOM要素のレンダリング
          const badge = document.createElement('span')
          badge.className = 'badge'
          badge.textContent = value || '未設定'
          return badge
        },
      },
    ],
  },
}

// セルのインライン編集確定イベントの購読
chart.addEventListener('cell-edit', (event) => {
  const { rowId, columnId, oldValue, newValue, row, rows } = event.detail
  console.log(`行 ${rowId} の ${columnId} が更新されました:`, oldValue, '->', newValue)
})

// カラム幅リサイズイベントの購読
chart.addEventListener('column-resize', (event) => {
  const { columnId, width, previousWidth, isFinal } = event.detail
  if (isFinal) {
    console.log(`カラム ${columnId} の幅が ${width}px に変更されました`)
  }
})

// カラム並び替えイベントの購読
chart.addEventListener('column-reorder', (event) => {
  const { columnId, targetColumnId, position, columnIds } = event.detail
  console.log(`カラム ${columnId} が ${targetColumnId} の ${position} に移動しました:`, columnIds)
})

// プログラムからのセル編集制御・ソート・セル範囲選択・TSVコピー＆ペースト
chart.startCellEdit('row-1', 'name') // 編集開始
chart.navigateCellEdit('row-1', 'name', 'next') // 次の編集可能セルへ移動して編集開始 ('next' | 'prev' | 'down' | 'up')
chart.commitCellEdit('新しいタスク名', 'down') // 編集を確定し、下の行の同一カラムへ移動
chart.cancelCellEdit() // 編集キャンセル
chart.sortByColumn('startDate', 'asc') // 指定カラムでソート ('asc' | 'desc' | null)
chart.selectGridCells({ start: { rowId: 'row-1', columnId: 'name' }, end: { rowId: 'row-2', columnId: 'endDate' } })
const tsv = chart.copySelectedCellsToTsv() // 選択範囲をTSV文字列として取得
chart.pasteTsvToCells(tsv, 'row-3', 'name') // 指定セルを起点にTSVデータを一括貼り付け
```

### WBS 階層維持フィルタリング ＆ 検索 (`option.filter` / `setFilter`)

`option.filter` または `chart.setFilter()` を使用すると、WBS の親子ツリー構造を壊さずにキーワード・進捗ステータス・タスク種別・対象期間・カスタム条件で行やタスクを絞り込めます。

```javascript
// 宣言的オプションまたは命令的メソッドでフィルタを適用
const result = chart.setFilter({
  query: 'API', // 行名・タスク名・WBSコード・グリッド列を部分一致検索
  status: 'overdue', // 'all' | 'incomplete' | 'completed' | 'overdue' | 'inProgress'
  mode: 'hide', // 'hide' (祖先行を維持して非表示) | 'dim' (非一致要素を減光表示)
  autoExpandMatches: true, // 一致した子孫を持つ折りたたみ親行を自動展開
})
console.log(`一致: ${result.matchedRowCount} / ${result.totalRowCount} 行`)

// フィルタ解除
chart.clearFilter()

// フィルタ状態変更イベント
chart.addEventListener('filter-change', (e) => {
  console.log('フィルタ更新:', e.detail.filter, e.detail.result)
})
```

### パブリックメソッド

#### selectTask

指定したIDのタスクを選択状態にし、画面外の場合は自動スクロールします。

```javascript
const chart = document.querySelector('gantt-chart')
const found = chart.selectTask('task-1')
```

#### hitTest

クライアント座標（画面上のピクセル位置）から、対応する行IDと日時を返します。

```javascript
document.addEventListener('mousemove', (e) => {
  const result = chart.hitTest(e.clientX, e.clientY)
  if (result) {
    console.log(`行: ${result.rowId}, 日付: ${result.date}`)
  }
})
```

#### scrollToTask

指定したIDのタスクが表示領域外にある場合、タスクが見える位置までスムーズにスクロールします（縦方向は中央付近、横方向は行ヘッダー幅とマージンを考慮）。

```javascript
chart.scrollToTask('task-1')
```

#### scrollToPosition / resetScroll

指定したスクロール座標への移動や、スクロール位置の初期化を行います。

```javascript
// スムーズスクロール
chart.scrollToPosition({ left: 400, top: 200, behavior: 'smooth' })

// 左上 (0, 0) にリセット
chart.resetScroll()
```

#### エクスポートプラグイン (`@mogura/moguchart-plugin-export`)

ガントチャート全体を PNG 画像または PDF 形式でエクスポートします。エクスポート機能はプラグイン（`@mogura/moguchart-plugin-export`）として提供されており、必要な場合のみ導入することでコア本体を超軽量に保てます。

```bash
pnpm add @mogura/moguchart-plugin-export
```

```javascript
import '@mogura/moguchart-core'
import { exportPlugin } from '@mogura/moguchart-plugin-export'

// チャートにプラグインを登録（chart.use または option.plugins）
chart.use(exportPlugin())

// PNG画像として自動ダウンロード
await chart.exportImage('png', {
  filename: 'gantt-chart',
  download: true,
  scale: 2,
})

// PDFとしてBlobを取得
const pdfBlob = await chart.exportImage('pdf', {
  filename: 'gantt-chart',
  download: true,
})
```

または、エクスポートボタン押下時など必要なタイミングでのみ遅延ロード（Dynamic Import）してスタンドアロン関数を実行することも可能です：

```javascript
const { exportChart } = await import('@mogura/moguchart-plugin-export')
await exportChart(chart, 'png', { download: true })
```

#### Excel エクスポートプラグイン (`@mogura/moguchart-plugin-excel`)

ガントチャートのデータを美しくスタイリングされた Excel（`.xlsx`）ファイルとして出力します。カレンダー日付列にタスク期間が色塗りされた「タイムライン付き工程表」をブラウザ完結で出力できます。日本語・英語・中国語（簡体字）などの多言語切り替えやカスタムロケールにも対応しています。

```bash
pnpm add @mogura/moguchart-plugin-excel
```

```javascript
import '@mogura/moguchart-core'
import { excelPlugin } from '@mogura/moguchart-plugin-excel'

// チャートにプラグインを登録
chart.use(excelPlugin({
  defaultFilename: 'プロジェクト工程表.xlsx',
  themeColor: '#3B82F6',
}))

// タイムライン付き工程表としてエクスポート（自動ダウンロード）
await chart.exportExcel()

// 英語ロケールでエクスポート
await chart.exportExcel({
  locale: 'en',
  filename: 'project-schedule.xlsx',
})
```

または動的インポートでスタンドアロン関数を呼び出すことも可能です：

```javascript
const { exportExcel } = await import('@mogura/moguchart-plugin-excel')
await exportExcel(chart, { filename: '工程表.xlsx', locale: 'ja' })
```

#### ズーム操作 (zoomToPercent / zoomToScale / zoomIn / zoomOut / resetZoom)

`zoom` オプションを有効にすることで、Ctrl/Cmd + マウスホイール、ショートカットキー（`Ctrl/Cmd + + / - / 0`）、またはパブリックメソッドによる柔軟なズーム（50%〜200%）が可能になります。カレンダー列幅・行ヘッダー幅・バー高さ・フォントサイズ（`scaleElements`）が一括連動します。

```javascript
const option = {
  zoom: {
    enabled: true, // ズーム機能を有効化 (デフォルト: false)
    minPercent: 50, // 最小倍率 (50%)
    maxPercent: 200, // 最大倍率 (200%)
    initialPercent: 100, // 初期倍率 (100%)
    shortcuts: true, // キーボードショートカット有効化
    scaleElements: {
      calendar: true,
      rowHeader: true,
      barHeight: true,
      fontScale: true,
    },
    // オプション: 連続ズームに応じて Month ⇄ Week ⇄ Day ⇄ Hour の時間軸粒度を自動切替
    semanticScale: {
      enabled: true,
      scales: ['month', 'week', 'day', 'hour'],
      autoSnapDuration: true,
    },
  },
}

// プログラムによるズーム操作
chart.zoomIn() // 1段階拡大 (Chrome準拠レベル)
chart.zoomOut() // 1段階縮小
chart.zoomToPercent(125) // 125% にズーム
chart.zoomToScale(1.5) // 1.5倍 にズーム
chart.zoomToFit() // 全タスクが表示領域に収まるよう自動調整
chart.resetZoom() // 100%（標準スケール）にリセット

// ズーム変更イベント
chart.addEventListener('zoom-change', (e) => {
  console.log('ズーム変更:', e.detail.zoomPercent + '%', 'scale:', e.detail.zoomScale)
})
```

#### 操作履歴・Undo / Redo (undo / redo / clearHistory)

ユーザーによる各種操作（タスク移動・リサイズ・進捗変更・削除、行並び替え、依存関係作成/削除）を自動記録し、プログラムまたはキーボード（`Ctrl+Z` / `Ctrl+Y`）から取り消し・やり直しが可能です。

```javascript
const option = {
  history: {
    enabled: true, // 履歴管理を有効化 (デフォルト: true)
    maxDepth: 50, // 保持する最大履歴数
    keyboard: true, // ショートカットを有効化
  },
}

// Undo / Redo の実行
if (chart.canUndo) {
  await chart.undo()
}
if (chart.canRedo) {
  await chart.redo()
}

// 履歴クリア
chart.clearHistory()

// 履歴状態の変更検知
chart.addEventListener('history-change', (e) => {
  undoBtn.disabled = !e.detail.canUndo
  redoBtn.disabled = !e.detail.canRedo
})
```

#### 依存関係の削除 ＆ 自動スケジューリング (`triggerDependencyDelete` / `autoSchedule`)

プログラムから特定の依存関係線を削除したり、依存関係に基づく後続タスクの自動スケジューリングを実行できます。

```javascript
chart.triggerDependencyDelete('task-1', 'task-2')

// 依存関係に基づき後続タスクの日程を一括再計算（更新されたタスクID配列を返す）
const updatedIds = chart.autoSchedule()
const cascadedFromTask1 = chart.autoSchedule(['task-1'], { mode: 'strict' })
```

#### WBS・折りたたみ操作 (toggleRowCollapse / collapseAll / expandAll)

```javascript
// 特定の行の折りたたみを切り替え
chart.toggleRowCollapse('row-1') // トグル
chart.toggleRowCollapse('row-1', true) // 折りたたみ
chart.toggleRowCollapse('row-1', false) // 展開

// 一括操作
chart.collapseAll() // 子行を持つ親行をすべて折りたたみ
chart.expandAll() // すべての行を展開
```

#### getRowPositions

仮想コンテナ内の各行のY座標レイアウト情報（`top`, `height`, `bottom`）の配列を取得します。

```javascript
const positions = chart.getRowPositions()
console.log('行レイアウト情報:', positions)
```

### ユーティリティ関数

`@mogura/moguchart-core` では、ガントチャートの計算や状態管理に役立つ各種ユーティリティ関数をエクスポートしています。

```typescript
import {
  // WBS・階層ツリー計算
  computeRowLevels,
  computeRowWbsCodes,
  computeChildRowIds,
  computeVisibleTreeRows,
  computeSummaryTask,
  canDropRow,
  // クリティカルパス計算
  computeCriticalPath,
  // 自動スケジューリング・稼働日・休日・依存関係ヘルパー
  propagateAutoSchedule,
  computeRequiredStartMs,
  createNonWorkingDayChecker,
  createCustomHolidayResolver,
  resolveHolidayMeta,
  parseLocalDateToStartOfDayMs,
  countWorkingDays,
  addWorkingDays,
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
  // マイルストーン・バーラベルヘルパー
  isMilestoneTask,
  estimateTaskLabelWidth,
  // 進捗率計算
  clampProgress,
  calculateRowProgress,
  calculateWeightedRowProgress,
  calculateProjectProgress,
  // 予実管理（ベースライン）・デッドライン計算
  calculateTaskDelay,
  calculateTaskDeadline,
  calculateProjectBaselineSummary,
  // セキュリティ・スタイルサニタイズ
  sanitizeCssValue,
  sanitizeInlineStyle,
  // マルチカラムグリッド計算・ピン留め・ソート・フッター集計・TSV・インライン編集ヘルパー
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
  getGridCellValue,
  formatGridCellValue,
  resolveColumnEditorType,
  isGridCellEditable,
  findAdjacentEditableCell,
  formatGridCellEditValue,
  applyGridCellEdit,
  // WBS 階層維持フィルタリング・セマンティックズーム・タスク作成ヘルパー
  evaluateRowFilter,
  isFilterConfigActive,
  resolveSemanticZoomConfig,
  resolveSemanticScale,
  resolveTaskCreationConfig,
} from '@mogura/moguchart-core'

// 1. 各行のツリー階層レベル（深さ）の計算
const levels = computeRowLevels(rows) // Map<string, number> (rowId -> level: 0, 1, 2...)

// 2. WBSコード（"1", "1.1", "1.2" 等）の自動採番
const wbsCodes = computeRowWbsCodes(rows) // Map<string, string> (rowId -> wbsCode)

// 3. 指定行の子孫行IDの一覧取得
const allDescendants = computeChildRowIds('project-1', rows, true) // 再帰的に全子孫を取得
const directChildren = computeChildRowIds('project-1', rows, false) // 直下の子行のみ取得

// 4. 折りたたみ状態を考慮した表示行配列の抽出
const visibleRows = computeVisibleTreeRows(rows)

// 5. 配下タスクからのサマリータスク算出
const summaryTask = computeSummaryTask(childTasks, 'project-1') // 開始日・終了日・加重平均進捗率

// 6. 循環参照を防ぐ安全なD&Dドロップ可否判定
const isSafe = canDropRow('source-row-id', 'target-row-id', rows) // boolean

// 7. クリティカルパス（最長依存関係チェーン）の計算
const criticalTaskIds = computeCriticalPath(allTasks) // Set<string>

// 8. 行内のタスク配列から最小開始日・最大終了日・期間日数・期間（ミリ秒）・加重平均進捗率を算出
const summaryDates = calculateRowSummaryDates(rows[0].tasks) // { start, end, durationDays, durationMs, progress }
```

### キーボード操作

ガントチャートにフォーカスがある状態で、キーボードによるタスクのナビゲーション・選択・移動・削除・Undo/Redo・ズームが可能です。

| キー                   | 動作                         |
| :--------------------- | :--------------------------- |
| `←` `→`                | フォーカスをタスク間で移動   |
| `↑` `↓`                | フォーカスを別の行に移動     |
| `Enter` / `Space`      | フォーカス中のタスクを選択   |
| `Ctrl/Cmd + Enter`     | 選択をトグル（複数選択）     |
| `Shift + ←` `→`        | 選択中のタスクを移動         |
| `Delete` / `Backspace` | 選択中のタスクまたは依存関係線を削除 |
| `Ctrl+Z` / `Cmd+Z`     | 直前の操作を取り消す (Undo)  |
| `Ctrl+Y` / `Cmd+Shift+Z` | 直前の操作をやり直す (Redo)  |
| `Ctrl/Cmd + +`         | ズームイン（拡大）           |
| `Ctrl/Cmd + -`         | ズームアウト（縮小）         |
| `Ctrl/Cmd + 0`         | ズーム倍率を100%にリセット   |
| `Ctrl/Cmd + ホイール`  | ズームイン / ズームアウト    |
| `Escape`               | 選択・フォーカスをクリア     |

```javascript
const option = {
  keyboard: {
    enabled: true, // デフォルト: true
    moveStep: 60, // Shift+矢印キーでの移動量（分）
  },
  history: {
    keyboard: true, // Undo/Redo ショートカット (デフォルト: true)
  },
  zoom: {
    shortcuts: true, // ズームショートカット (デフォルト: true)
  },
  // ...
}
```

## 更新履歴

変更履歴の詳細は [CHANGELOG.ja.md](./CHANGELOG.ja.md)（[英語版: CHANGELOG.md](./CHANGELOG.md)）をご覧ください。

## ライセンス

[MIT License](./LICENSE)

