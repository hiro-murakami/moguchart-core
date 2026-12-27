import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type {
  FilterChangeEventDetail,
  GanttChartOption,
  GanttColumn,
  GanttRow,
  GanttTask,
  GridSortState,
  RowToggleCollapseEventDetail,
  TaskFloatInfo,
} from '../../core/types.js'
import {
  evaluateRowFilter,
  isFilterConfigActive,
  type GanttFilterConfig,
  type GanttFilterResult,
} from '../../core/filter.js'
import {
  computeRowWbsCodes,
  computeVisibleTreeRows,
} from '../../core/wbs.js'
import { sortGridRowsHierarchically } from '../../core/grid.js'
import type { AutoScheduleOptions } from '../../core/auto-schedule.js'

interface SubtreeSummaryAccum {
  minStart: number
  maxEnd: number
  totalDurationMs: number
  weightedProgressSum: number
  hasAnyProgress: boolean
  minBaselineStart: number
  maxBaselineEnd: number
  totalBaselineDurationMs: number
  weightedBaselineProgressSum: number
  hasAnyBaseline: boolean
  hasAnyBaselineProgress: boolean
  taskCount: number
  leafTaskCount: number
  allLeafFilteredOut: boolean
  allTasksFilteredOut: boolean
}

const FILTERED_OPACITY_RE = /opacity:\s*0(\.\d+)?/i

function isTaskFilteredOutFlag(t: GanttTask): boolean {
  return (
    (t as any)._isFilteredOut === true ||
    (typeof t.style === 'string' && FILTERED_OPACITY_RE.test(t.style))
  )
}

function createEmptyAccum(): SubtreeSummaryAccum {
  return {
    minStart: Infinity,
    maxEnd: -Infinity,
    totalDurationMs: 0,
    weightedProgressSum: 0,
    hasAnyProgress: false,
    minBaselineStart: Infinity,
    maxBaselineEnd: -Infinity,
    totalBaselineDurationMs: 0,
    weightedBaselineProgressSum: 0,
    hasAnyBaseline: false,
    hasAnyBaselineProgress: false,
    taskCount: 0,
    leafTaskCount: 0,
    allLeafFilteredOut: true,
    allTasksFilteredOut: true,
  }
}

function addTaskToAccum(acc: SubtreeSummaryAccum, task: GanttTask): void {
  const s = task.start.getTime()
  const e = task.end.getTime()
  if (s < acc.minStart) acc.minStart = s
  if (e > acc.maxEnd) acc.maxEnd = e

  const duration = Math.max(1, e - s)
  acc.totalDurationMs += duration

  if (task.progress !== undefined && !Number.isNaN(task.progress)) {
    acc.hasAnyProgress = true
    acc.weightedProgressSum += (task.progress ?? 0) * duration
  }

  if (task.baseline) {
    const bs = task.baseline.start.getTime()
    const be = task.baseline.end.getTime()
    if (!Number.isNaN(bs) && !Number.isNaN(be)) {
      acc.hasAnyBaseline = true
      if (bs < acc.minBaselineStart) acc.minBaselineStart = bs
      if (be > acc.maxBaselineEnd) acc.maxBaselineEnd = be

      const bDuration = Math.max(1, be - bs)
      acc.totalBaselineDurationMs += bDuration

      if (task.baseline.progress !== undefined && !Number.isNaN(task.baseline.progress)) {
        acc.hasAnyBaselineProgress = true
        acc.weightedBaselineProgressSum += (task.baseline.progress ?? 0) * bDuration
      }
    }
  }

  acc.taskCount++
  const filteredOut = isTaskFilteredOutFlag(task)
  if (!filteredOut) {
    acc.allTasksFilteredOut = false
  }
  if (task.type !== 'summary') {
    acc.leafTaskCount++
    if (!filteredOut) {
      acc.allLeafFilteredOut = false
    }
  }
}

