import { LitElement, html, css, type PropertyValues } from 'lit'
import { customElement, property, state, query } from 'lit/decorators.js'
import type {
  GanttChartOption,
  GanttRow,
  MinimapCollapseEventDetail,
  MinimapMoveEventDetail,
  MinimapResizeEventDetail,
  ProgressLineReport,
} from '../core/types.js'
import type { ResolvedProgressLineSeries } from '../core/progress-line.js'
import { calculateTaskLanes, dateToX, getThemeColors } from '../core/utils.js'
import { resolveVisibleTimeRanges } from '../core/time-ranges.js'
import { DEFAULT_BAR_HEIGHT, DEFAULT_BAR_MARGIN } from '../core/constants.js'

/**
 * ミニマップスクロールイベントの詳細データ
 */
export interface MinimapScrollEventDetail {
  scrollLeft: number
  scrollTop: number
}

export type { MinimapCollapseEventDetail, MinimapMoveEventDetail, MinimapResizeEventDetail }

/**
 * タスクのstyle属性から背景色を抽出するヘルパー
 */
function extractTaskColor(style?: string, defaultColor = '#3b82f6'): string {
  if (!style) return defaultColor
  const bgMatch = style.match(/background(?:-color)?\s*:\s*([^;]+)/i)
  if (bgMatch && bgMatch[1]) {
    return bgMatch[1].trim()
  }
  return defaultColor
}

/**
 * ガントチャートの全体俯瞰およびナビゲーションを行うフローティング小窓コンポーネント
 */
@customElement('gantt-minimap')
export class GanttMinimapElement extends LitElement {
  @property({ type: Array }) rows: GanttRow[] = []
  @property({ type: Object }) option!: GanttChartOption
  @property({ type: String }) theme: 'light' | 'dark' = 'light'
  @property({ type: Number }) viewportWidth = 0
  @property({ type: Number }) viewportHeight = 0
  @property({ type: Number }) contentWidth = 0
  @property({ type: Number }) contentHeight = 0
  @property({ type: Number }) calendarHeight = 0
  @property({ type: Number }) rowHeaderWidth = 0
  @property({ type: Object }) currentTime = new Date()
  @property({ attribute: false }) progressLineItems?: Array<{
    series: ResolvedProgressLineSeries
    report: ProgressLineReport
  }>
  @property({ attribute: false }) precomputedLayouts?: Array<{
    laneResult?: { tasksRef?: unknown; tasksWithLanes: any[]; laneCount: number }
  }>

  private _scrollLeft = 0
  private _scrollTop = 0

  @property({ type: Number })
  get scrollLeft(): number {
    return this._scrollLeft
  }
  set scrollLeft(val: number) {
    const oldVal = this._scrollLeft
    if (oldVal === val) return
    this._scrollLeft = val
    this.requestUpdate('scrollLeft', oldVal)
  }

  @property({ type: Number })
  get scrollTop(): number {
    return this._scrollTop
  }
  set scrollTop(val: number) {
    const oldVal = this._scrollTop
    if (oldVal === val) return
    this._scrollTop = val
    this.requestUpdate('scrollTop', oldVal)
  }

  @state() private isCollapsed = false
  @state() private isDragging = false
  @state() private isHeaderDragging = false
  @state() private isResizing = false
  @state() private customWidth: number | null = null
  @state() private customHeight: number | null = null
  @state() private position: { right: number; bottom: number } | null = null

  @query('canvas') private canvasEl?: HTMLCanvasElement
  @query('.minimap-viewport') private viewportEl?: HTMLElement

  private dragStartX = 0
  private dragStartY = 0
  private dragStartScrollLeft = 0
  private dragStartScrollTop = 0

  private headerDragStartX = 0
  private headerDragStartY = 0
  private headerDragOriginRight = 0
  private headerDragOriginBottom = 0

  private resizeHandleType = ''
  private resizeStartPointerX = 0
  private resizeStartPointerY = 0
  private resizeStartWidth = 0
  private resizeStartHeight = 0
  private resizeStartOriginRight = 0
  private resizeStartOriginBottom = 0

  private lastParentWidth: number | null = null
  private lastParentHeight: number | null = null
  private lastMinimapWidth: number | null = null
  private lastMinimapHeight: number | null = null
  private _measuredParentWidth = 0
  private _measuredParentHeight = 0
  private _hasRenderedCanvas = false
  private _cachedDisplayRowLanes: {
    rowsRef: GanttRow[]
    showHidden: boolean
    items: Array<{ row: GanttRow; tasksWithLanes: any[]; laneCount: number }>
  } | null = null
  private parentResizeObserver: ResizeObserver | null = null

