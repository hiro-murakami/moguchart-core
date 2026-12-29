import {
  defineComponent,
  ref,
  watch,
  onMounted,
  onBeforeUnmount,
  h,
  type PropType,
} from 'vue'
import {
  GanttChartElement,
  type GanttRow,
  type GanttChartOption,
  type GanttTask,
  type ChartContextMenuEventDetail,
  type MinimapMoveEventDetail,
  type MinimapResizeEventDetail,
  type MinimapCollapseEventDetail,
  type TaskUpdateEventDetail,
  type BarHoverEventDetail,
  type TaskClickEventDetail,
  type TaskContextMenuEventDetail,
  type TaskDropEventDetail,
  type RowReorderEventDetail,
  type RowHeaderResizeEventDetail,
  type RowSelectionChangeEventDetail,
  type BarSelectionChangeEventDetail,
  type RowHeaderClickEventDetail,
  type RowHeaderDblClickEventDetail,
  type RowHeaderContextMenuEventDetail,
  type RowToggleCollapseEventDetail,
  type DependencyCreateEventDetail,
  type DependencyClickEventDetail,
  type DependencyEditEventDetail,
  type DependencyDeleteEventDetail,
  type DependencySelectEventDetail,
  type DependencyUpdateEventDetail,
  type MarkerDblClickEventDetail,
  type MarkerContextMenuEventDetail,
  type TaskCreateEventDetail,
  type TaskDeleteEventDetail,
  type ZoomChangeEventDetail,
  type TaskProgressChangeEventDetail,
  type TaskDeadlineChangeEventDetail,
  type CommandEventDetail,
  type HistoryChangeEventDetail,
  type ColumnResizeEventDetail,
  type ColumnReorderEventDetail,
  type ColumnSortEventDetail,
  type CellSelectionChangeEventDetail,
  type CellCopyEventDetail,
  type CellPasteEventDetail,
  type CellEditEventDetail,
  type RowsChangeEventDetail,
  type CalendarRangeChangeEventDetail,
  type FilterChangeEventDetail,
  type TimeRangeClickEventDetail,
  type ProgressLinePointClickEventDetail,
  type GanttSemanticZoomScale,
  type IHistoryManager,
} from '@mogura/moguchart-core'

export const ganttChartProps = {
  /** ガントチャートに表示する行データ配列 */
  rows: {
    type: Array as PropType<GanttRow[]>,
    default: () => [],
  },
  /** ガントチャートの設定オプション（カレンダー期間やプラグインなど） */
  option: {
    type: Object as PropType<GanttChartOption>,
    required: true as const,
  },
  /** 表示テーマ ('light' | 'dark') */
  theme: {
    type: String as PropType<'light' | 'dark'>,
    default: 'light',
  },
  /** 選択状態の行ID配列 */
  selectedRowIds: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
  /** 選択状態のタスクID配列 */
  selectedTaskIds: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
  /** 選択状態の依存関係 */
  selectedDependency: {
    type: Object as PropType<{ sourceTaskId: string; targetTaskId: string } | null>,
    default: null,
  },
  /** 外部からドラッグ中のタスク */
  externalDraggingTask: {
    type: Object as PropType<GanttTask | null>,
    default: null,
  },
}