function mergeAccum(target: SubtreeSummaryAccum, src: SubtreeSummaryAccum): void {
  if (src.taskCount === 0) return
  if (src.minStart < target.minStart) target.minStart = src.minStart
  if (src.maxEnd > target.maxEnd) target.maxEnd = src.maxEnd
  target.totalDurationMs += src.totalDurationMs
  if (src.hasAnyProgress) {
    target.hasAnyProgress = true
    target.weightedProgressSum += src.weightedProgressSum
  }
  if (src.hasAnyBaseline) {
    target.hasAnyBaseline = true
    if (src.minBaselineStart < target.minBaselineStart) target.minBaselineStart = src.minBaselineStart
    if (src.maxBaselineEnd > target.maxBaselineEnd) target.maxBaselineEnd = src.maxBaselineEnd
    target.totalBaselineDurationMs += src.totalBaselineDurationMs
    if (src.hasAnyBaselineProgress) {
      target.hasAnyBaselineProgress = true
      target.weightedBaselineProgressSum += src.weightedBaselineProgressSum
    }
  }
  target.taskCount += src.taskCount
  target.leafTaskCount += src.leafTaskCount
  if (!src.allLeafFilteredOut) target.allLeafFilteredOut = false
  if (!src.allTasksFilteredOut) target.allTasksFilteredOut = false
}

export interface TreeControllerHost extends ReactiveControllerHost, HTMLElement {
  rows: GanttRow[]
  option: GanttChartOption
  effectiveGridColumns?: GanttColumn[]
  getEffectiveSortState?: () => GridSortState | null
  getGridColumnById?: (columnId: string) => GanttColumn | undefined
  getAutoScheduleOptions?: () => AutoScheduleOptions
  getTaskFloatMap?: () => ReadonlyMap<string, TaskFloatInfo> | null
  invalidateLayoutCache?: () => void
}

export class TreeController implements ReactiveController {
  private host: TreeControllerHost

  public collapsedRowIds = new Set<string>()
  private prevExternalCollapsed = new Map<string, boolean | undefined>()
  private _hasFilterOverride = false
  private _filterOverride: GanttFilterConfig | null = null
  private _lastExplicitOptionFilter: GanttFilterConfig | null | undefined = undefined

  private _cacheVersion = 0
  private _displayRowsCache: {
    rowsRef: GanttRow[]
    rowsLen: number
    optionRef: GanttChartOption | undefined
    sortCol: string | null
    sortDir: string | null
    colsRef: GanttColumn[] | undefined
    version: number
    result: GanttRow[]
  } | null = null
  private _filterResultCache: {
    rowsRef: GanttRow[]
    rowsLen: number
    filterRef: GanttFilterConfig | null
    colsRef: GanttColumn[] | undefined
    includeHidden: boolean
    version: number
    result: GanttFilterResult
  } | null = null

  constructor(host: TreeControllerHost) {
    this.host = host
    host.addController(this)
  }

  hostConnected(): void {}
  hostDisconnected(): void {}

  public invalidateCache(): void {
    this._cacheVersion++
    this._displayRowsCache = null
    this._filterResultCache = null
  }

  /**
   * 外部から渡されたrows配列の各行のcollapsedフラグと内部のSetを同期する
   */
  public syncCollapsedWithRows(rows: GanttRow[]): { rows: GanttRow[]; hasChanges: boolean } {
    const currentRowIds = new Set(rows.map((r) => r.id))
    let internalCollapsedChanged = false
    for (const id of this.collapsedRowIds) {
      if (!currentRowIds.has(id)) {
        this.collapsedRowIds.delete(id)
        this.prevExternalCollapsed.delete(id)
        internalCollapsedChanged = true
      }
    }

    let hasCollapsedChanges = false
    const updatedRows = rows.map((row) => {
      const prevExternal = this.prevExternalCollapsed.get(row.id)
      const currentExternal = row.collapsed

      if (currentExternal !== prevExternal) {
        // 外部が明示的に変更した（初回、または外部から値が変わった場合）
        this.prevExternalCollapsed.set(row.id, currentExternal)
        if (currentExternal === true) {
          this.collapsedRowIds.add(row.id)
          internalCollapsedChanged = true
        } else if (currentExternal === false) {
          this.collapsedRowIds.delete(row.id)
          internalCollapsedChanged = true
        }
      }

      const isCollapsed = this.collapsedRowIds.has(row.id)
      if (Boolean(row.collapsed) !== isCollapsed) {
        hasCollapsedChanges = true
        return { ...row, collapsed: isCollapsed }
      }
      return row
    })

    if (hasCollapsedChanges || internalCollapsedChanged) {
      this.invalidateCache()
    }

    return { rows: updatedRows, hasChanges: hasCollapsedChanges }
  }