  static styles = css`
    :host {
      display: block;
      position: absolute;
      right: 16px;
      bottom: 16px;
      z-index: 1000;
      user-select: none;
      -webkit-user-select: none;
    }

    .minimap-container {
      position: relative;
      border-radius: 8px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18), 0 0 0 1px var(--minimap-border, #cbd5e1);
      background-color: var(--minimap-bg, rgba(255, 255, 255, 0.92));
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      overflow: visible;
      opacity: var(--minimap-opacity, 1);
      transition: opacity 0.2s ease, box-shadow 0.2s ease;
    }

    .minimap-container:hover,
    .minimap-container.resizing,
    .minimap-container:has(.minimap-header.dragging),
    .minimap-container:has(.minimap-viewport.dragging) {
      opacity: 1;
    }

    .minimap-container.resizing {
      transition: none;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28), 0 0 0 1.5px var(--minimap-viewport-border, #3b82f6);
    }

    .minimap-inner-wrapper {
      position: relative;
      border-radius: 8px;
      overflow: hidden;
    }

    .minimap-resize-handle {
      position: absolute;
      z-index: 20;
      touch-action: none;
      background: transparent;
    }

    /* 四隅（コーナー）: 14px x 14px */
    .minimap-resize-handle.nw {
      top: -4px;
      left: -4px;
      width: 14px;
      height: 14px;
      cursor: nwse-resize;
    }
    .minimap-resize-handle.ne {
      top: -4px;
      right: -4px;
      width: 14px;
      height: 14px;
      cursor: nesw-resize;
    }
    .minimap-resize-handle.sw {
      bottom: -4px;
      left: -4px;
      width: 14px;
      height: 14px;
      cursor: nesw-resize;
    }
    .minimap-resize-handle.se {
      bottom: -4px;
      right: -4px;
      width: 14px;
      height: 14px;
      cursor: nwse-resize;
    }

    /* 四辺（エッジ） */
    .minimap-resize-handle.w {
      top: 10px;
      bottom: 10px;
      left: -4px;
      width: 8px;
      cursor: ew-resize;
    }
    .minimap-resize-handle.e {
      top: 10px;
      bottom: 10px;
      right: -4px;
      width: 8px;
      cursor: ew-resize;
    }
    .minimap-resize-handle.n {
      left: 10px;
      right: 10px;
      top: -4px;
      height: 8px;
      cursor: ns-resize;
    }
    .minimap-resize-handle.s {
      left: 10px;
      right: 10px;
      bottom: -4px;
      height: 8px;
      cursor: ns-resize;
    }

    .minimap-resize-indicator {
      position: absolute;
      top: 2px;
      left: 2px;
      width: 6px;
      height: 6px;
      border-top: 2px solid var(--minimap-text, #475569);
      border-left: 2px solid var(--minimap-text, #475569);
      border-top-left-radius: 3px;
      opacity: 0.35;
      pointer-events: none;
    }

    .minimap-container:hover {
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.22), 0 0 0 1px var(--minimap-border, #cbd5e1);
    }

    .minimap-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 5px 8px;
      font-size: 11px;
      font-weight: 600;
      color: var(--minimap-text, #475569);
      border-bottom: 1px solid var(--minimap-border, #cbd5e1);
      background: rgba(0, 0, 0, 0.03);
      cursor: grab;
      touch-action: none;
    }

    .minimap-header:active,
    .minimap-header.dragging {
      cursor: grabbing;
      background: rgba(0, 0, 0, 0.06);
    }

    .minimap-title {
      display: flex;
      align-items: center;
      gap: 5px;
      line-height: 1;
      pointer-events: none;
    }

    .minimap-drag-icon {
      opacity: 0.5;
      display: flex;
      align-items: center;
    }

    .minimap-toggle-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      height: 18px;
      border-radius: 4px;
      border: none;
      background: transparent;
      color: var(--minimap-text, #475569);
      cursor: pointer;
      padding: 0;
      transition: background-color 0.15s ease;
    }

    .minimap-toggle-btn:hover {
      background: rgba(0, 0, 0, 0.08);
    }

    .minimap-body {
      position: relative;
      cursor: crosshair;
      overflow: hidden;
    }

    canvas {
      display: block;
    }

    .minimap-viewport {
      position: absolute;
      border: 1.5px solid var(--minimap-viewport-border, #3b82f6);
      background-color: var(--minimap-viewport, rgba(59, 130, 246, 0.2));
      border-radius: 8px;
      cursor: grab;
      box-sizing: border-box;
      pointer-events: auto;
      transition: border-color 0.15s ease, background-color 0.15s ease;
    }

    .minimap-viewport.dragging {
      cursor: grabbing;
      background-color: var(--minimap-viewport-active, rgba(59, 130, 246, 0.3));
    }

    .minimap-collapsed-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border-radius: 8px;
      border: 1px solid var(--minimap-border, #cbd5e1);
      background-color: var(--minimap-bg, rgba(255, 255, 255, 0.92));
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      color: var(--minimap-text, #475569);
      cursor: pointer;
      padding: 0;
      opacity: var(--minimap-opacity, 1);
      transition: opacity 0.2s ease, transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
    }

    .minimap-collapsed-btn:hover {
      opacity: 1;
      transform: scale(1.05);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
    }
  `

  override connectedCallback() {
    super.connectedCallback()
    if (this.option?.minimap?.collapsed !== undefined) {
      this.isCollapsed = this.option.minimap.collapsed
    }
    this.initPositionFromOption()
    this.setupParentResizeObserver()
  }

  private initPositionFromOption() {
    if (!this.option?.minimap?.position) {
      if (this.option?.minimap?.position === null) {
        this.position = null
      }
      return
    }
    const pos = this.option.minimap.position
    if (typeof pos.right === 'number' && typeof pos.bottom === 'number') {
      this.position = { right: pos.right, bottom: pos.bottom }
    }
  }