export const ganttChartEmits = {
  'chart-contextmenu': (_detail: ChartContextMenuEventDetail, _e: CustomEvent<ChartContextMenuEventDetail>) => true,
  'minimap-move': (_detail: MinimapMoveEventDetail, _e: CustomEvent<MinimapMoveEventDetail>) => true,
  'minimap-resize': (_detail: MinimapResizeEventDetail, _e: CustomEvent<MinimapResizeEventDetail>) => true,
  'minimap-collapse': (_detail: MinimapCollapseEventDetail, _e: CustomEvent<MinimapCollapseEventDetail>) => true,
  'task-update': (_detail: TaskUpdateEventDetail, _e: CustomEvent<TaskUpdateEventDetail>) => true,
  'bar-hover': (_detail: BarHoverEventDetail, _e: CustomEvent<BarHoverEventDetail>) => true,
  'task-click': (_detail: TaskClickEventDetail, _e: CustomEvent<TaskClickEventDetail>) => true,
  'task-dblclick': (_detail: TaskClickEventDetail, _e: CustomEvent<TaskClickEventDetail>) => true,
  'task-contextmenu': (_detail: TaskContextMenuEventDetail, _e: CustomEvent<TaskContextMenuEventDetail>) => true,
  'task-drop': (_detail: TaskDropEventDetail, _e: CustomEvent<TaskDropEventDetail>) => true,
  'row-reordered': (_detail: RowReorderEventDetail, _e: CustomEvent<RowReorderEventDetail>) => true,
  'row-header-resize': (_detail: RowHeaderResizeEventDetail, _e: CustomEvent<RowHeaderResizeEventDetail>) => true,
  'row-selection-change': (_detail: RowSelectionChangeEventDetail, _e: CustomEvent<RowSelectionChangeEventDetail>) => true,
  'bar-selection-change': (_detail: BarSelectionChangeEventDetail, _e: CustomEvent<BarSelectionChangeEventDetail>) => true,
  'row-header-click': (_detail: RowHeaderClickEventDetail, _e: CustomEvent<RowHeaderClickEventDetail>) => true,
  'row-header-dblclick': (_detail: RowHeaderDblClickEventDetail, _e: CustomEvent<RowHeaderDblClickEventDetail>) => true,
  'row-header-contextmenu': (_detail: RowHeaderContextMenuEventDetail, _e: CustomEvent<RowHeaderContextMenuEventDetail>) => true,
  'row-toggle-collapse': (_detail: RowToggleCollapseEventDetail, _e: CustomEvent<RowToggleCollapseEventDetail>) => true,
  'dependency-create': (_detail: DependencyCreateEventDetail, _e: CustomEvent<DependencyCreateEventDetail>) => true,
  'dependency-click': (_detail: DependencyClickEventDetail, _e: CustomEvent<DependencyClickEventDetail>) => true,
  'dependency-edit': (_detail: DependencyEditEventDetail, _e: CustomEvent<DependencyEditEventDetail>) => true,
  'dependency-delete': (_detail: DependencyDeleteEventDetail, _e: CustomEvent<DependencyDeleteEventDetail>) => true,
  'dependency-select': (_detail: DependencySelectEventDetail, _e: CustomEvent<DependencySelectEventDetail>) => true,
  'dependency-update': (_detail: DependencyUpdateEventDetail, _e: CustomEvent<DependencyUpdateEventDetail>) => true,
  'marker-dblclick': (_detail: MarkerDblClickEventDetail, _e: CustomEvent<MarkerDblClickEventDetail>) => true,
  'marker-contextmenu': (_detail: MarkerContextMenuEventDetail, _e: CustomEvent<MarkerContextMenuEventDetail>) => true,
  'task-create': (_detail: TaskCreateEventDetail, _e: CustomEvent<TaskCreateEventDetail>) => true,
  'task-delete': (_detail: TaskDeleteEventDetail, _e: CustomEvent<TaskDeleteEventDetail>) => true,
  'zoom-change': (_detail: ZoomChangeEventDetail, _e: CustomEvent<ZoomChangeEventDetail>) => true,
  'task-progress-change': (_detail: TaskProgressChangeEventDetail, _e: CustomEvent<TaskProgressChangeEventDetail>) => true,
  'task-deadline-change': (_detail: TaskDeadlineChangeEventDetail, _e: CustomEvent<TaskDeadlineChangeEventDetail>) => true,
  'command': (_detail: CommandEventDetail, _e: CustomEvent<CommandEventDetail>) => true,
  'history-change': (_detail: HistoryChangeEventDetail, _e: CustomEvent<HistoryChangeEventDetail>) => true,
  'column-resize': (_detail: ColumnResizeEventDetail, _e: CustomEvent<ColumnResizeEventDetail>) => true,
  'column-reorder': (_detail: ColumnReorderEventDetail, _e: CustomEvent<ColumnReorderEventDetail>) => true,
  'column-sort': (_detail: ColumnSortEventDetail, _e: CustomEvent<ColumnSortEventDetail>) => true,
  'cell-selection-change': (_detail: CellSelectionChangeEventDetail, _e: CustomEvent<CellSelectionChangeEventDetail>) => true,
  'cell-copy': (_detail: CellCopyEventDetail, _e: CustomEvent<CellCopyEventDetail>) => true,
  'cell-paste': (_detail: CellPasteEventDetail, _e: CustomEvent<CellPasteEventDetail>) => true,
  'cell-edit': (_detail: CellEditEventDetail, _e: CustomEvent<CellEditEventDetail>) => true,
  'rows-change': (_detail: RowsChangeEventDetail, _e: CustomEvent<RowsChangeEventDetail>) => true,
  'calendar-range-change': (_detail: CalendarRangeChangeEventDetail, _e: CustomEvent<CalendarRangeChangeEventDetail>) => true,
  'filter-change': (_detail: FilterChangeEventDetail, _e: CustomEvent<FilterChangeEventDetail>) => true,
  'time-range-click': (_detail: TimeRangeClickEventDetail, _e: CustomEvent<TimeRangeClickEventDetail>) => true,
  'time-range-contextmenu': (_detail: TimeRangeClickEventDetail, _e: CustomEvent<TimeRangeClickEventDetail>) => true,
  'progress-line-point-click': (_detail: ProgressLinePointClickEventDetail, _e: CustomEvent<ProgressLinePointClickEventDetail>) => true,
}