  /**
   * 現在有効なフィルタ設定を取得する（プログラムからの上書きがあればそれを優先）
   */
  public getFilter(): GanttFilterConfig | null {
    if (this._hasFilterOverride) {
      return this._filterOverride
    }
    return this.host.option?.filter ?? null
  }

  /**
   * 現在の行配列に対するフィルタ評価結果を取得する
   */
  public getFilterResult(): GanttFilterResult {
    const rows = this.host.rows
    const filter = this.getFilter()
    const columns = this.host.effectiveGridColumns ?? this.host.option?.grid?.columns
    const includeHidden = Boolean(this.host.option?.showHiddenRows)

    const cached = this._filterResultCache
    if (
      cached &&
      cached.rowsRef === rows &&
      cached.rowsLen === rows.length &&
      cached.filterRef === filter &&
      cached.colsRef === columns &&
      cached.includeHidden === includeHidden &&
      cached.version === this._cacheVersion
    ) {
      return cached.result
    }

    const result = evaluateRowFilter(rows, filter, {
      columns,
      includeHidden,
    })
    this._filterResultCache = {
      rowsRef: rows,
      rowsLen: rows.length,
      filterRef: filter,
      colsRef: columns,
      includeHidden,
      version: this._cacheVersion,
      result,
    }
    return result
  }

  /**
   * フィルタ設定をプログラムから設定し、`filter-change` イベントを発火する
   */
  public setFilter(filter: GanttFilterConfig | null): GanttFilterResult {
    this._hasFilterOverride = true
    this._filterOverride = filter
    this.invalidateCache()
    this.host.invalidateLayoutCache?.()
    const result = this.getFilterResult()
    this.host.requestUpdate()
    this.host.dispatchEvent(
      new CustomEvent<FilterChangeEventDetail>('filter-change', {
        detail: {
          filter,
          result,
        },
        bubbles: true,
        composed: true,
      }),
    )
    return result
  }

  /**
   * 現在適用されているフィルタ設定を解除する
   */
  public clearFilter(): GanttFilterResult {
    return this.setFilter(null)
  }

  /**
   * `option.filter` の宣言的変更を検知して内部状態と同期する
   */
  public syncFilterWithOption(hadPreviousOption: boolean): void {
    const nextFilter = this.host.option?.filter
    if (nextFilter !== this._lastExplicitOptionFilter) {
      this._lastExplicitOptionFilter = nextFilter
      this._hasFilterOverride = false
      this._filterOverride = null
      this.invalidateCache()
      this.host.invalidateLayoutCache?.()
      if (hadPreviousOption) {
        const effectiveFilter = this.getFilter()
        const result = this.getFilterResult()
        this.host.dispatchEvent(
          new CustomEvent<FilterChangeEventDetail>('filter-change', {
            detail: {
              filter: effectiveFilter,
              result,
            },
            bubbles: true,
            composed: true,
          }),
        )
      }
    }
  }

  /**
   * 現在の展開状態・フィルタ設定・ツリーオプションに基づいて表示対象の行配列を計算する
   */
  public getDisplayRows(): GanttRow[] {
    const rows = this.host.rows
    const option = this.host.option
    const sortState = this.host.getEffectiveSortState?.() ?? null
    const sortCol = sortState?.columnId ?? null
    const sortDir = sortState?.direction ?? null
    const colsRef = this.host.effectiveGridColumns

    const cached = this._displayRowsCache
    if (
      cached &&
      cached.rowsRef === rows &&
      cached.rowsLen === rows.length &&
      cached.optionRef === option &&
      cached.sortCol === sortCol &&
      cached.sortDir === sortDir &&
      cached.colsRef === colsRef &&
      cached.version === this._cacheVersion
    ) {
      return cached.result
    }

    const result = this.computeDisplayRows()
    this._displayRowsCache = {
      rowsRef: rows,
      rowsLen: rows.length,
      optionRef: option,
      sortCol,
      sortDir,
      colsRef,
      version: this._cacheVersion,
      result,
    }
    return result
  }

