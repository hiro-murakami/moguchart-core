import { svg, type SVGTemplateResult } from 'lit'
import type {
  GanttChartOptionProgressLine,
  ProgressLinePoint,
  ProgressLineReport,
} from '../core/types.js'
import type { ResolvedProgressLineSeries } from '../core/progress-line.js'
import { sanitizeCssValue } from '../core/utils.js'

export interface ProgressLineSvgOptions {
  items: Array<{ series: ResolvedProgressLineSeries; report: ProgressLineReport }>
  option: GanttChartOptionProgressLine
  calendarHeight: number
  totalHeight: number
  contentWidth: number
  labelWidth: number
  colors: {
    progressLine?: string
    progressLineBehind?: string
    progressLineAhead?: string
    progressLineBase?: string
    [key: string]: any
  }
  visibleStartY?: number
  visibleEndY?: number
  isExporting?: boolean
  onPointMouseEnter?: (
    event: MouseEvent,
    series: ResolvedProgressLineSeries,
    point: ProgressLinePoint,
  ) => void
  onPointMouseLeave?: () => void
  onPointClick?: (
    event: MouseEvent,
    series: ResolvedProgressLineSeries,
    point: ProgressLinePoint,
  ) => void
}

/**
 * Y座標昇順の頂点配列から、可視縦範囲 [minY, maxY] に関連する最小連続スライス（前後1頂点を含む）を二分探索で抽出する
 */
export function sliceVisibleProgressLinePoints(
  points: ProgressLinePoint[],
  visibleStartY: number,
  visibleEndY: number,
  marginPx = 120,
): { startIndex: number; endIndex: number } {
  const n = points.length
  if (n === 0) return { startIndex: 0, endIndex: -1 }

  const minY = visibleStartY - marginPx
  const maxY = visibleEndY + marginPx

  // lower bound: first index where points[i].y >= minY
  let lo = 0
  let hi = n
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (points[mid].y < minY) lo = mid + 1
    else hi = mid
  }
  const startIndex = Math.max(0, lo - 1)

  // upper bound: first index where points[i].y > maxY
  lo = startIndex
  hi = n
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (points[mid].y <= maxY) lo = mid + 1
    else hi = mid
  }
  const endIndex = Math.min(n - 1, lo)

  return { startIndex, endIndex }
}

/**
 * イナズマ線（進捗線 / Progress Line）の SVG オーバーレイを描画する。
 * 縦仮想スクロール時は可視範囲前後のセグメントのみをパス化して 60fps を維持する。
 */