/**
 * @mogura/moguchart-core の GanttChartElement をラップした公式 Vue 3 コンポーネント。
 */
export const GanttChart = defineComponent({
  name: 'GanttChart',
  props: ganttChartProps,
  emits: ganttChartEmits,
  setup(props, { emit, expose }) {
    const elRef = ref<GanttChartElement | null>(null)
    const eventHandlers = new Map<string, (e: Event) => void>()

    onMounted(() => {
      const el = elRef.value
      if (!el) return

      // 初期プロパティ反映
      el.rows = props.rows
      el.option = props.option
      el.theme = props.theme
      el.selectedRowIds = props.selectedRowIds
      el.selectedTaskIds = props.selectedTaskIds
      el.selectedDependency = props.selectedDependency
      if (props.externalDraggingTask !== undefined) {
        el.externalDraggingTask = props.externalDraggingTask
      }

      // イベントリスナーの動的登録
      const eventNames = Object.keys(ganttChartEmits)
      for (const eventName of eventNames) {
        const handler = (e: Event) => {
          const ce = e as CustomEvent
          emit(eventName as any, ce.detail, ce)
        }
        eventHandlers.set(eventName, handler)
        el.addEventListener(eventName, handler)
      }
    })

    onBeforeUnmount(() => {
      const el = elRef.value
      if (!el) return
      for (const [eventName, handler] of eventHandlers) {
        el.removeEventListener(eventName, handler)
      }
      eventHandlers.clear()
    })

    // リアクティブプロパティ監視
    watch(
      () => props.rows,
      (newRows) => {
        if (elRef.value && newRows) {
          elRef.value.rows = newRows
        }
      },
      { deep: false }
    )

    watch(
      () => props.option,
      (newOption) => {
        if (elRef.value && newOption) {
          elRef.value.option = newOption
        }
      },
      { deep: false }
    )

    watch(
      () => props.theme,
      (newTheme) => {
        if (elRef.value && newTheme) {
          elRef.value.theme = newTheme
        }
      }
    )

    watch(
      () => props.selectedRowIds,
      (newIds) => {
        if (elRef.value && newIds) {
          elRef.value.selectedRowIds = newIds
        }
      },
      { deep: false }
    )

    watch(
      () => props.selectedTaskIds,
      (newIds) => {
        if (elRef.value && newIds) {
          elRef.value.selectedTaskIds = newIds
        }
      },
      { deep: false }
    )

    watch(
      () => props.selectedDependency,
      (newDep) => {
        if (elRef.value) {
          elRef.value.selectedDependency = newDep ?? null
        }
      }
    )

    watch(
      () => props.externalDraggingTask,
      (newTask) => {
        if (elRef.value) {
          elRef.value.externalDraggingTask = newTask ?? null
        }
      }
    )

    // 公開メソッド（Template Ref 経由でアクセス可能）
    const publicMethods = {
      get element(): GanttChartElement | null {
        return elRef.value
      },
      get updateComplete(): Promise<boolean> | undefined {
        return elRef.value?.updateComplete
      },
      get shadowRoot(): ShadowRoot | null | undefined {
        return elRef.value?.shadowRoot
      },
      get externalDraggingTask(): GanttTask | null {
        return elRef.value?.externalDraggingTask ?? null
      },
      set externalDraggingTask(val: GanttTask | null) {
        if (elRef.value) {
          elRef.value.externalDraggingTask = val
        }
      },
      get historyManager(): IHistoryManager | undefined {
        return elRef.value?.historyManager
      },
      get canUndo(): boolean {
        return elRef.value?.canUndo ?? false
      },
      get canRedo(): boolean {
        return elRef.value?.canRedo ?? false
      },
      undo: (...args: Parameters<GanttChartElement['undo']>) => elRef.value?.undo(...args),
      redo: (...args: Parameters<GanttChartElement['redo']>) => elRef.value?.redo(...args),
      clearHistory: (...args: Parameters<GanttChartElement['clearHistory']>) => elRef.value?.clearHistory(...args),
      recordCommand: (...args: Parameters<GanttChartElement['recordCommand']>) => elRef.value?.recordCommand(...args),
      use: (...args: Parameters<GanttChartElement['use']>) => elRef.value?.use(...args),
      exportImage: (...args: Parameters<GanttChartElement['exportImage']>) => elRef.value?.exportImage(...args),
      exportExcel: (...args: any[]) => (elRef.value as any)?.exportExcel?.(...args),
      zoomTo: (...args: Parameters<GanttChartElement['zoomTo']>) => elRef.value?.zoomTo(...args),
      zoomToFit: (...args: Parameters<GanttChartElement['zoomToFit']>) => elRef.value?.zoomToFit(...args),
      resetZoom: (...args: Parameters<GanttChartElement['resetZoom']>) => elRef.value?.resetZoom(...args),
      zoomToPercent: (...args: Parameters<GanttChartElement['zoomToPercent']>) => elRef.value?.zoomToPercent(...args),
      zoomToPercentAtPoint: (...args: Parameters<GanttChartElement['zoomToPercentAtPoint']>) => elRef.value?.zoomToPercentAtPoint(...args),
      zoomToScale: (...args: Parameters<GanttChartElement['zoomToScale']>) => elRef.value?.zoomToScale(...args),
      zoomIn: (...args: Parameters<GanttChartElement['zoomIn']>) => elRef.value?.zoomIn(...args),
      zoomOut: (...args: Parameters<GanttChartElement['zoomOut']>) => elRef.value?.zoomOut(...args),
      getZoomPercent: () => elRef.value?.getZoomPercent(),
      getZoomScale: () => elRef.value?.getZoomScale(),
      get activeSemanticScale(): GanttSemanticZoomScale | undefined {
        return elRef.value?.activeSemanticScale
      },
      get effectiveSnapDuration(): number | undefined {
        return elRef.value?.effectiveSnapDuration
      },
      resetScroll: (...args: Parameters<GanttChartElement['resetScroll']>) => elRef.value?.resetScroll(...args),
      scrollToPosition: (...args: Parameters<GanttChartElement['scrollToPosition']>) => elRef.value?.scrollToPosition(...args),
      scrollToDate: (...args: Parameters<GanttChartElement['scrollToDate']>) => elRef.value?.scrollToDate(...args),
      scrollToToday: (...args: Parameters<GanttChartElement['scrollToToday']>) => elRef.value?.scrollToToday(...args),
      scrollToRow: (...args: Parameters<GanttChartElement['scrollToRow']>) => elRef.value?.scrollToRow(...args) ?? false,
      expandToRow: (...args: Parameters<GanttChartElement['expandToRow']>) => elRef.value?.expandToRow(...args) ?? false,
      scrollToTask: (...args: Parameters<GanttChartElement['scrollToTask']>) => elRef.value?.scrollToTask(...args),
      getViewportState: () => elRef.value?.getViewportState(),
      getDateX: (...args: Parameters<GanttChartElement['getDateX']>) => elRef.value?.getDateX(...args) ?? 0,
      getScrollContainer: () => elRef.value?.getScrollContainer() ?? null,
      hideTooltip: () => elRef.value?.hideTooltip(),
      clearTooltip: () => elRef.value?.clearTooltip(),
      selectTask: (...args: Parameters<GanttChartElement['selectTask']>) => elRef.value?.selectTask(...args),
      selectDependency: (...args: Parameters<GanttChartElement['selectDependency']>) => elRef.value?.selectDependency(...args),
      clearSelection: (...args: Parameters<GanttChartElement['clearSelection']>) => elRef.value?.clearSelection(...args),
      clearDependencySelection: (...args: Parameters<GanttChartElement['clearDependencySelection']>) => elRef.value?.clearDependencySelection(...args),
      toggleRowCollapse: (...args: Parameters<GanttChartElement['toggleRowCollapse']>) => elRef.value?.toggleRowCollapse(...args),
      collapseAll: (...args: Parameters<GanttChartElement['collapseAll']>) => elRef.value?.collapseAll(...args),
      expandAll: (...args: Parameters<GanttChartElement['expandAll']>) => elRef.value?.expandAll(...args),
      setFilter: (...args: Parameters<GanttChartElement['setFilter']>) => elRef.value?.setFilter(...args),
      clearFilter: (...args: Parameters<GanttChartElement['clearFilter']>) => elRef.value?.clearFilter(...args),
      getFilter: () => elRef.value?.getFilter() ?? null,
      getFilterResult: () => elRef.value?.getFilterResult(),
      hitTest: (...args: Parameters<GanttChartElement['hitTest']>) => elRef.value?.hitTest(...args),
      getRowPositions: (...args: Parameters<GanttChartElement['getRowPositions']>) => elRef.value?.getRowPositions(...args),
      triggerDependencyDelete: (...args: Parameters<GanttChartElement['triggerDependencyDelete']>) => elRef.value?.triggerDependencyDelete(...args),
      updateDependency: (...args: Parameters<GanttChartElement['updateDependency']>) => elRef.value?.updateDependency(...args) ?? false,
      openDependencyEditPopover: (...args: Parameters<GanttChartElement['openDependencyEditPopover']>) => elRef.value?.openDependencyEditPopover(...args) ?? false,
      closeDependencyEditPopover: (...args: Parameters<GanttChartElement['closeDependencyEditPopover']>) => elRef.value?.closeDependencyEditPopover(...args),
      autoSchedule: (...args: Parameters<GanttChartElement['autoSchedule']>) => elRef.value?.autoSchedule(...args),
      startCellEdit: (...args: Parameters<GanttChartElement['startCellEdit']>) => elRef.value?.startCellEdit(...args),
      navigateCellEdit: (...args: Parameters<GanttChartElement['navigateCellEdit']>) => elRef.value?.navigateCellEdit(...args),
      commitCellEdit: (...args: Parameters<GanttChartElement['commitCellEdit']>) => elRef.value?.commitCellEdit(...args),
      cancelCellEdit: (...args: Parameters<GanttChartElement['cancelCellEdit']>) => elRef.value?.cancelCellEdit(...args),
      sortByColumn: (...args: Parameters<GanttChartElement['sortByColumn']>) => elRef.value?.sortByColumn(...args),
      getSortState: () => elRef.value?.getSortState() ?? null,
      selectGridCells: (...args: Parameters<GanttChartElement['selectGridCells']>) => elRef.value?.selectGridCells(...args),
      getSelectedGridCells: () => elRef.value?.getSelectedGridCells() ?? null,
      moveGridCellSelection: (...args: Parameters<GanttChartElement['moveGridCellSelection']>) => elRef.value?.moveGridCellSelection(...args) ?? false,
      copySelectedCellsToTsv: () => elRef.value?.copySelectedCellsToTsv() ?? '',
      pasteTsvToCells: (...args: Parameters<GanttChartElement['pasteTsvToCells']>) => elRef.value?.pasteTsvToCells(...args) ?? 0,
      getTaskFloats: () => elRef.value?.getTaskFloats(),
      getTaskFloat: (...args: Parameters<GanttChartElement['getTaskFloat']>) => elRef.value?.getTaskFloat(...args) ?? null,
      getProgressLineReport: (...args: Parameters<GanttChartElement['getProgressLineReport']>) => elRef.value?.getProgressLineReport(...args) ?? null,
      getProgressLineReports: () => elRef.value?.getProgressLineReports() ?? [],
    }

    expose(publicMethods)

    return () => h('gantt-chart', { ref: elRef })
  },
})

