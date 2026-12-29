import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type {
  BarSelectionChangeEventDetail,
  GanttChartOption,
  GanttColumn,
  GanttRow,
  GanttTaskMoveMode,
  GridCellRange,
  TaskDeleteEventDetail,
} from '../../core/types.js'
import type { GanttCommandType } from '../../core/history.js'
import { getHistoryLocale } from '../../core/i18n.js'
import { createNonWorkingDayChecker, propagateAutoSchedule } from '../../core/auto-schedule.js'
import { isMilestoneTask } from '../../core/utils.js'
import { clampMovedTaskDates, clampResizedTaskDates } from './constraint-drag-guide.js'

export interface KeyboardControllerHost extends ReactiveControllerHost, HTMLElement {
  option: GanttChartOption
  rows: GanttRow[]
  displayRows: GanttRow[]
  selectedTasks: Set<string>
  selectedDependency: { sourceTaskId: string; targetTaskId: string } | null
  selectedCellRange?: GridCellRange | null
  effectiveGridColumns?: GanttColumn[]
  selectGridCells?: (range: GridCellRange | null) => void
  moveGridCellSelection?: (
    dRow: number,
    dCol: number,
    extendRange: boolean,
    wrapRow?: boolean,
  ) => boolean
  startCellEdit?: (rowId: string, columnId: string) => boolean
  copySelectedCellsToTsv?: () => string
  pasteTsvToCells?: (tsv: string) => number
  applyRowsChangeWithCommand?: (
    previousRows: GanttRow[],
    newRows: GanttRow[],
    commandInfo: { type: GanttCommandType; description: string },
  ) => void
  undo(): Promise<boolean>
  redo(): Promise<boolean>
  resetZoom(): void
  zoomIn?(step?: number): void
  zoomOut?(step?: number): void
  clearSelection(): void
  scrollToTask(taskId: string): void
  triggerDependencyDelete(sourceTaskId: string, targetTaskId: string, e?: Event): void
}

export class KeyboardController implements ReactiveController {
  private host: KeyboardControllerHost

  public focusedTaskId: string | null = null
  public focusedRowId: string | null = null

  constructor(host: KeyboardControllerHost) {
    this.host = host
    host.addController(this)
  }

  hostConnected(): void {}

  hostDisconnected(): void {}