  private computeDisplayRows(): GanttRow[] {
    const treeEnabled = this.host.option?.tree?.enabled !== false
    const showHiddenRows = this.host.option?.showHiddenRows ?? false
    const filterConfig = this.getFilter()
    const filterResult = isFilterConfigActive(filterConfig) ? this.getFilterResult() : null

    let sourceRowsForSummary = this.host.rows
    let baseRows: GanttRow[]

    if (!filterResult) {
      baseRows = treeEnabled
        ? computeVisibleTreeRows(this.host.rows, showHiddenRows)
        : showHiddenRows
          ? this.host.rows
          : this.host.rows.filter((row) => row.visible !== false)
    } else if (filterResult.mode === 'dim') {
      const dimmedSourceRows = this.host.rows.map((row) => {
        const isRowDimmed = !filterResult.visibleRowIds.has(row.id)
        const prevTasks = row.tasks ?? []
        let tasksChanged = false
        const nextTasks = prevTasks.map((task) => {
          if (task.type === 'summary') return task
          const isTaskDimmed = !filterResult.matchedTaskIds.has(task.id)
          if (isTaskDimmed && !(task as any)._isFilteredOut) {
            tasksChanged = true
            return { ...task, _isFilteredOut: true } as GanttTask
          }
          return task
        })
        if (isRowDimmed || tasksChanged) {
          const cloned: GanttRow = tasksChanged ? { ...row, tasks: nextTasks } : { ...row }
          if (isRowDimmed) {
            ;(cloned as any)._isFilteredOut = true
          }
          return cloned
        }
        return row
      })
      sourceRowsForSummary = dimmedSourceRows

      let treeInputRows = dimmedSourceRows
      if (treeEnabled && filterConfig?.autoExpandMatches === true) {
        const rowMap = new Map(dimmedSourceRows.map((r) => [r.id, r]))
        const ancestorsToExpand = new Set<string>()
        for (const visibleId of filterResult.visibleRowIds) {
          let currParentId = rowMap.get(visibleId)?.parentId
          const visited = new Set<string>([visibleId])
          while (currParentId && !visited.has(currParentId)) {
            visited.add(currParentId)
            ancestorsToExpand.add(currParentId)
            currParentId = rowMap.get(currParentId)?.parentId
          }
        }
        treeInputRows = dimmedSourceRows.map((r) =>
          r.collapsed && ancestorsToExpand.has(r.id) ? { ...r, collapsed: false } : r,
        )
      }

      baseRows = treeEnabled
        ? computeVisibleTreeRows(treeInputRows, showHiddenRows)
        : showHiddenRows
          ? treeInputRows
          : treeInputRows.filter((row) => row.visible !== false)
    } else {
      // mode: 'hide' (デフォルト)
      const autoExpand = filterConfig?.autoExpandMatches !== false
      let workingRows = this.host.rows
      if (treeEnabled && autoExpand) {
        const rowMap = new Map(this.host.rows.map((r) => [r.id, r]))
        const ancestorsToExpand = new Set<string>()
        for (const visibleId of filterResult.visibleRowIds) {
          let currParentId = rowMap.get(visibleId)?.parentId
          const visited = new Set<string>([visibleId])
          while (currParentId && !visited.has(currParentId)) {
            visited.add(currParentId)
            ancestorsToExpand.add(currParentId)
            currParentId = rowMap.get(currParentId)?.parentId
          }
        }
        if (ancestorsToExpand.size > 0) {
          workingRows = this.host.rows.map((r) =>
            r.collapsed && ancestorsToExpand.has(r.id) ? { ...r, collapsed: false } : r,
          )
        }
      }

      const visibleTreeRows = treeEnabled
        ? computeVisibleTreeRows(workingRows, showHiddenRows)
        : showHiddenRows
          ? workingRows
          : workingRows.filter((row) => row.visible !== false)
      baseRows = visibleTreeRows.filter((row) => filterResult.visibleRowIds.has(row.id))
    }

    const autoSummary = this.host.option?.tree?.autoSummary !== false
    if (!treeEnabled || !autoSummary) {
      return this.applyHierarchicalSortIfNeeded(baseRows)
    }

    // O(N) で親子マップを構築し、各親行配下の子孫タスク統計をメモ化ボトムアップ集約する
    const childrenMap = new Map<string, GanttRow[]>()
    for (const r of sourceRowsForSummary) {
      if (r.parentId) {
        let list = childrenMap.get(r.parentId)
        if (!list) {
          list = []
          childrenMap.set(r.parentId, list)
        }
        list.push(r)
      }
    }

    if (childrenMap.size === 0) {
      return this.applyHierarchicalSortIfNeeded(baseRows)
    }

    const subtreeCache = new Map<string, SubtreeSummaryAccum>()
    const visiting = new Set<string>()

    const getDescendantSummary = (parentId: string): SubtreeSummaryAccum => {
      const cached = subtreeCache.get(parentId)
      if (cached) return cached

      const acc = createEmptyAccum()
      if (visiting.has(parentId)) return acc
      visiting.add(parentId)

      const directChildren = childrenMap.get(parentId)
      if (directChildren) {
        for (const child of directChildren) {
          if (child.tasks && child.tasks.length > 0) {
            for (const t of child.tasks) {
              addTaskToAccum(acc, t)
            }
          }
          if (childrenMap.has(child.id)) {
            mergeAccum(acc, getDescendantSummary(child.id))
          }
        }
      }

      visiting.delete(parentId)
      subtreeCache.set(parentId, acc)
      return acc
    }

    const defaultSummaryColor = this.host.option?.tree?.summaryColor
    const resultRows = baseRows.map((row) => {
      const isParent = childrenMap.has(row.id)
      const needsSummary = row.isSummary || isParent
      if (needsSummary && isParent) {
        const acc = getDescendantSummary(row.id)
        if (acc.taskCount > 0 && acc.minStart !== Infinity && acc.maxEnd !== -Infinity) {
          const effectiveColor = row.summaryColor || defaultSummaryColor

          const isParentDirectlyMatched =
            filterResult?.mode === 'dim' && filterResult.matchedRowIds.has(row.id)
          const allChildrenFilteredOut =
            !isParentDirectlyMatched &&
            (acc.leafTaskCount > 0 ? acc.allLeafFilteredOut : acc.allTasksFilteredOut)

          let summaryStyle = effectiveColor ? `background-color: ${effectiveColor};` : ''
          if (allChildrenFilteredOut) {
            const separator = summaryStyle && !summaryStyle.trim().endsWith(';') ? ';' : ''
            summaryStyle = `${summaryStyle}${separator} opacity: 0.2;`.trim()
          }

          const calculatedProgress =
            acc.hasAnyProgress && acc.totalDurationMs > 0
              ? Math.round((acc.weightedProgressSum / acc.totalDurationMs) * 10) / 10
              : undefined

          const calculatedBaselineProgress =
            acc.hasAnyBaselineProgress && acc.totalBaselineDurationMs > 0
              ? Math.round((acc.weightedBaselineProgressSum / acc.totalBaselineDurationMs) * 10) / 10
              : undefined

          let baseline =
            acc.hasAnyBaseline &&
            acc.minBaselineStart !== Infinity &&
            acc.maxBaselineEnd !== -Infinity
              ? {
                  start: new Date(acc.minBaselineStart),
                  end: new Date(acc.maxBaselineEnd),
                  progress: calculatedBaselineProgress,
                  ...(allChildrenFilteredOut ? { style: 'opacity: 0.2;' } : {}),
                }
              : undefined

          const summaryTask: GanttTask = {
            id: `${row.id}-summary`,
            name: row.name,
            start: new Date(acc.minStart),
            end: new Date(acc.maxEnd),
            type: 'summary',
            movable: 'none',
            resizable: false,
            progress: calculatedProgress,
            baseline,
            style: summaryStyle || undefined,
            labelStyle: allChildrenFilteredOut ? 'opacity: 0.2;' : undefined,
          }
          if (allChildrenFilteredOut) {
            ;(summaryTask as any)._isFilteredOut = true
          }

          const normalTasks = (row.tasks || []).filter(
            (t) => t.id !== summaryTask.id && t.type !== 'summary',
          )
          return {
            ...row,
            tasks: [summaryTask, ...normalTasks],
          }
        }
      }
      return row
    })

    return this.applyHierarchicalSortIfNeeded(resultRows)
  }