export type GanttChartComponent = typeof GanttChart

export interface GanttChartPublicApi {
  /** 基底の Web Component (GanttChartElement) への参照 */
  readonly element: GanttChartElement | null
  /** Lit コンポーネントのレンダリング完了 Promise */
  readonly updateComplete: Promise<boolean> | undefined
  /** Shadow DOM ルートへの参照 */
  readonly shadowRoot: ShadowRoot | null | undefined
  /** 外部ドラッグ中のタスク */
  externalDraggingTask: GanttTask | null
  readonly historyManager: IHistoryManager | undefined
  readonly canUndo: boolean
  readonly canRedo: boolean
  undo: GanttChartElement['undo']
  redo: GanttChartElement['redo']
  clearHistory: GanttChartElement['clearHistory']
  recordCommand: GanttChartElement['recordCommand']
  use: GanttChartElement['use']
  exportImage: GanttChartElement['exportImage']
  exportExcel?: (options?: any) => Promise<Blob>
  zoomTo: GanttChartElement['zoomTo']
  zoomToFit: GanttChartElement['zoomToFit']
  resetZoom: GanttChartElement['resetZoom']
  zoomToPercent: GanttChartElement['zoomToPercent']
  zoomToPercentAtPoint: GanttChartElement['zoomToPercentAtPoint']
  zoomToScale: GanttChartElement['zoomToScale']
  zoomIn: GanttChartElement['zoomIn']
  zoomOut: GanttChartElement['zoomOut']
  getZoomPercent: GanttChartElement['getZoomPercent']
  getZoomScale: GanttChartElement['getZoomScale']
  readonly activeSemanticScale: GanttSemanticZoomScale | undefined
  readonly effectiveSnapDuration: number | undefined
  resetScroll: GanttChartElement['resetScroll']
  scrollToPosition: GanttChartElement['scrollToPosition']
  scrollToDate: GanttChartElement['scrollToDate']
  scrollToToday: GanttChartElement['scrollToToday']
  scrollToRow: GanttChartElement['scrollToRow']
  expandToRow: GanttChartElement['expandToRow']
  scrollToTask: GanttChartElement['scrollToTask']
  getViewportState: GanttChartElement['getViewportState']
  getDateX: GanttChartElement['getDateX']
  getScrollContainer: GanttChartElement['getScrollContainer']
  hideTooltip: GanttChartElement['hideTooltip']
  clearTooltip: GanttChartElement['clearTooltip']
  selectTask: GanttChartElement['selectTask']
  selectDependency: GanttChartElement['selectDependency']
  clearSelection: GanttChartElement['clearSelection']
  clearDependencySelection: GanttChartElement['clearDependencySelection']
  toggleRowCollapse: GanttChartElement['toggleRowCollapse']
  collapseAll: GanttChartElement['collapseAll']
  expandAll: GanttChartElement['expandAll']
  setFilter: GanttChartElement['setFilter']
  clearFilter: GanttChartElement['clearFilter']
  getFilter: GanttChartElement['getFilter']
  getFilterResult: GanttChartElement['getFilterResult']
  hitTest: GanttChartElement['hitTest']
  getRowPositions: GanttChartElement['getRowPositions']
  triggerDependencyDelete: GanttChartElement['triggerDependencyDelete']
  updateDependency: GanttChartElement['updateDependency']
  openDependencyEditPopover: GanttChartElement['openDependencyEditPopover']
  closeDependencyEditPopover: GanttChartElement['closeDependencyEditPopover']
  autoSchedule: GanttChartElement['autoSchedule']
  startCellEdit: GanttChartElement['startCellEdit']
  navigateCellEdit: GanttChartElement['navigateCellEdit']
  commitCellEdit: GanttChartElement['commitCellEdit']
  cancelCellEdit: GanttChartElement['cancelCellEdit']
  sortByColumn: GanttChartElement['sortByColumn']
  getSortState: GanttChartElement['getSortState']
  selectGridCells: GanttChartElement['selectGridCells']
  getSelectedGridCells: GanttChartElement['getSelectedGridCells']
  moveGridCellSelection: GanttChartElement['moveGridCellSelection']
  copySelectedCellsToTsv: GanttChartElement['copySelectedCellsToTsv']
  pasteTsvToCells: GanttChartElement['pasteTsvToCells']
  getTaskFloats: GanttChartElement['getTaskFloats']
  getTaskFloat: GanttChartElement['getTaskFloat']
  getProgressLineReport: GanttChartElement['getProgressLineReport']
  getProgressLineReports: GanttChartElement['getProgressLineReports']
  /** コンポーネントのルートDOM要素 */
  $el?: HTMLElement
}

export type GanttChartInstance = GanttChartPublicApi