  public handleKeyDown = (e: KeyboardEvent): void => {
    // キーボード操作が無効化されている場合はスキップ
    if (this.host.option?.keyboard?.enabled === false) return

    // 入力要素にフォーカスがある場合はスキップ
    const composedPath = e.composedPath()
    const target = composedPath[0] as HTMLElement
    if (target !== this.host && target?.tagName && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return

    // Undo / Redo キーボードショートカット
    if (this.host.option?.history?.keyboard !== false && this.host.option?.history?.enabled !== false) {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey
      if (isCmdOrCtrl && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          if (!this.host.option.readOnly) {
            this.host.redo()
          }
        } else {
          if (!this.host.option.readOnly) {
            this.host.undo()
          }
        }
        e.preventDefault()
        return
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'y') {
        if (!this.host.option.readOnly) {
          this.host.redo()
        }
        e.preventDefault()
        return
      }
    }

    // ズームキーボードショートカット (Cmd/Ctrl + 0 / + / -)
    if (this.host.option?.zoom?.enabled !== false && this.host.option?.zoom?.shortcuts !== false) {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey
      if (isCmdOrCtrl && (e.key === '0' || e.key === 'Numpad0')) {
        this.host.resetZoom()
        e.preventDefault()
        return
      }
      if (isCmdOrCtrl && (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd')) {
        this.host.zoomIn?.()
        e.preventDefault()
        return
      }
      if (isCmdOrCtrl && (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract')) {
        this.host.zoomOut?.()
        e.preventDefault()
        return
      }
    }

    // グリッドセル選択時のコピー＆ペースト (Cmd/Ctrl + C / V)
    const isCmdOrCtrl = e.metaKey || e.ctrlKey
    if (isCmdOrCtrl && this.host.selectedCellRange) {
      if (e.key.toLowerCase() === 'c') {
        this.host.copySelectedCellsToTsv?.()
        e.preventDefault()
        return
      } else if (e.key.toLowerCase() === 'v') {
        if (!this.host.option.readOnly && typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
          e.preventDefault()
          navigator.clipboard
            .readText()
            .then((text) => {
              if (text) {
                this.host.pasteTsvToCells?.(text)
              }
            })
            .catch(() => {
              // クリップボード権限がない環境では paste イベントに委ねる
            })
          return
        }
      }
    }

    switch (e.key) {
      case 'ArrowRight':
        if (this.host.selectedCellRange && this.host.moveGridCellSelection?.(0, 1, e.shiftKey)) {
          e.preventDefault()
          break
        }
        if (e.altKey && e.shiftKey && !this.host.option.readOnly) {
          this.resizeSelectedTasksByKeyboard(1)
        } else if (e.shiftKey && !this.host.option.readOnly) {
          this.moveSelectedTasksByKeyboard(1)
        } else {
          this.moveFocusHorizontal(1)
        }
        e.preventDefault()
        break

      case 'ArrowLeft':
        if (this.host.selectedCellRange && this.host.moveGridCellSelection?.(0, -1, e.shiftKey)) {
          e.preventDefault()
          break
        }
        if (e.altKey && e.shiftKey && !this.host.option.readOnly) {
          this.resizeSelectedTasksByKeyboard(-1)
        } else if (e.shiftKey && !this.host.option.readOnly) {
          this.moveSelectedTasksByKeyboard(-1)
        } else {
          this.moveFocusHorizontal(-1)
        }
        e.preventDefault()
        break

      case 'ArrowDown':
        if (this.host.selectedCellRange && this.host.moveGridCellSelection?.(1, 0, e.shiftKey)) {
          e.preventDefault()
          break
        }
        this.moveFocusVertical(1)
        e.preventDefault()
        break

      case 'ArrowUp':
        if (this.host.selectedCellRange && this.host.moveGridCellSelection?.(-1, 0, e.shiftKey)) {
          e.preventDefault()
          break
        }
        this.moveFocusVertical(-1)
        e.preventDefault()
        break

      case 'Tab':
        if (
          this.host.selectedCellRange &&
          this.host.moveGridCellSelection?.(0, e.shiftKey ? -1 : 1, false, true)
        ) {
          e.preventDefault()
          break
        }
        break

      case 'F2':
        if (this.host.selectedCellRange && !this.host.option.readOnly) {
          const { rowId, columnId } = this.host.selectedCellRange.start
          if (this.host.startCellEdit?.(rowId, columnId)) {
            e.preventDefault()
          }
        }
        break

      case 'Enter':
      case ' ':
        if (e.key === 'Enter' && this.host.selectedCellRange && !this.host.option.readOnly && !this.focusedTaskId) {
          const { rowId, columnId } = this.host.selectedCellRange.start
          if (this.host.startCellEdit?.(rowId, columnId)) {
            e.preventDefault()
            break
          }
        }
        if (this.focusedTaskId) {
          if (e.ctrlKey || e.metaKey) {
            this.toggleTaskSelection(this.focusedTaskId)
          } else {
            this.selectSingleTask(this.focusedTaskId)
          }
        }
        e.preventDefault()
        break

      case 'Escape':
        this.host.clearSelection()
        this.focusedTaskId = null
        this.focusedRowId = null
        this.host.requestUpdate()
        break

      case 'Delete':
      case 'Backspace':
        if (!this.host.option.readOnly) {
          if (this.host.selectedDependency && this.host.option.dependency?.deletable !== false) {
            this.host.triggerDependencyDelete(
              this.host.selectedDependency.sourceTaskId,
              this.host.selectedDependency.targetTaskId,
              e,
            )
            e.preventDefault()
            break
          }
          if (this.host.selectedTasks.size > 0) {
            this.host.dispatchEvent(
              new CustomEvent<TaskDeleteEventDetail>('task-delete', {
                detail: {
                  taskIds: [...this.host.selectedTasks],
                  event: e,
                },
                bubbles: true,
                composed: true,
              }),
            )
          }
        }
        e.preventDefault()
        break

      case 'Home':
        if (this.host.selectedCellRange && this.jumpGridCellToEdge('start', e.shiftKey)) {
          e.preventDefault()
          break
        }
        this.focusFirstOrLastTaskInRow('first')
        e.preventDefault()
        break

      case 'End':
        if (this.host.selectedCellRange && this.jumpGridCellToEdge('end', e.shiftKey)) {
          e.preventDefault()
          break
        }
        this.focusFirstOrLastTaskInRow('last')
        e.preventDefault()
        break

      case 'PageUp':
        if (this.host.selectedCellRange && this.host.moveGridCellSelection?.(-10, 0, e.shiftKey)) {
          e.preventDefault()
        }
        break

      case 'PageDown':
        if (this.host.selectedCellRange && this.host.moveGridCellSelection?.(10, 0, e.shiftKey)) {
          e.preventDefault()
        }
        break
    }
  }

  /**
   * 水平方向にフォーカスを移動する（同一行内のタスク間、または次/前行へ）
   */
  public moveFocusHorizontal(direction: 1 | -1): void {
    const rows = this.host.displayRows
    if (rows.length === 0) return

    // フォーカスがない場合は最初のタスクにフォーカス
    if (!this.focusedTaskId || !this.focusedRowId) {
      this.focusFirstAvailableTask()
      return
    }

    const rowIndex = rows.findIndex((r) => r.id === this.focusedRowId)
    if (rowIndex === -1) {
      this.focusFirstAvailableTask()
      return
    }

    const row = rows[rowIndex]
    const sortedTasks = [...row.tasks].sort((a, b) => a.start.getTime() - b.start.getTime())
    const taskIndex = sortedTasks.findIndex((t) => t.id === this.focusedTaskId)

    if (taskIndex === -1) {
      if (sortedTasks.length > 0) {
        this.setFocus(sortedTasks[0].id, row.id)
      }
      return
    }

    const nextIndex = taskIndex + direction
    if (nextIndex >= 0 && nextIndex < sortedTasks.length) {
      // 同一行内で移動
      this.setFocus(sortedTasks[nextIndex].id, row.id)
    } else {
      // 次/前の行に移動
      this.moveFocusVertical(direction)
    }
  }

  /**
   * 垂直方向にフォーカスを移動する（行をまたぐ）
   */
  public moveFocusVertical(direction: 1 | -1): void {
    const rows = this.host.displayRows
    if (rows.length === 0) return

    if (!this.focusedTaskId || !this.focusedRowId) {
      this.focusFirstAvailableTask()
      return
    }

    const currentRowIndex = rows.findIndex((r) => r.id === this.focusedRowId)
    if (currentRowIndex === -1) {
      this.focusFirstAvailableTask()
      return
    }

    // タスクがある行を探す
    for (let i = currentRowIndex + direction; i >= 0 && i < rows.length; i += direction) {
      const row = rows[i]
      if (row.tasks.length > 0) {
        const sortedTasks = [...row.tasks].sort((a, b) => a.start.getTime() - b.start.getTime())
        const targetTask = direction > 0 ? sortedTasks[0] : sortedTasks[sortedTasks.length - 1]
        this.setFocus(targetTask.id, row.id)
        return
      }
    }
  }

  /**
   * 最初にタスクを持つ行の最初のタスクにフォーカスする
   */
  public focusFirstAvailableTask(): void {
    for (const row of this.host.displayRows) {
      if (row.tasks.length > 0) {
        const sortedTasks = [...row.tasks].sort((a, b) => a.start.getTime() - b.start.getTime())
        this.setFocus(sortedTasks[0].id, row.id)
        return
      }
    }
  }

  /**
   * 現在の行の最初または最後のタスクにフォーカスする
   */
  public focusFirstOrLastTaskInRow(position: 'first' | 'last'): void {
    if (!this.focusedRowId) {
      this.focusFirstAvailableTask()
      return
    }

    const row = this.host.displayRows.find((r) => r.id === this.focusedRowId)
    if (!row || row.tasks.length === 0) return

    const sortedTasks = [...row.tasks].sort((a, b) => a.start.getTime() - b.start.getTime())
    const target = position === 'first' ? sortedTasks[0] : sortedTasks[sortedTasks.length - 1]
    this.setFocus(target.id, row.id)
  }

  /**
   * フォーカスを設定し、必要に応じてスクロールする
   */
  public setFocus(taskId: string, rowId: string): void {
    this.focusedTaskId = taskId
    this.focusedRowId = rowId
    this.host.scrollToTask(taskId)
    this.host.requestUpdate()
  }

  public clearFocus(): void {
    this.focusedTaskId = null
    this.focusedRowId = null
    this.host.requestUpdate()
  }

  /**
   * タスクの選択をトグルする（Ctrl/Cmd+Enter）
   */
  public toggleTaskSelection(taskId: string): void {
    const newSelectedTasks = new Set(this.host.selectedTasks)
    if (newSelectedTasks.has(taskId)) {
      newSelectedTasks.delete(taskId)
    } else {
      newSelectedTasks.add(taskId)
    }
    this.host.selectedTasks = newSelectedTasks
    this.host.requestUpdate()
    this.host.dispatchEvent(
      new CustomEvent<BarSelectionChangeEventDetail>('bar-selection-change', {
        detail: { selectedIds: [...newSelectedTasks] },
        bubbles: true,
        composed: true,
      }),
    )
  }

  /**
   * 単一タスクを選択する（Enter/Space）
   */
  public selectSingleTask(taskId: string): void {
    this.host.selectedTasks = new Set([taskId])
    this.host.requestUpdate()
    this.host.dispatchEvent(
      new CustomEvent<BarSelectionChangeEventDetail>('bar-selection-change', {
        detail: { selectedIds: [taskId] },
        bubbles: true,
        composed: true,
      }),
    )
  }

  /**
   * Shift+矢印キーで選択中タスクを移動する
   */
  public moveSelectedTasksByKeyboard(direction: 1 | -1): void {
    if (this.host.selectedTasks.size === 0) return

    const moveStep = this.host.option.keyboard?.moveStep ?? this.host.option.snapDuration ?? 1440
    const moveMs = moveStep * 60 * 1000 * direction
    const clampEnabled =
      this.host.option.constraint?.enabled !== false &&
      this.host.option.constraint?.clampOnDrop !== false
    const isMonthly = Boolean(this.host.option.calendar?.pxPerMonth)
    const preserve = this.host.option.calendar?.preserveWorkingDaysOnDrag ?? false
    const checker = preserve
      ? (createNonWorkingDayChecker(
          this.host.option.calendar?.calendarMode &&
            this.host.option.calendar.calendarMode !== 'calendar'
            ? this.host.option.calendar.calendarMode
            : this.host.option.calendar?.isHoliday
              ? 'weekends-holidays'
              : 'weekends',
          this.host.option.calendar?.isHoliday,
          this.host.option.calendar?.nonWorkingDays,
        ) ?? undefined)
      : undefined

    const movedDatesMap = new Map<string, { start: Date; end: Date }>()
    let hasActualChange = false

    let newRows = this.host.rows.map((row) => {
      const hasSelectedTask = row.tasks.some((t) => this.host.selectedTasks.has(t.id))
      if (!hasSelectedTask) return row

      return {
        ...row,
        tasks: row.tasks.map((t) => {
          if (!this.host.selectedTasks.has(t.id)) return t
          const proposedStart = new Date(t.start.getTime() + moveMs)
          const proposedEnd = new Date(t.end.getTime() + moveMs)
          const next = clampEnabled
            ? clampMovedTaskDates(t, proposedStart, proposedEnd, { isMonthly, checker })
            : { start: proposedStart, end: proposedEnd, clamped: false }
          movedDatesMap.set(t.id, { start: next.start, end: next.end })
          if (
            next.start.getTime() !== t.start.getTime() ||
            next.end.getTime() !== t.end.getTime()
          ) {
            hasActualChange = true
          }
          return {
            ...t,
            start: next.start,
            end: next.end,
          }
        }),
      }
    })

    if (!hasActualChange) return

    if (this.host.option.dependency?.autoSchedule) {
      const scheduleResult = propagateAutoSchedule(newRows, this.host.selectedTasks, {
        mode: this.host.option.dependency.scheduleMode,
        respectMovable: this.host.option.dependency.respectMovable,
        calendarMode: this.host.option.calendar?.calendarMode,
        isHoliday: this.host.option.calendar?.isHoliday,
        nonWorkingDays: this.host.option.calendar?.nonWorkingDays,
      })
      if (scheduleResult.hasChanges) {
        newRows = scheduleResult.rows
      }
    }

    // 各選択タスクについて task-update イベントを発火
    for (const row of this.host.rows) {
      for (const task of row.tasks) {
        if (!this.host.selectedTasks.has(task.id)) continue
        const moved = movedDatesMap.get(task.id)
        const newStart = moved ? moved.start : new Date(task.start.getTime() + moveMs)
        const newEnd = moved ? moved.end : new Date(task.end.getTime() + moveMs)
        this.host.dispatchEvent(
          new CustomEvent('task-update', {
            detail: {
              id: task.id,
              name: task.name,
              start: newStart,
              end: newEnd,
              dx: 0,
              dy: 0,
              isDragging: false,
              mode: 'move' as GanttTaskMoveMode,
              targetRowId: row.id,
            },
            bubbles: true,
            composed: true,
          }),
        )
      }
    }

    const previousRows = this.host.rows
    const historyLocale = getHistoryLocale(this.host.option.locale)
    const description =
      this.host.selectedTasks.size > 1
        ? historyLocale.taskMoveMultiple(this.host.selectedTasks.size)
        : historyLocale.taskMove

    if (typeof this.host.applyRowsChangeWithCommand === 'function') {
      this.host.applyRowsChangeWithCommand(previousRows, newRows, {
        type: 'task-move',
        description,
      })
    } else {
      this.host.rows = newRows
      this.host.requestUpdate()
      this.host.dispatchEvent(
        new CustomEvent('rows-change', {
          detail: this.host.rows,
          bubbles: true,
          composed: true,
        }),
      )
    }
  }

  /**
   * Alt+Shift+矢印キーで選択中タスクの終了日時をリサイズする（Undo/Redo 記録・制約・自動スケジュール対応）
   */
  public resizeSelectedTasksByKeyboard(direction: 1 | -1): void {
    if (this.host.selectedTasks.size === 0) return

    const stepMinutes = this.host.option.keyboard?.moveStep ?? this.host.option.snapDuration ?? 1440
    const deltaMs = stepMinutes * 60 * 1000 * direction
    const minDurationMs = Math.max(60 * 1000, stepMinutes * 60 * 1000)
    const clampEnabled =
      this.host.option.constraint?.enabled !== false &&
      this.host.option.constraint?.clampOnDrop !== false
    const isMonthly = Boolean(this.host.option.calendar?.pxPerMonth)
    const previousRows = this.host.rows
    const resizedDatesMap = new Map<string, { start: Date; end: Date }>()
    let hasActualChange = false

    let newRows = previousRows.map((row) => {
      const hasSelectedTask = row.tasks.some((t) => this.host.selectedTasks.has(t.id))
      if (!hasSelectedTask) return row

      return {
        ...row,
        tasks: row.tasks.map((t) => {
          if (!this.host.selectedTasks.has(t.id)) return t
          if (t.type === 'summary' || isMilestoneTask(t)) return t
          const movable = t.movable ?? 'both'
          const canResize =
            t.resizable !== undefined ? t.resizable : !(movable === 'y' || movable === 'none')
          if (!canResize) return t

          const proposedEndMs = Math.max(t.start.getTime() + minDurationMs, t.end.getTime() + deltaMs)
          const proposedEnd = new Date(proposedEndMs)
          const clamped = clampEnabled
            ? clampResizedTaskDates(t, new Date(t.start), proposedEnd, {
                isMonthly,
                snapMinutes: stepMinutes,
              })
            : { start: new Date(t.start), end: proposedEnd, clamped: false }
          resizedDatesMap.set(t.id, { start: clamped.start, end: clamped.end })
          if (clamped.end.getTime() !== t.end.getTime()) {
            hasActualChange = true
          }
          return {
            ...t,
            start: clamped.start,
            end: clamped.end,
          }
        }),
      }
    })

    if (!hasActualChange) return

    if (this.host.option.dependency?.autoSchedule) {
      const scheduleResult = propagateAutoSchedule(newRows, this.host.selectedTasks, {
        mode: this.host.option.dependency.scheduleMode,
        respectMovable: this.host.option.dependency.respectMovable,
        calendarMode: this.host.option.calendar?.calendarMode,
        isHoliday: this.host.option.calendar?.isHoliday,
        nonWorkingDays: this.host.option.calendar?.nonWorkingDays,
      })
      if (scheduleResult.hasChanges) {
        newRows = scheduleResult.rows
      }
    }

    for (const row of previousRows) {
      for (const task of row.tasks) {
        const resized = resizedDatesMap.get(task.id)
        if (!resized) continue
        this.host.dispatchEvent(
          new CustomEvent('task-update', {
            detail: {
              id: task.id,
              name: task.name,
              start: resized.start,
              end: resized.end,
              dy: 0,
              isDragging: false,
              mode: 'move' as GanttTaskMoveMode,
              targetRowId: row.id,
            },
            bubbles: true,
            composed: true,
          }),
        )
      }
    }

    const historyLocale = getHistoryLocale(this.host.option.locale)
    if (typeof this.host.applyRowsChangeWithCommand === 'function') {
      this.host.applyRowsChangeWithCommand(previousRows, newRows, {
        type: 'task-resize',
        description: historyLocale.taskResize,
      })
    } else {
      this.host.rows = newRows
      this.host.requestUpdate()
      this.host.dispatchEvent(
        new CustomEvent('rows-change', {
          detail: this.host.rows,
          bubbles: true,
          composed: true,
        }),
      )
    }
  }

  /**
   * グリッドセル選択を現在行の先頭列 / 末尾列へジャンプさせる (Home / End)
   */
  private jumpGridCellToEdge(edge: 'start' | 'end', extendRange: boolean): boolean {
    const range = this.host.selectedCellRange
    const columns = this.host.effectiveGridColumns?.filter((c) => c.visible !== false)
    if (!range || !columns || columns.length === 0 || !this.host.selectGridCells) {
      return false
    }
    const targetColId = edge === 'start' ? columns[0].id : columns[columns.length - 1].id
    const nextEnd = { rowId: range.end.rowId, columnId: targetColId }
    const nextStart = extendRange ? range.start : nextEnd
    this.host.selectGridCells({ start: nextStart, end: nextEnd })
    return true
  }
}