  override firstUpdated(changedProperties: PropertyValues) {
    super.firstUpdated(changedProperties)
    this.setupParentResizeObserver()
    const { width, height } = this.getParentDimensions(true)
    if (width > 0 && height > 0) {
      this.lastParentWidth = width
      this.lastParentHeight = height
      this.lastMinimapWidth = this.minimapWidth
      this.lastMinimapHeight = this.minimapHeight
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.parentResizeObserver?.disconnect()
    this.parentResizeObserver = null
  }

  /**
   * 親チャートのスクロール時に Lit 再レンダリングおよび Canvas 再描画を伴わず
   * ビューポート枠の DOM 位置のみを直接同期する。
   */
  public syncScrollPosition(scrollLeft: number, scrollTop: number): void {
    if (this._scrollLeft === scrollLeft && this._scrollTop === scrollTop) return
    this._scrollLeft = scrollLeft
    this._scrollTop = scrollTop
    if (this.isCollapsed) return
    const vp = this.viewportEl ?? (this.shadowRoot?.querySelector('.minimap-viewport') as HTMLElement | null)
    if (!vp) return
    const scaleX = this.scaleX
    const scaleY = this.scaleY
    const minimapW = this.minimapWidth
    const minimapH = this.minimapHeight
    const vpLeft = Math.max(0, scrollLeft * scaleX)
    const vpTop = Math.max(0, scrollTop * scaleY)
    const vpWidth = Math.min(minimapW - vpLeft, Math.max(12, this.viewportWidth * scaleX))
    const vpHeight = Math.min(minimapH - vpTop, Math.max(8, this.viewportHeight * scaleY))
    vp.style.left = `${vpLeft}px`
    vp.style.top = `${vpTop}px`
    vp.style.width = `${vpWidth}px`
    vp.style.height = `${vpHeight}px`
  }

  private getParentTarget(): HTMLElement | null {
    return (this.parentElement as HTMLElement | null) ?? (this.offsetParent as HTMLElement | null) ?? ((this.getRootNode() as ShadowRoot)?.host as HTMLElement | null)
  }

  private getParentDimensions(forceMeasure = false): { width: number; height: number } {
    if (!forceMeasure && this._measuredParentWidth > 0 && this._measuredParentHeight > 0) {
      return { width: this._measuredParentWidth, height: this._measuredParentHeight }
    }
    const parentEl = this.getParentTarget()
    const parentRect = parentEl?.getBoundingClientRect()
    const measuredW =
      parentRect?.width && parentRect.width > 0
        ? parentRect.width
        : parentEl?.clientWidth && parentEl.clientWidth > 0
          ? parentEl.clientWidth
          : 0
    const measuredH =
      parentRect?.height && parentRect.height > 0
        ? parentRect.height
        : parentEl?.clientHeight && parentEl.clientHeight > 0
          ? parentEl.clientHeight
          : 0
    if (measuredW > 0 && measuredH > 0) {
      this._measuredParentWidth = measuredW
      this._measuredParentHeight = measuredH
      return { width: measuredW, height: measuredH }
    }
    const width =
      measuredW > 0
        ? measuredW
        : this.viewportWidth > 0
          ? this.viewportWidth
          : typeof window !== 'undefined' && window.innerWidth > 0
            ? window.innerWidth
            : 1200
    const height =
      measuredH > 0
        ? measuredH
        : this.viewportHeight > 0
          ? this.viewportHeight
          : typeof window !== 'undefined' && window.innerHeight > 0
            ? window.innerHeight
            : 800
    return { width, height }
  }

  private setupParentResizeObserver() {
    if (typeof ResizeObserver === 'undefined') return
    if (this.parentResizeObserver) return

    const parentEl = this.getParentTarget()
    if (!parentEl) return

    this.parentResizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cr = entry.contentRect
        if (cr && cr.width > 0 && cr.height > 0) {
          this._measuredParentWidth = cr.width
          this._measuredParentHeight = cr.height
          this.handleParentResize(cr.width, cr.height)
        }
      }
    })
    this.parentResizeObserver.observe(parentEl)
  }

  private handleParentResize(newWidth: number, newHeight: number) {
    if (newWidth <= 0 || newHeight <= 0) return

    const currentMinimapH = this.minimapHeight
    const currentMinimapW = this.minimapWidth

    if (this.lastParentWidth === null || this.lastParentHeight === null || this.lastMinimapHeight === null || this.lastMinimapWidth === null) {
      this.lastParentWidth = newWidth
      this.lastParentHeight = newHeight
      this.lastMinimapWidth = currentMinimapW
      this.lastMinimapHeight = currentMinimapH
      return
    }

    this.lastParentWidth = newWidth
    this.lastParentHeight = newHeight
    this.lastMinimapWidth = currentMinimapW
    this.lastMinimapHeight = currentMinimapH

    if (this.isHeaderDragging || this.isResizing) return

    if (this.position) {
      const currentW = this.isCollapsed ? 32 : currentMinimapW
      const currentH = this.isCollapsed ? 32 : (currentMinimapH + 28)

      // CSSが right/bottom なので、親要素の拡大縮小時も自動的に右下基準を維持
      // 親要素が小さくなってミニマップが親要素の左上からはみ出る場合のみクランプ
      const maxRight = Math.max(0, newWidth - currentW)
      const maxBottom = Math.max(0, newHeight - currentH)

      const clampedRight = Math.max(0, Math.min(maxRight, this.position.right))
      const clampedBottom = Math.max(0, Math.min(maxBottom, this.position.bottom))

      if (clampedRight !== this.position.right || clampedBottom !== this.position.bottom) {
        this.position = { right: clampedRight, bottom: clampedBottom }
        this.updateHostPosition()
        this.dispatchEvent(
          new CustomEvent<MinimapMoveEventDetail>('minimap-move', {
            detail: {
              right: clampedRight,
              bottom: clampedBottom,
            },
            bubbles: true,
            composed: true,
          }),
        )
      }
    }
  }

  override willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (changedProperties.has('option')) {
      if (this.option?.minimap?.collapsed !== undefined) {
        this.isCollapsed = this.option.minimap.collapsed
      }
      if (!this.isHeaderDragging && !this.isResizing) {
        if (this.option?.minimap?.position) {
          this.initPositionFromOption()
        } else if (this.option?.minimap?.position === null) {
          this.position = null
        }
        if (this.option?.minimap?.width !== undefined) {
          this.customWidth = this.option.minimap.width
        }
        if (this.option?.minimap?.height !== undefined) {
          this.customHeight = this.option.minimap.height
        }
      }
    }
    if (
      changedProperties.has('viewportWidth') ||
      changedProperties.has('viewportHeight') ||
      changedProperties.has('contentHeight') ||
      changedProperties.has('contentWidth') ||
      changedProperties.has('rows')
    ) {
      const forceMeasure = changedProperties.has('viewportWidth') || changedProperties.has('viewportHeight')
      const { width, height } = this.getParentDimensions(forceMeasure)
      if (width > 0 && height > 0) {
        this.handleParentResize(width, height)
      }
    }
  }

  override updated(changedProperties: PropertyValues) {
    super.updated(changedProperties)
    if (
      changedProperties.has('position') ||
      changedProperties.has('isCollapsed') ||
      !this._hasRenderedCanvas
    ) {
      this.updateHostPosition()
    }
    if (!this.isCollapsed) {
      const needsCanvasRedraw =
        !this._hasRenderedCanvas ||
        changedProperties.has('rows') ||
        changedProperties.has('option') ||
        changedProperties.has('theme') ||
        changedProperties.has('contentWidth') ||
        changedProperties.has('contentHeight') ||
        changedProperties.has('viewportWidth') ||
        changedProperties.has('viewportHeight') ||
        changedProperties.has('calendarHeight') ||
        changedProperties.has('currentTime') ||
        changedProperties.has('isCollapsed') ||
        changedProperties.has('customWidth') ||
        changedProperties.has('customHeight') ||
        changedProperties.has('precomputedLayouts') ||
        changedProperties.has('progressLineItems')
      if (needsCanvasRedraw) {
        this.renderCanvas()
        this._hasRenderedCanvas = true
      }
    }
  }

  private updateHostPosition() {
    if (!this.isCollapsed && this.position) {
      this.style.right = `${this.position.right}px`
      this.style.bottom = `${this.position.bottom}px`
      this.style.left = 'auto'
      this.style.top = 'auto'
    } else {
      this.style.right = ''
      this.style.bottom = ''
      this.style.left = ''
      this.style.top = ''
    }
  }

  private handleHeaderPointerDown(e: PointerEvent) {
    // 最小化ボタン等をクリックした場合はドラッグを開始しない
    if ((e.target as HTMLElement).closest('.minimap-toggle-btn')) return

    e.preventDefault()
    e.stopPropagation()

    const header = e.currentTarget as HTMLElement
    header.setPointerCapture(e.pointerId)
    this.isHeaderDragging = true

    // 現在の配置（親要素に対する右下基準の相対位置）を初期値として設定
    const hostRect = this.getBoundingClientRect()
    const parentRect = this.parentElement?.getBoundingClientRect() ?? this.offsetParent?.getBoundingClientRect()

    if (parentRect && (parentRect.width > 0 || parentRect.height > 0)) {
      const curRight = parentRect.right - hostRect.right
      const curBottom = parentRect.bottom - hostRect.bottom
      this.position = { right: curRight, bottom: curBottom }
    } else if (!this.position) {
      this.position = { right: 16, bottom: 16 }
    }

    const { width: pW, height: pH } = this.getParentDimensions(true)
    this.lastParentWidth = pW
    this.lastParentHeight = pH
    this.lastMinimapWidth = this.minimapWidth
    this.lastMinimapHeight = this.minimapHeight

    this.headerDragStartX = e.clientX
    this.headerDragStartY = e.clientY
    this.headerDragOriginRight = this.position?.right ?? 16
    this.headerDragOriginBottom = this.position?.bottom ?? 16
  }

  private handleHeaderPointerMove(e: PointerEvent) {
    if (!this.isHeaderDragging) return
    e.preventDefault()
    e.stopPropagation()

    const dx = e.clientX - this.headerDragStartX
    const dy = e.clientY - this.headerDragStartY

    // 右に動くと右端からの距離(right)は減少し、下に動くと下端からの距離(bottom)は減少する
    const nextRight = this.headerDragOriginRight - dx
    const nextBottom = this.headerDragOriginBottom - dy

    // 親要素の領域内でクランプ
    const { width: parentWidth, height: parentHeight } = this.getParentDimensions()

    const currentW = this.isCollapsed ? 32 : this.minimapWidth
    const currentH = this.isCollapsed ? 32 : (this.minimapHeight + 28)

    const maxRight = Math.max(0, parentWidth - currentW)
    const maxBottom = Math.max(0, parentHeight - currentH)

    const clampedRight = Math.max(0, Math.min(maxRight, nextRight))
    const clampedBottom = Math.max(0, Math.min(maxBottom, nextBottom))

    this.position = { right: clampedRight, bottom: clampedBottom }
    this.updateHostPosition()
  }

  private handleHeaderPointerUp(e: PointerEvent) {
    if (!this.isHeaderDragging) return
    e.preventDefault()
    e.stopPropagation()

    const header = e.currentTarget as HTMLElement
    try {
      header.releasePointerCapture(e.pointerId)
    } catch {
      // ignore
    }
    this.isHeaderDragging = false

    const { width: pW, height: pH } = this.getParentDimensions()
    this.lastParentWidth = pW
    this.lastParentHeight = pH
    this.lastMinimapWidth = this.minimapWidth
    this.lastMinimapHeight = this.minimapHeight

    if (this.position) {
      this.dispatchEvent(
        new CustomEvent<MinimapMoveEventDetail>('minimap-move', {
          detail: {
            right: this.position.right,
            bottom: this.position.bottom,
          },
          bubbles: true,
          composed: true,
        }),
      )
    }
  }

  private get isResizable(): boolean {
    return this.option?.minimap?.resizable !== false
  }

  private get minMinimapWidth(): number {
    return this.option?.minimap?.minWidth ?? 120
  }

  private get maxMinimapWidth(): number {
    const { width: parentW } = this.getParentDimensions()
    const calculatedMax = Math.max(this.minMinimapWidth, Math.round(parentW * 0.8))
    return this.option?.minimap?.maxWidth ?? Math.max(this.minMinimapWidth, Math.min(800, calculatedMax))
  }

  private get minMinimapHeight(): number {
    return this.option?.minimap?.minHeight ?? 60
  }

  private get baseMinimapWidth(): number {
    return this.customWidth ?? this.option?.minimap?.width ?? 200
  }

  private get baseMinimapHeight(): number {
    return this.customHeight ?? this.option?.minimap?.height ?? 120
  }

  private get maxMinimapHeight(): number {
    const { height: parentH } = this.getParentDimensions()
    const calculatedMax = Math.max(this.minMinimapHeight, Math.round(parentH * 0.8))
    return this.option?.minimap?.maxHeight ?? Math.max(this.minMinimapHeight, Math.min(600, calculatedMax))
  }

  private get preserveAspectRatio(): boolean {
    return this.option?.minimap?.preserveAspectRatio !== false
  }

  /**
   * アスペクト比維持（等倍スケーリング）時の共通スケール
   * baseMinimapWidth x baseMinimapHeight の最大バウンディングボックスに収まる最大の等倍縮尺
   */
  private get uniformScale(): number {
    const sX = this.baseMinimapWidth / this.effectiveContentWidth
    if (this.customHeight !== null) {
      const sY = this.customHeight / this.effectiveContentHeight
      return Math.min(sX, sY)
    }
    if (this.option?.minimap?.height !== undefined) {
      const sY = this.option.minimap.height / this.effectiveContentHeight
      return Math.min(sX, sY)
    }
    // option.minimap.height が未指定の場合は、幅基準（ただし maxHeight を超えない）
    const maxScaleY = this.maxMinimapHeight / this.effectiveContentHeight
    return Math.min(sX, maxScaleY)
  }

  private get scaleX(): number {
    if (this.preserveAspectRatio) {
      return this.uniformScale
    }
    return this.minimapWidth / this.effectiveContentWidth
  }

  private get scaleY(): number {
    if (this.preserveAspectRatio) {
      return this.uniformScale
    }
    return this.minimapHeight / this.effectiveContentHeight
  }

  private get minimapWidth(): number {
    if (!this.preserveAspectRatio) {
      return this.baseMinimapWidth
    }
    return Math.max(40, Math.round(this.effectiveContentWidth * this.uniformScale))
  }

  private get minimapHeight(): number {
    if (!this.preserveAspectRatio) {
      return this.baseMinimapHeight
    }
    return Math.max(20, Math.round(this.effectiveContentHeight * this.uniformScale))
  }

  private handleResizePointerDown(e: PointerEvent, handle: string) {
    e.preventDefault()
    e.stopPropagation()

    const target = e.currentTarget as HTMLElement
    target.setPointerCapture(e.pointerId)

    this.isResizing = true
    this.resizeHandleType = handle
    this.resizeStartPointerX = e.clientX
    this.resizeStartPointerY = e.clientY
    this.resizeStartWidth = this.minimapWidth
    this.resizeStartHeight = this.minimapHeight

    const hostRect = this.getBoundingClientRect()
    const parentRect = this.parentElement?.getBoundingClientRect() ?? this.offsetParent?.getBoundingClientRect()
    if (parentRect && (parentRect.width > 0 || parentRect.height > 0)) {
      const curRight = parentRect.right - hostRect.right
      const curBottom = parentRect.bottom - hostRect.bottom
      this.position = { right: curRight, bottom: curBottom }
    } else if (!this.position) {
      this.position = { right: 16, bottom: 16 }
    }
    this.resizeStartOriginRight = this.position?.right ?? 16
    this.resizeStartOriginBottom = this.position?.bottom ?? 16

    const { width: pW, height: pH } = this.getParentDimensions(true)
    this.lastParentWidth = pW
    this.lastParentHeight = pH
    this.lastMinimapWidth = this.minimapWidth
    this.lastMinimapHeight = this.minimapHeight
  }

  private handleResizePointerMove(e: PointerEvent) {
    if (!this.isResizing) return
    e.preventDefault()
    e.stopPropagation()

    const dx = e.clientX - this.resizeStartPointerX
    const dy = e.clientY - this.resizeStartPointerY

    let deltaW = 0
    let deltaH = 0

    if (this.resizeHandleType.includes('e')) deltaW = dx
    if (this.resizeHandleType.includes('w')) deltaW = -dx
    if (this.resizeHandleType.includes('s')) deltaH = dy
    if (this.resizeHandleType.includes('n')) deltaH = -dy

    const minW = this.minMinimapWidth
    const maxW = this.maxMinimapWidth
    const minH = this.minMinimapHeight
    const maxH = this.maxMinimapHeight

    if (this.preserveAspectRatio) {
      const aspect = this.effectiveContentWidth / this.effectiveContentHeight
      const effectiveDelta = Math.abs(deltaW) >= Math.abs(deltaH) ? deltaW : deltaH * aspect
      const targetW = Math.max(minW, Math.min(maxW, Math.round(this.resizeStartWidth + effectiveDelta)))
      const targetH = Math.max(minH, Math.min(maxH, Math.round(targetW / aspect)))

      this.customWidth = targetW
      this.customHeight = targetH

      if (this.position) {
        let newRight = this.resizeStartOriginRight
        let newBottom = this.resizeStartOriginBottom

        // 右側ハンドル (e, ne, se) は左端固定にするため right を調整
        if (this.resizeHandleType.includes('e')) {
          newRight = this.resizeStartOriginRight - (targetW - this.resizeStartWidth)
        }
        // 下側ハンドル (s, se, sw) は上端固定にするため bottom を調整
        if (this.resizeHandleType.includes('s')) {
          newBottom = this.resizeStartOriginBottom - (targetH - this.resizeStartHeight)
        }

        this.position = { right: Math.max(0, newRight), bottom: Math.max(0, newBottom) }
        this.updateHostPosition()
      }
    } else {
      if (deltaW !== 0) {
        const targetW = Math.max(minW, Math.min(maxW, Math.round(this.resizeStartWidth + deltaW)))
        this.customWidth = targetW
        if (this.position && this.resizeHandleType.includes('e')) {
          const newRight = this.resizeStartOriginRight - (targetW - this.resizeStartWidth)
          this.position = { ...this.position, right: Math.max(0, newRight) }
        }
      }
      if (deltaH !== 0) {
        const targetH = Math.max(minH, Math.min(maxH, Math.round(this.resizeStartHeight + deltaH)))
        this.customHeight = targetH
        if (this.position && this.resizeHandleType.includes('s')) {
          const newBottom = this.resizeStartOriginBottom - (targetH - this.resizeStartHeight)
          this.position = { ...this.position, bottom: Math.max(0, newBottom) }
        }
      }
      if (this.position) {
        this.updateHostPosition()
      }
    }
  }

  private handleResizePointerUp(e: PointerEvent) {
    if (!this.isResizing) return
    e.preventDefault()
    e.stopPropagation()

    const target = e.currentTarget as HTMLElement
    try {
      target.releasePointerCapture(e.pointerId)
    } catch {
      // ignore
    }
    this.isResizing = false

    const { width: pW, height: pH } = this.getParentDimensions()
    this.lastParentWidth = pW
    this.lastParentHeight = pH
    this.lastMinimapWidth = this.minimapWidth
    this.lastMinimapHeight = this.minimapHeight

    const posDetail = this.position
      ? {
          right: this.position.right,
          bottom: this.position.bottom,
        }
      : undefined

    this.dispatchEvent(
      new CustomEvent<MinimapResizeEventDetail>('minimap-resize', {
        detail: {
          width: this.minimapWidth,
          height: this.minimapHeight,
          position: posDetail,
        },
        bubbles: true,
        composed: true,
      }),
    )

    if (this.position) {
      this.dispatchEvent(
        new CustomEvent<MinimapMoveEventDetail>('minimap-move', {
          detail: {
            right: this.position.right,
            bottom: this.position.bottom,
          },
          bubbles: true,
          composed: true,
        }),
      )
    }
  }

  private get effectiveContentWidth(): number {
    return Math.max(this.contentWidth, this.viewportWidth, 1)
  }

  private get effectiveContentHeight(): number {
    return Math.max(this.contentHeight, this.viewportHeight, 1)
  }

  private renderCanvas() {
    const canvas = this.canvasEl
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const width = this.minimapWidth
    const height = this.minimapHeight
    const dpr = window.devicePixelRatio || 1

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr
      canvas.height = height * dpr
    }

    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, width, height)

    const colors = getThemeColors(this.theme, this.option?.customTheme)
    const scaleX = this.scaleX
    const scaleY = this.scaleY

    // 全体背景描画
    ctx.fillStyle = colors.minimapBg ?? (this.theme === 'dark' ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)')
    ctx.fillRect(0, 0, width, height)

    const calHeightMini = this.calendarHeight * scaleY

    // カレンダーヘッダー領域の背景
    if (calHeightMini > 0) {
      ctx.fillStyle = colors.calendarBg ?? (this.theme === 'dark' ? '#0f172a' : '#e2e8f0')
      ctx.fillRect(0, 0, width, calHeightMini)
    }

    // タイムライン期間ハイライト（Time Ranges）の背景帯描画（タスクバーより奥）
    if (
      this.option?.minimap?.showTimeRanges !== false &&
      this.option?.calendar?.timeRanges &&
      this.option.calendar.timeRanges.length > 0 &&
      this.option.calendar.start &&
      this.option.calendar.end
    ) {
      const resolvedRanges = resolveVisibleTimeRanges(
        this.option.calendar.timeRanges,
        this.option.calendar.start,
        this.option.calendar.end,
        this.option.calendar.pxPerDay ?? 30,
        this.option.calendar.pxPerMonth,
        0,
        Number.POSITIVE_INFINITY,
        true,
      )
      for (const item of resolvedRanges) {
        const rx = item.left * scaleX
        const rw = Math.max(item.width * scaleX, 1)
        ctx.fillStyle =
          item.range.color ??
          colors.timeRangeBg ??
          (this.theme === 'dark' ? 'rgba(96, 165, 250, 0.16)' : 'rgba(59, 130, 246, 0.12)')
        ctx.fillRect(rx, calHeightMini, rw, Math.max(0, height - calHeightMini))
      }
    }

    // 行グリッドラインおよびタスク描画
    const showHidden = Boolean(this.option?.showHiddenRows)
    const displayRows = showHidden ? this.rows : this.rows.filter((r) => r.visible !== false)
    const canUsePrecomputed =
      Boolean(this.precomputedLayouts) && this.precomputedLayouts!.length === displayRows.length

    let rowLaneItems: Array<{ row: GanttRow; tasksWithLanes: any[]; laneCount: number }>
    if (!canUsePrecomputed) {
      if (
        this._cachedDisplayRowLanes &&
        this._cachedDisplayRowLanes.rowsRef === this.rows &&
        this._cachedDisplayRowLanes.showHidden === showHidden
      ) {
        rowLaneItems = this._cachedDisplayRowLanes.items
      } else {
        rowLaneItems = displayRows.map((row) => {
          const { tasksWithLanes, laneCount } = calculateTaskLanes(row.tasks || [])
          return { row, tasksWithLanes, laneCount }
        })
        this._cachedDisplayRowLanes = {
          rowsRef: this.rows,
          showHidden,
          items: rowLaneItems,
        }
      }
    } else {
      rowLaneItems = []
    }

    const barHeight = this.option?.bar?.height ?? DEFAULT_BAR_HEIGHT
    const barMargin = this.option?.bar?.margin ?? DEFAULT_BAR_MARGIN
    const laneStride = barHeight + barMargin * 2

    let currentY = this.calendarHeight
    const startDate = this.option?.calendar?.start ?? new Date()
    const pxPerDay = this.option?.calendar?.pxPerDay ?? 30
    const pxPerMonth = this.option?.calendar?.pxPerMonth
    const zebraFill = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)'
    const progressFill = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.25)'
    const dividerYs: number[] = []

    for (let i = 0; i < displayRows.length; i++) {
      const row = displayRows[i]
      let tasksWithLanes: any[]
      let laneCount: number
      if (canUsePrecomputed) {
        const pre = this.precomputedLayouts![i]?.laneResult
        if (pre && pre.tasksRef === row.tasks) {
          tasksWithLanes = pre.tasksWithLanes
          laneCount = pre.laneCount
        } else {
          const calc = calculateTaskLanes(row.tasks || [])
          tasksWithLanes = calc.tasksWithLanes
          laneCount = calc.laneCount
        }
      } else {
        tasksWithLanes = rowLaneItems[i].tasksWithLanes
        laneCount = rowLaneItems[i].laneCount
      }
      const rowHeight = laneCount * laneStride

      const rowTopMini = currentY * scaleY
      const rowHeightMini = Math.max(rowHeight * scaleY, 1)

      // 偶数行の薄いゼブラ背景（チャート領域）
      if (i % 2 === 1) {
        ctx.fillStyle = zebraFill
        ctx.fillRect(0, rowTopMini, width, rowHeightMini)
      }

      dividerYs.push(rowTopMini + rowHeightMini)

      // タスクの描画
      for (const task of tasksWithLanes) {
        const taskX = dateToX(task.start, startDate, pxPerDay, pxPerMonth)
        const taskEndX = dateToX(task.end, startDate, pxPerDay, pxPerMonth)
        const taskW = Math.max(taskEndX - taskX, 1)
        const taskY = currentY + task.lane * laneStride + barMargin

        const miniX = taskX * scaleX
        const miniY = taskY * scaleY
        const miniW = Math.max(taskW * scaleX, 1.5)
        const miniH = Math.max(barHeight * scaleY, 1.5)

        const isMilestone = task.type === 'milestone'
        const defaultColor =
          task.type === 'summary'
            ? (this.option?.tree?.summaryColor ?? '#334155')
            : isMilestone
              ? (this.option?.bar?.milestoneColor ?? '#8b5cf6')
              : (colors.minimapTask ?? '#3b82f6')
        const taskColor = extractTaskColor(task.style, defaultColor)
        ctx.fillStyle = taskColor

        // タスク描画（マイルストーンはひし形、通常タスクは矩形）
        if (isMilestone) {
          const r = Math.max(2, miniH / 2)
          const cy = miniY + miniH / 2
          ctx.beginPath()
          ctx.moveTo(miniX, cy - r)
          ctx.lineTo(miniX + r, cy)
          ctx.lineTo(miniX, cy + r)
          ctx.lineTo(miniX - r, cy)
          ctx.closePath()
          ctx.fill()
        } else if (miniW > 3 && miniH > 3) {
          ctx.beginPath()
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(miniX, miniY, miniW, miniH, 1)
          } else {
            ctx.rect(miniX, miniY, miniW, miniH)
          }
          ctx.fill()
        } else {
          ctx.fillRect(miniX, miniY, miniW, miniH)
        }

        // 進捗バーの描画
        if (
          typeof task.progress === 'number' &&
          !Number.isNaN(task.progress) &&
          this.option?.progress?.enabled !== false &&
          task.progress > 0
        ) {
          const progressClamped = Math.min(100, Math.max(0, task.progress))
          const progressW = (miniW * progressClamped) / 100
          if (progressW > 0.5) {
            ctx.fillStyle = progressFill
            if (miniW > 3 && miniH > 3) {
              ctx.beginPath()
              if (typeof ctx.roundRect === 'function') {
                ctx.roundRect(miniX, miniY, progressW, miniH, 1)
              } else {
                ctx.rect(miniX, miniY, progressW, miniH)
              }
              ctx.fill()
            } else {
              ctx.fillRect(miniX, miniY, progressW, miniH)
            }
          }
        }

        // ベースラインバーの描画 (ミニマップ)
        if (
          this.option?.baseline?.enabled === true &&
          task.baseline &&
          task.baseline.start &&
          task.baseline.end
        ) {
          const bStartX = dateToX(task.baseline.start, startDate, pxPerDay, pxPerMonth)
          const bEndX = dateToX(task.baseline.end, startDate, pxPerDay, pxPerMonth)
          const bW = Math.max(bEndX - bStartX, 1)

          const bMiniX = bStartX * scaleX
          const bMiniW = Math.max(bW * scaleX, 1.5)
          const bMiniH = Math.max(miniH * 0.3, 1)
          const bMiniY = miniY + miniH - bMiniH

          ctx.fillStyle = task.baseline.color ?? this.option?.baseline?.color ?? '#94a3b8'
          ctx.fillRect(bMiniX, bMiniY, bMiniW, bMiniH)
        }
      }

      currentY += rowHeight
    }

    // 行の区切り線を1パスでまとめて描画
    if (dividerYs.length > 0) {
      ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'
      ctx.lineWidth = 0.5
      ctx.beginPath()
      for (let i = 0; i < dividerYs.length; i++) {
        const y = dividerYs[i]
        ctx.moveTo(0, y)
        ctx.lineTo(width, y)
      }
      ctx.stroke()
    }

    // マイルストーンの描画
    if (this.option?.minimap?.showMilestones !== false && this.option?.calendar?.milestones) {
      for (const ms of this.option.calendar.milestones) {
        const msX = dateToX(ms.start, startDate, pxPerDay, pxPerMonth) * scaleX
        ctx.strokeStyle = ms.color || '#8b5cf6'
        ctx.lineWidth = 1
        ctx.setLineDash([2, 2])
        ctx.beginPath()
        ctx.moveTo(msX, calHeightMini)
        ctx.lineTo(msX, height)
        ctx.stroke()
        ctx.setLineDash([])
      }
    }

    // イナズマ線（進捗線）の描画
    if (
      this.option?.minimap?.showProgressLine !== false &&
      this.progressLineItems &&
      this.progressLineItems.length > 0
    ) {
      for (const { series, report } of this.progressLineItems) {
        const baseMiniX = report.baseX * scaleX
        ctx.strokeStyle = series.color ?? colors.progressLine ?? '#ef4444'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(baseMiniX, calHeightMini)
        for (let i = 0; i < report.points.length; i++) {
          const pt = report.points[i]
          ctx.lineTo(pt.x * scaleX, (this.calendarHeight + pt.y) * scaleY)
        }
        ctx.lineTo(baseMiniX, height)
        ctx.stroke()
      }
    }

    // 現在時刻線の描画
    if (
      this.option?.minimap?.showCurrentTime !== false &&
      this.option?.calendar?.showCurrentTime
    ) {
      const now = this.currentTime || new Date()
      const nowX = dateToX(now, startDate, pxPerDay, pxPerMonth) * scaleX
      if (nowX >= 0 && nowX <= width) {
        ctx.strokeStyle = colors.currentTimeLine || 'rgba(239, 68, 68, 0.7)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(nowX, calHeightMini)
        ctx.lineTo(nowX, height)
        ctx.stroke()
      }
    }

    ctx.restore()
  }

  private handleBodyPointerDown(e: PointerEvent) {
    // ビューポートファインダー以外のミニマップ領域をクリックした場合、その位置へジャンプ
    const target = e.target as HTMLElement
    if (target.classList.contains('minimap-viewport')) return

    const rect = this.canvasEl?.getBoundingClientRect()
    if (!rect) return

    const clickX = e.clientX - rect.left
    const clickY = e.clientY - rect.top

    const scaleX = this.scaleX
    const scaleY = this.scaleY

    // クリック位置がビューポートの中心になるように計算
    const targetScrollLeft = clickX / scaleX - this.viewportWidth / 2
    const targetScrollTop = clickY / scaleY - this.viewportHeight / 2

    const maxScrollLeft = Math.max(0, this.contentWidth - this.viewportWidth)
    const maxScrollTop = Math.max(0, this.contentHeight - this.viewportHeight)

    const newScrollLeft = Math.max(0, Math.min(maxScrollLeft, targetScrollLeft))
    const newScrollTop = Math.max(0, Math.min(maxScrollTop, targetScrollTop))

    this.dispatchScroll(newScrollLeft, newScrollTop)
  }

  private handleViewportPointerDown(e: PointerEvent) {
    e.stopPropagation()
    const target = e.currentTarget as HTMLElement
    target.setPointerCapture(e.pointerId)

    this.isDragging = true
    this.dragStartX = e.clientX
    this.dragStartY = e.clientY
    this.dragStartScrollLeft = this.scrollLeft
    this.dragStartScrollTop = this.scrollTop
  }

  private handleViewportPointerMove(e: PointerEvent) {
    if (!this.isDragging) return
    e.stopPropagation()

    const dx = e.clientX - this.dragStartX
    const dy = e.clientY - this.dragStartY

    const scaleX = this.scaleX
    const scaleY = this.scaleY

    const deltaScrollLeft = dx / scaleX
    const deltaScrollTop = dy / scaleY

    const maxScrollLeft = Math.max(0, this.contentWidth - this.viewportWidth)
    const maxScrollTop = Math.max(0, this.contentHeight - this.viewportHeight)

    const newScrollLeft = Math.max(0, Math.min(maxScrollLeft, this.dragStartScrollLeft + deltaScrollLeft))
    const newScrollTop = Math.max(0, Math.min(maxScrollTop, this.dragStartScrollTop + deltaScrollTop))

    this.dispatchScroll(newScrollLeft, newScrollTop)
  }

  private handleViewportPointerUp(e: PointerEvent) {
    if (!this.isDragging) return
    e.stopPropagation()
    const target = e.currentTarget as HTMLElement
    try {
      target.releasePointerCapture(e.pointerId)
    } catch {
      // ignore
    }
    this.isDragging = false
  }

  private dispatchScroll(scrollLeft: number, scrollTop: number) {
    this.dispatchEvent(
      new CustomEvent<MinimapScrollEventDetail>('minimap-scroll', {
        detail: { scrollLeft, scrollTop },
        bubbles: true,
        composed: true,
      }),
    )
  }

  private toggleCollapse(e: MouseEvent) {
    e.stopPropagation()
    this.isCollapsed = !this.isCollapsed
    this.dispatchEvent(
      new CustomEvent<MinimapCollapseEventDetail>('minimap-collapse', {
        detail: { collapsed: this.isCollapsed },
        bubbles: true,
        composed: true,
      }),
    )
  }

  override render() {
    const collapsible = this.option?.minimap?.collapsible !== false
    const colors = getThemeColors(this.theme, this.option?.customTheme)
    const minimapOpacity =
      typeof this.option?.minimap?.opacity === 'number'
        ? Math.max(0.1, Math.min(1, this.option.minimap.opacity))
        : 1

    const dynamicStyle = `
      --minimap-bg: ${colors.minimapBg};
      --minimap-border: ${colors.minimapBorder};
      --minimap-text: ${colors.text};
      --minimap-viewport: ${colors.minimapViewport};
      --minimap-viewport-border: ${colors.minimapViewportBorder};
      --minimap-opacity: ${minimapOpacity};
    `

    if (this.isCollapsed) {
      return html`
        <div style="${dynamicStyle}">
          <button
            class="minimap-collapsed-btn"
            title="ミニマップを展開"
            aria-label="ミニマップを展開"
            @click="${this.toggleCollapse}"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"></polygon>
              <line x1="9" y1="3" x2="9" y2="18"></line>
              <line x1="15" y1="6" x2="15" y2="21"></line>
            </svg>
          </button>
        </div>
      `
    }

    const scaleX = this.scaleX
    const scaleY = this.scaleY

    const vpLeft = Math.max(0, this.scrollLeft * scaleX)
    const vpTop = Math.max(0, this.scrollTop * scaleY)
    const vpWidth = Math.min(this.minimapWidth - vpLeft, Math.max(12, this.viewportWidth * scaleX))
    const vpHeight = Math.min(this.minimapHeight - vpTop, Math.max(8, this.viewportHeight * scaleY))

    return html`
      <div class="minimap-container ${this.isResizing ? 'resizing' : ''}" part="minimap" style="${dynamicStyle}; width: ${this.minimapWidth}px;">
        ${this.isResizable
          ? html`
              <div
                class="minimap-resize-handle nw"
                @pointerdown="${(e: PointerEvent) => this.handleResizePointerDown(e, 'nw')}"
                @pointermove="${this.handleResizePointerMove}"
                @pointerup="${this.handleResizePointerUp}"
                @pointercancel="${this.handleResizePointerUp}"
              ></div>
              <div
                class="minimap-resize-handle ne"
                @pointerdown="${(e: PointerEvent) => this.handleResizePointerDown(e, 'ne')}"
                @pointermove="${this.handleResizePointerMove}"
                @pointerup="${this.handleResizePointerUp}"
                @pointercancel="${this.handleResizePointerUp}"
              ></div>
              <div
                class="minimap-resize-handle sw"
                @pointerdown="${(e: PointerEvent) => this.handleResizePointerDown(e, 'sw')}"
                @pointermove="${this.handleResizePointerMove}"
                @pointerup="${this.handleResizePointerUp}"
                @pointercancel="${this.handleResizePointerUp}"
              ></div>
              <div
                class="minimap-resize-handle se"
                @pointerdown="${(e: PointerEvent) => this.handleResizePointerDown(e, 'se')}"
                @pointermove="${this.handleResizePointerMove}"
                @pointerup="${this.handleResizePointerUp}"
                @pointercancel="${this.handleResizePointerUp}"
              ></div>
              <div
                class="minimap-resize-handle w"
                @pointerdown="${(e: PointerEvent) => this.handleResizePointerDown(e, 'w')}"
                @pointermove="${this.handleResizePointerMove}"
                @pointerup="${this.handleResizePointerUp}"
                @pointercancel="${this.handleResizePointerUp}"
              ></div>
              <div
                class="minimap-resize-handle e"
                @pointerdown="${(e: PointerEvent) => this.handleResizePointerDown(e, 'e')}"
                @pointermove="${this.handleResizePointerMove}"
                @pointerup="${this.handleResizePointerUp}"
                @pointercancel="${this.handleResizePointerUp}"
              ></div>
              <div
                class="minimap-resize-handle n"
                @pointerdown="${(e: PointerEvent) => this.handleResizePointerDown(e, 'n')}"
                @pointermove="${this.handleResizePointerMove}"
                @pointerup="${this.handleResizePointerUp}"
                @pointercancel="${this.handleResizePointerUp}"
              ></div>
              <div
                class="minimap-resize-handle s"
                @pointerdown="${(e: PointerEvent) => this.handleResizePointerDown(e, 's')}"
                @pointermove="${this.handleResizePointerMove}"
                @pointerup="${this.handleResizePointerUp}"
                @pointercancel="${this.handleResizePointerUp}"
              ></div>
              <div class="minimap-resize-indicator"></div>
            `
          : ''}
        <div class="minimap-inner-wrapper">
          <div
            class="minimap-header ${this.isHeaderDragging ? 'dragging' : ''}"
            @pointerdown="${this.handleHeaderPointerDown}"
            @pointermove="${this.handleHeaderPointerMove}"
            @pointerup="${this.handleHeaderPointerUp}"
            @pointercancel="${this.handleHeaderPointerUp}"
          >
            <div class="minimap-title">
              <span class="minimap-drag-icon">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="8" cy="6" r="2.5"></circle>
                  <circle cx="16" cy="6" r="2.5"></circle>
                  <circle cx="8" cy="12" r="2.5"></circle>
                  <circle cx="16" cy="12" r="2.5"></circle>
                  <circle cx="8" cy="18" r="2.5"></circle>
                  <circle cx="16" cy="18" r="2.5"></circle>
                </svg>
              </span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"></polygon>
                <line x1="9" y1="3" x2="9" y2="18"></line>
                <line x1="15" y1="6" x2="15" y2="21"></line>
              </svg>
              <span>Overview</span>
            </div>
            ${collapsible
              ? html`
                  <button
                    class="minimap-toggle-btn"
                    title="ミニマップを折りたたむ"
                    aria-label="ミニマップを折りたたむ"
                    @click="${this.toggleCollapse}"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                  </button>
                `
              : ''}
          </div>
          <div
            class="minimap-body"
            style="width: ${this.minimapWidth}px; height: ${this.minimapHeight}px;"
            @pointerdown="${this.handleBodyPointerDown}"
          >
            <canvas
              style="width: ${this.minimapWidth}px; height: ${this.minimapHeight}px;"
            ></canvas>
            <div
              class="minimap-viewport ${this.isDragging ? 'dragging' : ''}"
              style="left: ${vpLeft}px; top: ${vpTop}px; width: ${vpWidth}px; height: ${vpHeight}px;"
              @pointerdown="${this.handleViewportPointerDown}"
              @pointermove="${this.handleViewportPointerMove}"
              @pointerup="${this.handleViewportPointerUp}"
              @pointercancel="${this.handleViewportPointerUp}"
            ></div>
          </div>
        </div>
      </div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gantt-minimap': GanttMinimapElement
  }
}
