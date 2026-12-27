import type { GanttChartTimeRange, GanttTaskPattern } from './types.js'
import { getPatternStyle } from './patterns.js'
import { dateToX, sanitizeCssValue } from './utils.js'

/**
 * カレンダー範囲へのクランプおよび座標変換が完了した期間ハイライト情報
 */
export interface ResolvedTimeRange {
  /** 元の期間ハイライト定義 */
  range: GanttChartTimeRange
  /** クランプ後の開始日時 */
  clampedStart: Date
  /** クランプ後の終了日時 */
  clampedEnd: Date
  /** 左端の X 座標（タイムライン基準、labelWidth 含まず） */
  left: number
  /** 右端の X 座標（タイムライン基準、labelWidth 含まず） */
  right: number
  /** 帯の描画幅 (px) */
  width: number
  /** カレンダー左端でクリップされているか */
  isClippedLeft: boolean
  /** カレンダー右端でクリップされているか */
  isClippedRight: boolean
}

function toValidDateMs(input: Date | string | number | undefined | null): number | null {
  if (input === undefined || input === null) return null
  const ms = input instanceof Date ? input.getTime() : new Date(input).getTime()
  return Number.isNaN(ms) ? null : ms
}

/**
 * タイムライン期間ハイライト（Time Ranges）の配列をカレンダー範囲へクランプし、
 * 水平仮想スクロール（virtualScrollX）のカリングを適用して描画対象を解決する。
 */
export function resolveVisibleTimeRanges(
  ranges: GanttChartTimeRange[] | undefined,
  calStart: Date,
  calEnd: Date,
  pxPerDay: number,
  pxPerMonth?: number,
  visibleStartX = 0,
  visibleEndX = Number.POSITIVE_INFINITY,
  isExporting = false,
  cullMarginPx = 200,
): ResolvedTimeRange[] {
  if (!ranges || ranges.length === 0) return []

  const calStartMs = toValidDateMs(calStart)
  const rawCalEndMs = toValidDateMs(calEnd)
  if (calStartMs === null || rawCalEndMs === null) return []

  // 月単位モードでは calEnd が属する月の末尾（翌月1日）までをカレンダー終端として扱う
  const effectiveCalEnd =
    pxPerMonth !== undefined
      ? new Date(calEnd.getFullYear(), calEnd.getMonth() + 1, 1)
      : calEnd
  const effectiveCalEndMs = effectiveCalEnd.getTime()
  if (effectiveCalEndMs <= calStartMs) return []

  const useVirtualX = !isExporting && Number.isFinite(visibleEndX)
  const cullStart = visibleStartX - cullMarginPx
  const cullEnd = visibleEndX + cullMarginPx

  const resolved: ResolvedTimeRange[] = []

  for (let i = 0; i < ranges.length; i++) {
    const range = ranges[i]
    if (!range) continue
    const startMs = toValidDateMs(range.start)
    const endMs = toValidDateMs(range.end)
    if (startMs === null || endMs === null || endMs <= startMs) continue

    // カレンダー表示範囲と重複しない場合はスキップ
    if (endMs <= calStartMs || startMs >= effectiveCalEndMs) continue

    const isClippedLeft = startMs < calStartMs
    const isClippedRight = endMs > effectiveCalEndMs
    const clampedStart = new Date(isClippedLeft ? calStartMs : startMs)
    const clampedEnd = new Date(isClippedRight ? effectiveCalEndMs : endMs)

    const left = dateToX(clampedStart, calStart, pxPerDay, pxPerMonth)
    const right = dateToX(clampedEnd, calStart, pxPerDay, pxPerMonth)
    const width = right - left
    if (width <= 0) continue

    if (useVirtualX && (right < cullStart || left > cullEnd)) {
      continue
    }

    resolved.push({
      range,
      clampedStart,
      clampedEnd,
      left,
      right,
      width,
      isClippedLeft,
      isClippedRight,
    })
  }

  return resolved
}

/**
 * 期間ハイライト用の背景パターンCSS文字列を生成する。
 */
export function getTimeRangePatternCss(
  pattern: 'none' | 'hatched' | GanttTaskPattern | undefined,
  hatchColor: string,
): string {
  if (!pattern || pattern === 'none') return ''
  if (pattern === 'hatched') {
    const safeColor = sanitizeCssValue(hatchColor, 'rgba(59, 130, 246, 0.22)')
    return `background-image: repeating-linear-gradient(-45deg, transparent, transparent 6px, ${safeColor} 6px, ${safeColor} 8px);`
  }
  return getPatternStyle(pattern)
}
