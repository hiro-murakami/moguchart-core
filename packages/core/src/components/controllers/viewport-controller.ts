import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type {
  ExpandToRowOptions,
  GanttChartOption,
  GanttRow,
  GanttViewportState,
  ScrollToDateOptions,
  ScrollToRowOptions,
} from '../../core/types.js'

export interface ViewportControllerHost extends ReactiveControllerHost, HTMLElement {
  rows: GanttRow[]
  displayRows: GanttRow[]
  option: GanttChartOption
  currentScrollLeft: number
  currentScrollTop: number
  virtualScrollTop: number
  viewportWidth: number
  viewportHeight: number
  calendarHeight: number
  currentRowHeaderWidth: number
  currentTime?: Date
  effectivePxPerDay: number
  effectivePxPerMonth: number | undefined
  _collapsedRowIds: Set<string>
  getScrollContainer(): HTMLElement | null
  getDateX(date: Date): number
  getZoomPercent(): number
  getZoomScale(): number
  syncHorizontalVirtualRange(scrollLeft: number): void
  calculateLayout(): {
    layouts: Array<{ top: number; height: number }>
    totalHeight: number
    taskCoords: Map<string, { x: number; y: number; width: number; height: number }>
  }
  getVisibleRowIndexRange(
    layouts: Array<{ top: number; height: number }>,
    scrollTop: number,
  ): { startIndex: number; endIndex: number }
  emitViewportChange(): void
  toggleRowCollapse(rowId: string, collapsed?: boolean): boolean
}

/**
 * チャートのスクロール・ビューポート取得・行／日付ナビゲーションを管理するコントローラー
 */
export class ViewportController implements ReactiveController {
  private host: ViewportControllerHost

  constructor(host: ViewportControllerHost) {
    this.host = host
    host.addController(this)
  }

  hostConnected(): void {}
  hostDisconnected(): void {}

  /**
   * 現在のビューポート状態（スクロール位置・可視範囲・ズーム情報）を返す
   */
  public getViewportState(): GanttViewportState {
    const { layouts } = this.host.calculateLayout()
    const { startIndex, endIndex } = this.host.getVisibleRowIndexRange(
      layouts,
      this.host.currentScrollTop,
    )
    const timelineViewportW = Math.max(0, this.host.viewportWidth - this.host.currentRowHeaderWidth)
    return {
      scrollLeft: this.host.currentScrollLeft,
      scrollTop: this.host.currentScrollTop,
      viewportWidth: this.host.viewportWidth,
      viewportHeight: this.host.viewportHeight,
      rowHeaderWidth: this.host.currentRowHeaderWidth,
      calendarHeight: this.host.calendarHeight,
      visibleStartX: Math.max(0, this.host.currentScrollLeft),
      visibleEndX: Math.max(0, this.host.currentScrollLeft + timelineViewportW),
      visibleRowStartIndex: startIndex,
      visibleRowEndIndex: Math.max(0, endIndex),
      pxPerDay: this.host.effectivePxPerDay,
      pxPerMonth: this.host.effectivePxPerMonth,
      zoomPercent: this.host.getZoomPercent(),
      zoomScale: this.host.getZoomScale(),
    }
  }

  /**
   * スクロール位置を左上 (0, 0) にリセットする
   */
  public resetScroll(): void {
    const container = this.host.getScrollContainer()
    if (container) {
      container.scrollLeft = 0
      container.scrollTop = 0
    }
    this.host.currentScrollLeft = 0
    this.host.currentScrollTop = 0
    this.host.virtualScrollTop = 0
    this.host.syncHorizontalVirtualRange(0)
    this.host.requestUpdate()
    this.host.emitViewportChange()
  }

  /**
   * 指定したスクロール位置へ移動する
   */
  public scrollToPosition(options: { left?: number; top?: number; behavior?: ScrollBehavior }): void {
    const container = this.host.getScrollContainer()
    if (!container) return
    if (typeof container.scrollTo === 'function') {
      container.scrollTo({
        left: options.left,
        top: options.top,
        behavior: options.behavior ?? 'auto',
      })
    } else {
      if (options.left !== undefined) container.scrollLeft = options.left
      if (options.top !== undefined) container.scrollTop = options.top
    }
    if (options.left !== undefined) {
      this.host.currentScrollLeft = options.left
      this.host.syncHorizontalVirtualRange(options.left)
    }
    if (options.top !== undefined) {
      this.host.currentScrollTop = options.top
      this.host.virtualScrollTop = options.top
    }
    this.host.requestUpdate()
    this.host.emitViewportChange()
  }

  /**
   * 指定した日時がタイムライン可視領域内に来るよう水平スクロールする
   */
  public scrollToDate(date: Date, options?: ScrollToDateOptions): void {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return
    const container = this.host.getScrollContainer()
    if (!container) return

    const dateX = this.host.getDateX(date)
    const labelWidth = this.host.currentRowHeaderWidth
    const timelineViewportWidth = Math.max(0, (container.clientWidth || this.host.viewportWidth) - labelWidth)
    const align = options?.align ?? 'center'

    let targetLeft = dateX
    if (align === 'center') {
      targetLeft = dateX - timelineViewportWidth / 2
    } else if (align === 'end') {
      targetLeft = dateX - timelineViewportWidth
    }

    const maxScrollLeft = Math.max(0, container.scrollWidth - container.clientWidth)
    const clampedLeft =
      maxScrollLeft > 0 ? Math.min(Math.max(0, targetLeft), maxScrollLeft) : Math.max(0, targetLeft)

    this.scrollToPosition({
      left: clampedLeft,
      behavior: options?.behavior ?? 'smooth',
    })
  }

