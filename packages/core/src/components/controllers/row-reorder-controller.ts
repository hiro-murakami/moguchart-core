import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type { GanttChartOption, GanttRow, GanttTask, RowReorderEventDetail } from '../../core/types.js'
import type { GanttCommandType } from '../../core/history.js'
import { getHistoryLocale } from '../../core/i18n.js'
import { canDropRow, computeChildRowIds } from '../../core/wbs.js'
import { xToDate } from '../../core/utils.js'
import type { GanttRowElement } from '../gantt-row.js'
import type { DragPreviewState } from './task-drag-controller.js'

export interface RowReorderControllerHost extends ReactiveControllerHost, HTMLElement {
  rows: GanttRow[]
  displayRows: GanttRow[]
  option: GanttChartOption
  selectedRows: Set<string>
  _collapsedRowIds: Set<string>
  externalDraggingTask?: GanttTask | null
  currentRowHeaderWidth: number
  calendarHeight: number
  effectivePxPerDay: number
  effectivePxPerMonth: number | undefined
  dragPreview?: DragPreviewState | null
  calculateLayout(): { layouts: Array<{ top: number; height: number }>; totalHeight: number }
  applyRowsChangeWithCommand(
    previousRows: GanttRow[],
    newRows: GanttRow[],
    commandInfo: { type: GanttCommandType; description: string },
  ): void
  handleExternalTaskDrop?(e: DragEvent, taskJson: string): void
}

/**
 * ガントチャートの行並び替え（ドラッグ＆ドロップ、ツリー階層・循環参照チェック、FLIPアニメーション）を管理するコントローラー
 */
export class RowReorderController implements ReactiveController {
  private host: RowReorderControllerHost

  public dragOverRowId: string | null = null
  public dragOverPosition: 'top' | 'bottom' | null = null
  public _draggingRowId: string | null = null
  private _lastDropCheckCache: {
    rowsRef: GanttRow[]
    draggingId: string
    selectedSize: number
    targetRowId: string
    position: 'top' | 'bottom'
    canDrop: boolean
  } | null = null

  constructor(host: RowReorderControllerHost) {
    this.host = host
    host.addController(this)
  }

  hostConnected(): void {}
  hostDisconnected(): void {}