  private applyHierarchicalSortIfNeeded(rows: GanttRow[]): GanttRow[] {
    const sortState = this.host.getEffectiveSortState?.()
    if (!sortState || !sortState.columnId || !sortState.direction) {
      return rows
    }
    const column = this.host.getGridColumnById?.(sortState.columnId)
    if (!column) {
      return rows
    }
    const wbsCodes = computeRowWbsCodes(this.host.rows)
    const calendarOptions = this.host.getAutoScheduleOptions?.()
    const taskFloatMap =
      column.id === 'totalFloat' || column.id === 'freeFloat'
        ? this.host.getTaskFloatMap?.()
        : undefined
    return sortGridRowsHierarchically(rows, column, sortState.direction, {
      wbsCodes,
      calendarOptions,
      taskFloatMap,
    })
  }

  /**
   * 指定した行の折りたたみ状態を切り替えます。
   */
  public toggleRowCollapse(rowId: string, collapsed?: boolean): boolean {
    const targetRow = this.host.rows.find((r) => r.id === rowId)
    if (!targetRow) return false

    const newCollapsed = collapsed !== undefined ? collapsed : !this.collapsedRowIds.has(rowId)

    if (newCollapsed) {
      this.collapsedRowIds.add(rowId)
    } else {
      this.collapsedRowIds.delete(rowId)
    }
    this.prevExternalCollapsed.set(rowId, newCollapsed)
    this.invalidateCache()

    this.host.rows = this.host.rows.map((r) =>
      r.id === rowId ? { ...r, collapsed: newCollapsed } : r,
    )

    this.host.dispatchEvent(
      new CustomEvent<RowToggleCollapseEventDetail>('row-toggle-collapse', {
        detail: {
          rowId,
          collapsed: newCollapsed,
          row: this.host.rows.find((r) => r.id === rowId) ?? targetRow,
        },
        bubbles: true,
        composed: true,
      }),
    )

    this.host.dispatchEvent(
      new CustomEvent<GanttRow[]>('rows-change', {
        detail: this.host.rows,
        bubbles: true,
        composed: true,
      }),
    )

    this.host.requestUpdate()
    return true
  }