  /**
   * 現在日時（chart.currentTime または new Date()）へ水平スクロールする
   */
  public scrollToToday(options?: ScrollToDateOptions): void {
    const targetDate = this.host.currentTime ? new Date(this.host.currentTime) : new Date()
    this.scrollToDate(targetDate, options)
  }

  /**
   * 指定した行 ID へ垂直スクロールする
   */
  public scrollToRow(rowId: string, options?: ScrollToRowOptions): boolean {
    const rowIndex = this.host.displayRows.findIndex((r) => r.id === rowId)
    if (rowIndex === -1) return false

    const { layouts } = this.host.calculateLayout()
    const layout = layouts[rowIndex]
    if (!layout) return false

    const container = this.host.getScrollContainer()
    if (!container) return false

    const bodyViewportHeight = Math.max(
      0,
      (container.clientHeight || this.host.viewportHeight) - this.host.calendarHeight,
    )
    const align = options?.align ?? 'nearest'
    const rowTop = layout.top
    const rowBottom = layout.top + layout.height
    const visibleTop = container.scrollTop
    const visibleBottom = visibleTop + bodyViewportHeight

    let targetTop: number | undefined
    if (align === 'start') {
      targetTop = Math.max(0, rowTop)
    } else if (align === 'center') {
      targetTop = Math.max(0, rowTop - bodyViewportHeight / 2 + layout.height / 2)
    } else {
      // nearest
      if (rowTop < visibleTop) {
        targetTop = Math.max(0, rowTop)
      } else if (rowBottom > visibleBottom) {
        targetTop = Math.max(0, rowBottom - bodyViewportHeight)
      }
    }

    if (targetTop !== undefined) {
      this.scrollToPosition({
        top: targetTop,
        behavior: options?.behavior ?? 'smooth',
      })
    }
    return true
  }

  /**
   * 指定した行の折りたたまれた親（祖先行）をすべて展開し、必要に応じてその行へスクロールする
   */
  public expandToRow(rowId: string, options?: ExpandToRowOptions): boolean {
    const rowMap = new Map<string, GanttRow>()
    for (const r of this.host.rows) {
      rowMap.set(r.id, r)
    }
    const targetRow = rowMap.get(rowId)
    if (!targetRow) return false

    // 祖先をルート方向へ辿り、折りたたまれている親を展開
    const ancestorsToExpand: string[] = []
    const visited = new Set<string>([rowId])
    let parentId = targetRow.parentId
    while (parentId && !visited.has(parentId)) {
      visited.add(parentId)
      const parent = rowMap.get(parentId)
      if (!parent) break
      if (this.host._collapsedRowIds.has(parent.id) || parent.collapsed) {
        ancestorsToExpand.push(parent.id)
      }
      parentId = parent.parentId
    }

    // ルートに近い順から展開
    for (let i = ancestorsToExpand.length - 1; i >= 0; i--) {
      this.host.toggleRowCollapse(ancestorsToExpand[i], false)
    }

    if (options?.scroll !== false) {
      this.scrollToRow(rowId, {
        align: options?.align ?? 'nearest',
        behavior: options?.behavior ?? 'smooth',
      })
    }
    return true
  }

  /**
   * 指定タスクが表示範囲外の場合にスクロールして表示する
   */
  public scrollToTask(taskId: string): void {
    const { taskCoords } = this.host.calculateLayout()
    const coords = taskCoords.get(taskId)
    if (!coords) return

    const container = this.host.getScrollContainer()
    if (!container) return

    const labelWidth = this.host.currentRowHeaderWidth

    const taskTopInContent = coords.y + this.host.calendarHeight
    const taskBottomInContent = taskTopInContent + coords.height
    const visibleTop = container.scrollTop
    const visibleBottom = container.scrollTop + container.clientHeight

    let targetTop: number | undefined
    let targetLeft: number | undefined

    if (taskTopInContent < visibleTop || taskBottomInContent > visibleBottom) {
      targetTop = Math.max(0, taskTopInContent - container.clientHeight / 2 + coords.height / 2)
    }

    const taskLeftInContent = coords.x
    const taskRightInContent = coords.x + coords.width
    const visibleLeft = container.scrollLeft + labelWidth
    const visibleRight = container.scrollLeft + container.clientWidth

    if (taskLeftInContent < visibleLeft || taskRightInContent > visibleRight) {
      targetLeft = Math.max(0, taskLeftInContent - labelWidth - 40)
    }

    if (targetTop !== undefined || targetLeft !== undefined) {
      const nextTop = targetTop !== undefined ? targetTop : container.scrollTop
      const nextLeft = targetLeft !== undefined ? targetLeft : container.scrollLeft
      if (typeof container.scrollTo === 'function') {
        container.scrollTo({
          top: nextTop,
          left: nextLeft,
          behavior: 'smooth',
        })
      } else {
        container.scrollTop = nextTop
        container.scrollLeft = nextLeft
      }
    }
  }
}