  /**
   * 行の並び替えを実行する
   */
  public async reorderRows(sourceIds: string | string[], targetId: string, position: 'top' | 'bottom'): Promise<void> {
    const previousRows = this.host.rows
    const initialIds = Array.isArray(sourceIds) ? sourceIds : [sourceIds]

    // 循環参照・階層ルールガード: 移動対象自身または自身の子孫へのドロップ、親ブロック外移動は禁止
    if (!canDropRow(this.host.rows, initialIds, targetId, position)) {
      return
    }

    // ブロック連動: 親行が移動対象の場合、その配下の子孫行も一緒に移動対象に含める（childrenMap 1回構築で O(N)）
    const childrenMap = new Map<string, string[]>()
    for (let i = 0; i < previousRows.length; i++) {
      const r = previousRows[i]
      if (r.parentId) {
        let list = childrenMap.get(r.parentId)
        if (!list) {
          list = []
          childrenMap.set(r.parentId, list)
        }
        list.push(r.id)
      }
    }
    const allMovingIdsSet = new Set<string>()
    const descQueue: string[] = []
    for (let i = 0; i < initialIds.length; i++) {
      const id = initialIds[i]
      if (!allMovingIdsSet.has(id)) {
        allMovingIdsSet.add(id)
        descQueue.push(id)
      }
    }
    let descHead = 0
    while (descHead < descQueue.length) {
      const curId = descQueue[descHead++]
      const children = childrenMap.get(curId)
      if (children) {
        for (let i = 0; i < children.length; i++) {
          const cid = children[i]
          if (!allMovingIdsSet.has(cid)) {
            allMovingIdsSet.add(cid)
            descQueue.push(cid)
          }
        }
      }
    }

    if (allMovingIdsSet.has(targetId)) return

    const rowElements = Array.from(this.host.shadowRoot?.querySelectorAll('gantt-row') ?? []) as GanttRowElement[]
    const positions = new Map<string, number>()
    rowElements.forEach((el) => {
      if (el.row) {
        positions.set(el.row.id, el.getBoundingClientRect().top)
      }
    })

    let targetRowInOrig: GanttRow | undefined
    const ids: string[] = []
    const movingRows: GanttRow[] = []
    const filteredRows: GanttRow[] = []
    let newTargetIndex = -1

    for (let i = 0; i < previousRows.length; i++) {
      const r = previousRows[i]
      if (r.id === targetId) {
        targetRowInOrig = r
      }
      if (allMovingIdsSet.has(r.id)) {
        ids.push(r.id)
        movingRows.push(r)
      } else {
        if (r.id === targetId) {
          newTargetIndex = filteredRows.length
        }
        filteredRows.push(r)
      }
    }
    if (!targetRowInOrig || newTargetIndex === -1) return

    if (position === 'bottom') {
      const targetRow = filteredRows[newTargetIndex]
      const isTargetCollapsed = targetRow && (targetRow.collapsed || this.host._collapsedRowIds.has(targetId))
      if (isTargetCollapsed) {
        // 折りたたまれた親行の下にドロップした場合、配下の全子孫行の末尾の後ろに配置する
        const descendantIds = new Set(computeChildRowIds(filteredRows, targetId, true))
        if (descendantIds.size > 0) {
          for (let i = newTargetIndex + 1; i < filteredRows.length; i++) {
            if (descendantIds.has(filteredRows[i].id)) {
              newTargetIndex = i
            }
          }
        }
      }
      newTargetIndex++
    }

    const firstParentId = movingRows[0]?.parentId ?? null
    const initialIdSet = new Set(initialIds)

    // 新しい親IDの決定:
    // 1) ターゲットが自身の直接の親行（targetRow.id === firstParentId）の場合:
    //    - bottom: 親配下の先頭に移動（親はそのまま firstParentId）
    //    - top: 親行の前へ移動（親は targetRow.parentId）
    // 2) ターゲットがそれ以外の行の場合:
    //    - 常に targetRow.parentId が新しい親IDとなる
    const newParentId =
      firstParentId !== null && targetRowInOrig && targetRowInOrig.id === firstParentId && position === 'bottom'
        ? firstParentId
        : (targetRowInOrig?.parentId ?? null)

    // 移動した直接の対象行（initialIds）の parentId を newParentId に更新
    const updatedMovingRows = movingRows.map((row) => {
      if (initialIdSet.has(row.id)) {
        if ((row.parentId ?? null) !== newParentId) {
          return { ...row, parentId: newParentId }
        }
      }
      return row
    })

    filteredRows.splice(newTargetIndex, 0, ...updatedMovingRows)

    const historyLocale = getHistoryLocale(this.host.option.locale)
    this.host.applyRowsChangeWithCommand(previousRows, filteredRows, {
      type: 'row-reorder',
      description: historyLocale.rowReorder,
    })

    await this.host.updateComplete

    const newRowElements = Array.from(this.host.shadowRoot?.querySelectorAll('gantt-row') ?? []) as GanttRowElement[]

    newRowElements.forEach((el) => {
      if (el.row) {
        const oldTop = positions.get(el.row.id)
        if (oldTop !== undefined) {
          const newTop = el.getBoundingClientRect().top
          const dy = oldTop - newTop
          if (dy !== 0) {
            el.animate(
              [
                { transform: `translateY(${dy}px)`, zIndex: '1' },
                { transform: 'translateY(0)', zIndex: '1' },
              ],
              {
                duration: 300,
                easing: 'ease-out',
              },
            )
          }
        }
      }
    })

    this.host.dispatchEvent(
      new CustomEvent<RowReorderEventDetail>('row-reordered', {
        detail: {
          sourceId: ids[0],
          sourceIds: ids,
          targetId,
          position,
          rows: this.host.rows,
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  /**
   * 行ドラッグ開始ハンドラ
   */
  public handleRowDragStart(e: CustomEvent<{ rowId: string }>): void {
    const { rowId } = e.detail
    this._draggingRowId = rowId
    if (typeof window !== 'undefined') {
      ;(window as any).__moguchart_dragging_row_id = rowId
    }
  }

  /**
   * 行ドラッグ終了ハンドラ
   */
  public handleRowDragEnd(): void {
    this.dragOverRowId = null
    this.dragOverPosition = null
    this._draggingRowId = null
    this._lastDropCheckCache = null
    if (typeof window !== 'undefined') {
      delete (window as any).__moguchart_dragging_row_id
    }
    this.host.requestUpdate()
  }

  /**
   * コンテナの dragover ハンドラ
   */
  public handleContainerDragOver(e: DragEvent): void {
    const isExternalTask = !!(e.dataTransfer && e.dataTransfer.types.includes('application/json'))
    const draggingId =
      this._draggingRowId ||
      (typeof window !== 'undefined' ? ((window as any).__moguchart_dragging_row_id as string | undefined) ?? null : null)
    const isRowDrag = Boolean(this.host.option.enableRowReordering && draggingId)

    // 外部タスクドラッグでも行並び替えドラッグでもない無関係なネイティブドラッグ（選択テキスト等）は無視する
    if (!isExternalTask && !isRowDrag) {
      if (this.dragOverRowId !== null || this.dragOverPosition !== null || this.host.dragPreview !== null) {
        this.dragOverRowId = null
        this.dragOverPosition = null
        this.host.dragPreview = null
        this.host.requestUpdate()
      }
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'none'
      }
      return
    }

    const container = this.host.shadowRoot?.querySelector('.scroll-container') as HTMLElement
    if (!container) return

    const rect = container.getBoundingClientRect()
    const y = e.clientY - rect.top + container.scrollTop
    const yInRows = y - this.host.calendarHeight

    const { layouts } = this.host.calculateLayout()

    // 二分探索で yInRows を含む行インデックスを検索 (O(log N))
    let foundIndex = -1
    let lo = 0
    let hi = layouts.length - 1
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1
      const layout = layouts[mid]
      if (yInRows < layout.top) {
        hi = mid - 1
      } else if (yInRows >= layout.top + layout.height) {
        lo = mid + 1
      } else {
        foundIndex = mid
        break
      }
    }

    if (foundIndex !== -1) {
      const row = this.host.displayRows[foundIndex]

      if (isExternalTask) {
        e.preventDefault()
        if (e.dataTransfer) {
          e.dataTransfer.dropEffect = 'copy'
        }

        if (this.dragOverRowId !== row.id || this.dragOverPosition !== null) {
          this.dragOverRowId = row.id
          this.dragOverPosition = null
          this.host.requestUpdate()
        }

        // ゴースト表示の計算
        if (this.host.externalDraggingTask) {
          const labelWidth = this.host.currentRowHeaderWidth
          const scrollLeft = container.scrollLeft
          const x = e.clientX - rect.left + scrollLeft - labelWidth
          const pxPerDay = this.host.effectivePxPerDay
          const pxPerMonth = this.host.effectivePxPerMonth

          // スナップ計算
          const snapDuration = this.host.option.snapDuration ?? 1440
          const pxPerMinute = pxPerDay / (24 * 60)
          const snapPx = pxPerMinute * snapDuration
          const snappedX = Math.round(x / snapPx) * snapPx

          // 日時計算
          const currentStart = xToDate(snappedX, this.host.option.calendar.start, pxPerDay, pxPerMonth)
          const durationMs = this.host.externalDraggingTask.end.getTime() - this.host.externalDraggingTask.start.getTime()
          const currentEnd = new Date(currentStart.getTime() + durationMs)

          if (
            !this.host.dragPreview ||
            this.host.dragPreview.rowId !== row.id ||
            this.host.dragPreview.currentStart.getTime() !== currentStart.getTime()
          ) {
            this.host.dragPreview = {
              task: this.host.externalDraggingTask,
              currentStart,
              currentEnd,
              rowId: row.id,
            }
            this.host.requestUpdate()
          }
        }
      } else {
        const layout = layouts[foundIndex]
        const relativeY = yInRows - layout.top
        const position = relativeY < layout.height / 2 ? 'top' : 'bottom'

        // 行ドラッグ中の場合、移動可否をチェックして不可ならドロップインジケータを表示せず禁止マークにする
        const cachedDrop = this._lastDropCheckCache
        let canDrop: boolean
        if (
          cachedDrop &&
          cachedDrop.rowsRef === this.host.rows &&
          cachedDrop.draggingId === draggingId! &&
          cachedDrop.selectedSize === this.host.selectedRows.size &&
          cachedDrop.targetRowId === row.id &&
          cachedDrop.position === position
        ) {
          canDrop = cachedDrop.canDrop
        } else {
          const sourceIds =
            this.host.selectedRows.has(draggingId!) && this.host.selectedRows.size > 1
              ? Array.from(this.host.selectedRows)
              : [draggingId!]
          canDrop = canDropRow(this.host.rows, sourceIds, row.id, position)
          this._lastDropCheckCache = {
            rowsRef: this.host.rows,
            draggingId: draggingId!,
            selectedSize: this.host.selectedRows.size,
            targetRowId: row.id,
            position,
            canDrop,
          }
        }

        if (!canDrop) {
          if (this.dragOverRowId !== null || this.dragOverPosition !== null) {
            this.dragOverRowId = null
            this.dragOverPosition = null
            this.host.requestUpdate()
          }
          if (e.dataTransfer) {
            e.dataTransfer.dropEffect = 'none'
          }
          return
        }

        // ドロップ可能な場合のみ preventDefault() を呼び出し、dropEffect = 'move' を設定
        e.preventDefault()
        if (e.dataTransfer) {
          e.dataTransfer.dropEffect = 'move'
        }

        if (this.dragOverRowId !== row.id || this.dragOverPosition !== position) {
          this.dragOverRowId = row.id
          this.dragOverPosition = position
          this.host.requestUpdate()
        }
      }
    } else {
      let changed = false
      if (this.dragOverRowId !== null || this.dragOverPosition !== null || this.host.dragPreview !== null) {
        changed = true
      }
      this.dragOverRowId = null
      this.dragOverPosition = null
      if (this.host.dragPreview) {
        this.host.dragPreview = null
      }
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'none'
      }
      if (changed) {
        this.host.requestUpdate()
      }
    }
  }

  /**
   * コンテナの dragleave ハンドラ
   */
  public handleContainerDragLeave(e: DragEvent): void {
    const relatedTarget = e.relatedTarget as HTMLElement | null
    const container = this.host.shadowRoot?.querySelector('.scroll-container')
    if (!relatedTarget || !container?.contains(relatedTarget)) {
      this.dragOverRowId = null
      this.dragOverPosition = null
      if (this.host.dragPreview) {
        this.host.dragPreview = null
      }
      this.host.requestUpdate()
    }
  }

  /**
   * コンテナの drop ハンドラ
   */
  public handleContainerDrop(e: DragEvent): void {
    const isExternalTask = !!(e.dataTransfer && e.dataTransfer.types?.includes?.('application/json'))
    const taskJson = e.dataTransfer?.getData('application/json')
    if (taskJson || isExternalTask) {
      e.preventDefault()
      if (taskJson && this.host.handleExternalTaskDrop) {
        this.host.handleExternalTaskDrop(e, taskJson)
      }
      this.dragOverRowId = null
      this.dragOverPosition = null
      if (this.host.dragPreview) {
        this.host.dragPreview = null
      }
      this._draggingRowId = null
      if (typeof window !== 'undefined') {
        delete (window as any).__moguchart_dragging_row_id
      }
      this.host.requestUpdate()
      return
    }

    const draggingId =
      this._draggingRowId ||
      (typeof window !== 'undefined' ? ((window as any).__moguchart_dragging_row_id as string | undefined) ?? null : null)

    if (!this.host.option.enableRowReordering || !draggingId) {
      if (this.dragOverRowId !== null || this.dragOverPosition !== null || this.host.dragPreview !== null) {
        this.dragOverRowId = null
        this.dragOverPosition = null
        this.host.dragPreview = null
        this.host.requestUpdate()
      }
      return
    }

    e.preventDefault()
    const sourceId = draggingId
    const targetId = this.dragOverRowId
    const position = this.dragOverPosition

    this.dragOverRowId = null
    this.dragOverPosition = null
    if (this.host.dragPreview) {
      this.host.dragPreview = null
    }
    this._draggingRowId = null
    if (typeof window !== 'undefined') {
      delete (window as any).__moguchart_dragging_row_id
    }
    this.host.requestUpdate()

    if (sourceId && targetId && sourceId !== targetId && position) {
      const sourceIds =
        this.host.selectedRows.has(sourceId) && this.host.selectedRows.size > 1
          ? Array.from(this.host.selectedRows)
          : [sourceId]

      if (!canDropRow(this.host.rows, sourceIds, targetId, position)) {
        return
      }

      this.reorderRows(sourceIds, targetId, position)
    }
  }
}