export function renderProgressLineSvg(
  opts: ProgressLineSvgOptions,
): SVGTemplateResult | '' {
  const { items, option, calendarHeight, totalHeight, contentWidth, labelWidth, colors } = opts
  if (!items || items.length === 0 || totalHeight <= 0 || contentWidth <= 0) {
    return ''
  }

  const showBaseLine = option.showBaseLine !== false
  const colorByStatus = option.colorByStatus !== false
  const useVirtualY =
    !opts.isExporting &&
    opts.visibleStartY !== undefined &&
    opts.visibleEndY !== undefined &&
    opts.visibleEndY > opts.visibleStartY

  return svg`
    <svg
      class="progress-line-svg"
      part="progress-line-svg"
      width="${contentWidth}"
      height="${totalHeight}"
      style="
        top: ${calendarHeight}px;
        left: ${labelWidth}px;
        width: ${contentWidth}px;
        height: ${totalHeight}px;
      "
    >
      ${items.map(({ series, report }) => {
        const baseX = report.baseX
        const lineColor = sanitizeCssValue(
          series.color,
          colors.progressLine ?? '#ef4444',
        )
        const behindColor = sanitizeCssValue(
          series.behindColor,
          colors.progressLineBehind ?? '#dc2626',
        )
        const aheadColor = sanitizeCssValue(
          series.aheadColor,
          colors.progressLineAhead ?? '#16a34a',
        )
        const baseLineColor = sanitizeCssValue(
          series.baseLineColor,
          colors.progressLineBase ?? 'rgba(239, 68, 68, 0.35)',
        )
        const strokeWidth = series.strokeWidth
        const dashArray = series.strokeDasharray
          ? sanitizeCssValue(series.strokeDasharray, '')
          : ''
        const pointRadius = series.pointRadius

        const points = report.points
        const { startIndex, endIndex } = useVirtualY
          ? sliceVisibleProgressLinePoints(points, opts.visibleStartY!, opts.visibleEndY!)
          : { startIndex: 0, endIndex: points.length - 1 }

        const segments: string[] = []
        if (points.length === 0) {
          segments.push(`M ${baseX} 0 L ${baseX} ${totalHeight}`)
        } else if (startIndex <= endIndex) {
          if (startIndex === 0) {
            segments.push(`M ${baseX} 0`)
            segments.push(`L ${points[0].x} ${points[0].y}`)
          } else {
            segments.push(`M ${points[startIndex].x} ${points[startIndex].y}`)
          }
          for (let i = startIndex + 1; i <= endIndex; i++) {
            segments.push(`L ${points[i].x} ${points[i].y}`)
          }
          if (endIndex === points.length - 1) {
            segments.push(`L ${baseX} ${totalHeight}`)
          }
        }

        const pathD = segments.join(' ')
        const interactivePoints: ProgressLinePoint[] = []
        if (pointRadius > 0 && startIndex <= endIndex) {
          for (let i = startIndex; i <= endIndex; i++) {
            if (points[i].status !== 'skipped') {
              interactivePoints.push(points[i])
            }
          }
        }

        return svg`
          <g class="progress-line-series" data-progress-line-id="${series.id}">
            ${showBaseLine
              ? svg`
                  <line
                    class="progress-line-base"
                    x1="${baseX}"
                    y1="0"
                    x2="${baseX}"
                    y2="${totalHeight}"
                    stroke="${baseLineColor}"
                    stroke-width="1"
                    stroke-dasharray="4 4"
                  />
                `
              : ''}
            ${pathD
              ? svg`
                  <path
                    class="progress-line-path"
                    d="${pathD}"
                    fill="none"
                    stroke="${lineColor}"
                    stroke-width="${strokeWidth}"
                    stroke-dasharray="${dashArray || ''}"
                    stroke-linejoin="round"
                    stroke-linecap="round"
                  />
                `
              : ''}
            ${interactivePoints.map((pt) => {
              const fillColor = colorByStatus
                ? pt.status === 'behind'
                  ? behindColor
                  : pt.status === 'ahead'
                    ? aheadColor
                    : lineColor
                : lineColor
              const hitRadius = Math.max(8, pointRadius + 4)
              const effDays = pt.varianceWorkingDays ?? pt.varianceDays
              const varianceLabel =
                pt.status === 'behind'
                  ? `-${Math.abs(effDays)}d`
                  : pt.status === 'ahead'
                    ? `+${Math.abs(effDays)}d`
                    : '0d'
              const ariaLabel = `${pt.taskName} (${Math.round(pt.progress)}%, ${varianceLabel})`
              return svg`
                <g
                  class="progress-line-point-group"
                  data-status="${pt.status}"
                  data-task-id="${pt.taskId ?? ''}"
                  role="button"
                  tabindex="0"
                  aria-label="${ariaLabel}"
                  @keydown="${opts.onPointClick
                    ? (e: KeyboardEvent) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          e.stopPropagation()
                          opts.onPointClick!(e as unknown as MouseEvent, series, pt)
                        }
                      }
                    : undefined}"
                >
                  <circle
                    class="progress-line-point"
                    cx="${pt.x}"
                    cy="${pt.y}"
                    r="${pointRadius}"
                    fill="${fillColor}"
                    stroke="#ffffff"
                    stroke-width="1.2"
                  />
                  <circle
                    class="progress-line-point-hit"
                    cx="${pt.x}"
                    cy="${pt.y}"
                    r="${hitRadius}"
                    fill="transparent"
                    @mouseenter="${opts.onPointMouseEnter
                      ? (e: MouseEvent) => opts.onPointMouseEnter!(e, series, pt)
                      : undefined}"
                    @mouseleave="${opts.onPointMouseLeave
                      ? () => opts.onPointMouseLeave!()
                      : undefined}"
                    @click="${opts.onPointClick
                      ? (e: MouseEvent) => {
                          e.stopPropagation()
                          opts.onPointClick!(e, series, pt)
                        }
                      : undefined}"
                  />
                </g>
              `
            })}
          </g>
        `
      })}
    </svg>
  `
}