  /**
   * 子行を持つすべての親行を折りたたみます。
   */
  public collapseAll(): void {
    const rowsWithChildren = new Set<string>()
    for (const r of this.host.rows) {
      if (r.parentId) rowsWithChildren.add(r.parentId)
    }

    for (const id of rowsWithChildren) {
      this.collapsedRowIds.add(id)
      this.prevExternalCollapsed.set(id, true)
    }
    this.invalidateCache()

    this.host.rows = this.host.rows.map((r) =>
      rowsWithChildren.has(r.id) ? { ...r, collapsed: true } : r,
    )

    this.host.dispatchEvent(
      new CustomEvent<GanttRow[]>('rows-change', {
        detail: this.host.rows,
        bubbles: true,
        composed: true,
      }),
    )

    this.host.requestUpdate()
  }

  /**
   * すべての行を展開（折りたたみ解除）します。
   */
  public expandAll(): void {
    for (const id of this.collapsedRowIds) {
      this.prevExternalCollapsed.set(id, false)
    }
    this.collapsedRowIds.clear()
    this.invalidateCache()

    this.host.rows = this.host.rows.map((r) =>
      r.collapsed ? { ...r, collapsed: false } : r,
    )

    this.host.dispatchEvent(
      new CustomEvent<GanttRow[]>('rows-change', {
        detail: this.host.rows,
        bubbles: true,
        composed: true,
      }),
    )

    this.host.requestUpdate()
  }

  /**
   * 行折りたたみトグルイベントハンドラ
   */
  public handleRowToggleCollapse(e: CustomEvent<RowToggleCollapseEventDetail>): void {
    const { rowId, collapsed } = e.detail
    this.toggleRowCollapse(rowId, collapsed)
  }
}
