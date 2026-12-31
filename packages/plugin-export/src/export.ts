/**
 * ガントチャートを PNG 画像または PDF としてエクスポートするユーティリティ。
 */

import html2canvas from 'html2canvas-pro'
import { jsPDF } from 'jspdf'
import type { GanttChartElement } from '@mogura/moguchart-core'
import { getThemeColors } from '@mogura/moguchart-core'

export type ExportPdfPageSize = 'auto' | 'a4' | 'a3' | 'letter'
export type ExportPdfOrientation = 'auto' | 'landscape' | 'portrait'

export interface ExportImageOptions {
  /** ダウンロード時のファイル名（拡張子なし）。省略時は 'gantt-chart' */
  filename?: string
  /** true の場合、自動的にファイルダウンロードを開始する。デフォルト: false */
  download?: boolean
  /** PNG 出力時のスケール倍率（高解像度化）。デフォルト: 2 */
  scale?: number
  /** 画像を指定したピクセル数で縦に分割し、分割位置にカレンダー（ヘッダー）を挿入する。未指定時は分割しない */
  splitHeight?: number
  /** エクスポート時に一時的にズーム倍率を100%に正規化するかどうか。デフォルト: true */
  normalizeZoom?: boolean
  /** PDF の用紙サイズ ('auto': チャート単一ページ [デフォルト] | 'a4' | 'a3' | 'letter') */
  pageSize?: ExportPdfPageSize
  /** PDF の向き ('auto' | 'landscape' | 'portrait'。デフォルト: 'auto') */
  orientation?: ExportPdfOrientation
  /** マルチページ PDF 分割時に各ページ上部へカレンダーヘッダーを再掲するか (デフォルト: true) */
  repeatCalendarHeader?: boolean
  /** マルチページ PDF 横分割時に各ページ左端へ行ヘッダーを再掲するか (デフォルト: true) */
  repeatRowHeader?: boolean
  /** マルチページ PDF のページ余白 (mm、デフォルト: 10) */
  margin?: number
  /** 巨大チャート描画時の Canvas 最大総ピクセル数ガード (デフォルト: 67108864) */
  maxCanvasPixels?: number
}

export interface PdfTileSlice {
  rowPage: number
  colPage: number
  /** 元チャート座標系でのボディ縦開始・終了位置 (calendarHeight は含まない) */
  bodyStartY: number
  bodyEndY: number
  /** 元チャート座標系でのタイムライン横開始・終了位置 (rowHeaderWidth は含まない) */
  timelineStartX: number
  timelineEndX: number
  includeCalendarHeader: boolean
  includeRowHeader: boolean
}

export interface PdfTileLayoutResult {
  pageWidthMm: number
  pageHeightMm: number
  orientation: 'l' | 'p'
  marginMm: number
  /** 1 CSS ピクセルあたりの mm 換算係数 */
  mmPerPx: number
  tiles: PdfTileSlice[]
}

const PDF_PAGE_DIMENSIONS_MM: Record<Exclude<ExportPdfPageSize, 'auto'>, [number, number]> = {
  a4: [210, 297],
  a3: [297, 420],
  letter: [215.9, 279.4],
}

const MAX_CANVAS_EDGE_PX = 16384
const DEFAULT_MAX_CANVAS_PIXELS = 67_108_864 // 8192 * 8192

/**
 * ブラウザの Canvas 辺長・総ピクセル上限を超えない安全な出力スケールを算出する
 */
export function resolveSafeExportScale(
  width: number,
  height: number,
  requestedScale = 2,
  maxCanvasPixels = DEFAULT_MAX_CANVAS_PIXELS,
): { scale: number; clamped: boolean } {
  const safeW = Math.max(1, width)
  const safeH = Math.max(1, height)
  let scale = Math.max(0.25, requestedScale)

  const maxScaleByW = MAX_CANVAS_EDGE_PX / safeW
  const maxScaleByH = MAX_CANVAS_EDGE_PX / safeH
  const maxScaleByArea = Math.sqrt(Math.max(1, maxCanvasPixels) / (safeW * safeH))
  const upperBound = Math.min(maxScaleByW, maxScaleByH, maxScaleByArea)

  if (scale > upperBound) {
    scale = Math.max(0.25, Math.floor(upperBound * 100) / 100)
    return { scale, clamped: true }
  }
  return { scale, clamped: false }
}

/**
 * 複数ページ PDF 用の 2次元（縦：行境界基準、横：タイムライン基準）タイル分割計画を計算する
 */
export function computePdfTileLayout(params: {
  totalWidth: number
  totalHeight: number
  calendarHeight: number
  rowHeaderWidth: number
  rowBottoms: number[]
  pageSize: Exclude<ExportPdfPageSize, 'auto'>
  orientation?: ExportPdfOrientation
  repeatCalendarHeader?: boolean
  repeatRowHeader?: boolean
  marginMm?: number
}): PdfTileLayoutResult {
  const [shortMm, longMm] = PDF_PAGE_DIMENSIONS_MM[params.pageSize]
  const resolvedOrientation: 'l' | 'p' =
    params.orientation === 'portrait'
      ? 'p'
      : params.orientation === 'landscape'
        ? 'l'
        : params.totalWidth >= params.totalHeight
          ? 'l'
          : 'p'

  const pageWidthMm = resolvedOrientation === 'l' ? longMm : shortMm
  const pageHeightMm = resolvedOrientation === 'l' ? shortMm : longMm
  const marginMm = Math.max(0, params.marginMm ?? 10)
  const printableWidthMm = Math.max(20, pageWidthMm - marginMm * 2)
  const printableHeightMm = Math.max(20, pageHeightMm - marginMm * 2)

  // 標準 96 DPI 基準 (1px = 25.4 / 96 mm)
  const mmPerPx = 25.4 / 96
  const pageCapacityPxW = printableWidthMm / mmPerPx
  const pageCapacityPxH = printableHeightMm / mmPerPx

  const calH = Math.max(0, Math.min(params.calendarHeight, params.totalHeight))
  const headerW = Math.max(0, Math.min(params.rowHeaderWidth, params.totalWidth))
  const bodyTotalH = Math.max(1, params.totalHeight - calH)
  const timelineTotalW = Math.max(1, params.totalWidth - headerW)

  const repeatCal = params.repeatCalendarHeader !== false
  const repeatRowH = params.repeatRowHeader !== false

  // --- 縦方向スライス（行境界に沿って分割）---
  const ySlices: Array<{ start: number; end: number; includeCal: boolean }> = []
  let curY = 0
  let yPageIndex = 0
  while (curY < bodyTotalH && yPageIndex < 500) {
    const includeCal = yPageIndex === 0 || repeatCal
    const availH = Math.max(40, pageCapacityPxH - (includeCal ? calH : 0))
    const idealEnd = curY + availH
    if (idealEnd >= bodyTotalH) {
      ySlices.push({ start: curY, end: bodyTotalH, includeCal })
      break
    }
    let nextY = -1
    for (let i = 0; i < params.rowBottoms.length; i++) {
      const b = params.rowBottoms[i]
      if (b > curY && b <= idealEnd) {
        nextY = Math.max(nextY, b)
      }
    }
    if (nextY === -1) {
      for (let i = 0; i < params.rowBottoms.length; i++) {
        const b = params.rowBottoms[i]
        if (b > curY) {
          nextY = b
          break
        }
      }
    }
    if (nextY === -1 || nextY <= curY) {
      nextY = idealEnd
    }
    ySlices.push({ start: curY, end: Math.min(bodyTotalH, nextY), includeCal })
    curY = nextY
    yPageIndex++
  }

  // --- 横方向スライス（タイムライン幅を分割）---
  const xSlices: Array<{ start: number; end: number; includeRowHeader: boolean }> = []
  let curX = 0
  let xPageIndex = 0
  while (curX < timelineTotalW && xPageIndex < 500) {
    const includeRowHeader = xPageIndex === 0 || repeatRowH
    const availW = Math.max(80, pageCapacityPxW - (includeRowHeader ? headerW : 0))
    const nextX = Math.min(timelineTotalW, curX + availW)
    xSlices.push({ start: curX, end: nextX, includeRowHeader })
    curX = nextX
    xPageIndex++
  }

  const tiles: PdfTileSlice[] = []
  for (let r = 0; r < ySlices.length; r++) {
    for (let c = 0; c < xSlices.length; c++) {
      tiles.push({
        rowPage: r,
        colPage: c,
        bodyStartY: ySlices[r].start,
        bodyEndY: ySlices[r].end,
        timelineStartX: xSlices[c].start,
        timelineEndX: xSlices[c].end,
        includeCalendarHeader: ySlices[r].includeCal,
        includeRowHeader: xSlices[c].includeRowHeader,
      })
    }
  }

  return {
    pageWidthMm,
    pageHeightMm,
    orientation: resolvedOrientation,
    marginMm,
    mmPerPx,
    tiles,
  }
}

/** データURL のファイルダウンロードをトリガーする（巨大PNGでも安定するようBlob URL経由でダウンロード） */
function triggerDownload(dataUrl: string, filename: string): void {
  const a = document.createElement('a')
  let objectUrl: string | null = null
  try {
    if (
      dataUrl.startsWith('data:') &&
      typeof URL !== 'undefined' &&
      typeof URL.createObjectURL === 'function' &&
      typeof atob === 'function'
    ) {
      const commaIdx = dataUrl.indexOf(',')
      if (commaIdx !== -1) {
        const header = dataUrl.slice(0, commaIdx)
        const mimeMatch = header.match(/^data:([^;]+);base64$/i)
        if (mimeMatch) {
          const binary = atob(dataUrl.slice(commaIdx + 1))
          const bytes = new Uint8Array(binary.length)
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i)
          }
          const blob = new Blob([bytes], { type: mimeMatch[1] })
          objectUrl = URL.createObjectURL(blob)
        }
      }
    }
  } catch {
    objectUrl = null
  }
  a.href = objectUrl || dataUrl
  a.download = filename
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  a.remove()
  if (objectUrl) {
    const urlToRevoke = objectUrl
    setTimeout(() => URL.revokeObjectURL(urlToRevoke), 60_000)
  }
}

/**
 * html2canvas-pro を使用してエクスポートする（Shadow DOMネイティブ対応版）
 */
export async function exportGanttWithHtml2Canvas(
  chartElement: GanttChartElement,
  format: 'png' | 'pdf' = 'png',
  options: ExportImageOptions = {}
): Promise<string | Blob> {
  const {
    filename = 'gantt-chart',
    download = false,
    scale: requestedScale = 2,
    splitHeight,
    pageSize = 'auto',
    orientation: requestedOrientation = 'auto',
    repeatCalendarHeader = true,
    repeatRowHeader = true,
    margin = 10,
    maxCanvasPixels = DEFAULT_MAX_CANVAS_PIXELS,
  } = options

  const scrollContainer = chartElement.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null
  let scrollWidth = scrollContainer ? scrollContainer.scrollWidth : chartElement.scrollWidth
  let scrollHeight = scrollContainer ? scrollContainer.scrollHeight : chartElement.scrollHeight

  const targetEl = scrollContainer || chartElement
  const colors = getThemeColors(chartElement.theme, chartElement.option?.customTheme)
  const bgColor = colors.bg || '#ffffff'

  const { scale, clamped } = resolveSafeExportScale(
    scrollWidth,
    scrollHeight,
    requestedScale,
    maxCanvasPixels,
  )
  if (clamped) {
    console.warn(
      `[export] Requested scale (${requestedScale}) exceeded safe canvas limits for ${scrollWidth}x${scrollHeight}; clamped to ${scale}.`,
    )
  }

  // html2canvas-pro は Shadow DOM をネイティブにサポートしています
  let canvas = await html2canvas(targetEl, {
    backgroundColor: bgColor,
    scale,
    width: scrollWidth,
    height: scrollHeight,
    windowWidth: scrollWidth,
    windowHeight: scrollHeight,
    scrollX: 0,
    scrollY: 0,
    x: 0,
    y: 0,
    useCORS: true,
    logging: false,
  })

  // ヘッダー高さと行ヘッダー幅を取得
  let calendarHeight = 50
  const calendarEl = chartElement.shadowRoot?.querySelector('gantt-calendar') as HTMLElement | null
  if (calendarEl && calendarEl.offsetHeight > 0) {
    calendarHeight = calendarEl.offsetHeight
  } else if ((chartElement as any).calendarHeight) {
    calendarHeight = (chartElement as any).calendarHeight
  }

  const rowHeaderWidth = Math.max(
    0,
    Number((chartElement as any).currentRowHeaderWidth ?? chartElement.option?.rowHeader?.width ?? 0),
  )

  let rowBottoms: number[] = []
  if (typeof chartElement.getRowPositions === 'function') {
    const positions = chartElement.getRowPositions()
    rowBottoms = positions.map((p: any) => p.bottom)
  }

  // --- マルチページ PDF タイル分割モード (pageSize !== 'auto') ---
  if (format === 'pdf' && pageSize !== 'auto') {
    const actualScaleX = scrollWidth > 0 ? canvas.width / scrollWidth : scale
    const actualScaleY = scrollHeight > 0 ? canvas.height / scrollHeight : scale

    const layout = computePdfTileLayout({
      totalWidth: scrollWidth,
      totalHeight: scrollHeight,
      calendarHeight,
      rowHeaderWidth,
      rowBottoms,
      pageSize,
      orientation: requestedOrientation,
      repeatCalendarHeader,
      repeatRowHeader,
      marginMm: margin,
    })

    const pdf = new jsPDF({
      orientation: layout.orientation,
      unit: 'mm',
      format: [layout.pageWidthMm, layout.pageHeightMm],
      compress: true,
    })

    const calHScaled = Math.round(calendarHeight * actualScaleY)
    const rowHeaderWScaled = Math.round(rowHeaderWidth * actualScaleX)

    layout.tiles.forEach((tile, index) => {
      if (index > 0) {
        pdf.addPage([layout.pageWidthMm, layout.pageHeightMm], layout.orientation)
      }

      const tileTimelineW = Math.max(1, tile.timelineEndX - tile.timelineStartX)
      const tileBodyH = Math.max(1, tile.bodyEndY - tile.bodyStartY)
      const destLogicalW = (tile.includeRowHeader ? rowHeaderWidth : 0) + tileTimelineW
      const destLogicalH = (tile.includeCalendarHeader ? calendarHeight : 0) + tileBodyH

      const pageCanvas = document.createElement('canvas')
      pageCanvas.width = Math.max(1, Math.round(destLogicalW * actualScaleX))
      pageCanvas.height = Math.max(1, Math.round(destLogicalH * actualScaleY))
      const ctx = pageCanvas.getContext('2d')

      if (ctx) {
        ctx.fillStyle = bgColor
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height)

        const srcTimelineX = Math.round((rowHeaderWidth + tile.timelineStartX) * actualScaleX)
        const srcTimelineW = Math.max(1, Math.round(tileTimelineW * actualScaleX))
        const srcBodyY = Math.round((calendarHeight + tile.bodyStartY) * actualScaleY)
        const srcBodyH = Math.max(1, Math.round(tileBodyH * actualScaleY))

        const destBodyX = tile.includeRowHeader ? rowHeaderWScaled : 0
        const destBodyY = tile.includeCalendarHeader ? calHScaled : 0

        // 1. 左上コーナー
        if (tile.includeCalendarHeader && tile.includeRowHeader && rowHeaderWScaled > 0 && calHScaled > 0) {
          ctx.drawImage(
            canvas,
            0, 0, rowHeaderWScaled, calHScaled,
            0, 0, rowHeaderWScaled, calHScaled,
          )
        }
        // 2. カレンダーヘッダー（該当横スライス）
        if (tile.includeCalendarHeader && calHScaled > 0) {
          ctx.drawImage(
            canvas,
            srcTimelineX, 0, srcTimelineW, calHScaled,
            destBodyX, 0, srcTimelineW, calHScaled,
          )
        }
        // 3. 行ヘッダー（該当縦スライス）
        if (tile.includeRowHeader && rowHeaderWScaled > 0) {
          ctx.drawImage(
            canvas,
            0, srcBodyY, rowHeaderWScaled, srcBodyH,
            0, destBodyY, rowHeaderWScaled, srcBodyH,
          )
        }
        // 4. 本文タイル
        ctx.drawImage(
          canvas,
          srcTimelineX, srcBodyY, srcTimelineW, srcBodyH,
          destBodyX, destBodyY, srcTimelineW, srcBodyH,
        )

        const imgData = pageCanvas.toDataURL('image/jpeg', 0.9)
        const printableW = layout.pageWidthMm - layout.marginMm * 2
        const printableH = layout.pageHeightMm - layout.marginMm * 2
        const drawW = Math.min(printableW, destLogicalW * layout.mmPerPx)
        const drawH = Math.min(printableH, destLogicalH * layout.mmPerPx)
        pdf.addImage(imgData, 'JPEG', layout.marginMm, layout.marginMm, drawW, drawH, undefined, 'FAST')
      }
    })

    if (download) {
      pdf.save(`${filename}.pdf`)
    }
    return pdf.output('blob')
  }

  // --- 従来の縦分割（splitHeight）処理 ---
  if (splitHeight && scrollHeight > splitHeight) {
    const actualScaleY = canvas.height / scrollHeight
    const originalBodyHeight = scrollHeight - calendarHeight
    const originalBlockBodyHeight = splitHeight - calendarHeight

    const splitPoints: number[] = [0]
    let currentBodyY = 0

    if (originalBlockBodyHeight > 0) {
      while (currentBodyY < originalBodyHeight) {
        const idealNextBodyY = currentBodyY + originalBlockBodyHeight

        if (idealNextBodyY >= originalBodyHeight) {
          splitPoints.push(originalBodyHeight)
          break
        }

        let nextBodyY = -1
        for (let i = 0; i < rowBottoms.length; i++) {
          const bottom = rowBottoms[i]
          if (bottom > currentBodyY && bottom <= idealNextBodyY) {
            nextBodyY = Math.max(nextBodyY, bottom)
          }
        }

        if (nextBodyY === -1) {
          for (let i = 0; i < rowBottoms.length; i++) {
            const bottom = rowBottoms[i]
            if (bottom > currentBodyY) {
              nextBodyY = bottom
              break
            }
          }
        }

        if (nextBodyY === -1 || nextBodyY === currentBodyY) {
          nextBodyY = idealNextBodyY
        }

        splitPoints.push(nextBodyY)
        currentBodyY = nextBodyY
      }
    } else {
      splitPoints.push(originalBodyHeight)
    }

    const numBlocks = splitPoints.length - 1

    if (numBlocks > 0) {
      const scaledCalendarHeight = Math.floor(calendarHeight * actualScaleY)
      const scaledScrollWidth = canvas.width

      let newCanvasHeight = 0
      const blockHeights: { srcStart: number; srcEnd: number; destHeight: number }[] = []

      for (let i = 0; i < numBlocks; i++) {
        const startY = splitPoints[i]
        const endY = splitPoints[i + 1]

        const srcBodyStartScaled = Math.round((calendarHeight + startY) * actualScaleY)
        const srcBodyEndScaled = Math.round((calendarHeight + endY) * actualScaleY)
        const copyHeightScaled = srcBodyEndScaled - srcBodyStartScaled

        blockHeights.push({
          srcStart: srcBodyStartScaled,
          srcEnd: srcBodyEndScaled,
          destHeight: copyHeightScaled
        })

        newCanvasHeight += scaledCalendarHeight + copyHeightScaled
      }

      const newCanvas = document.createElement('canvas')
      newCanvas.width = scaledScrollWidth
      newCanvas.height = newCanvasHeight
      const ctx = newCanvas.getContext('2d')

      if (ctx) {
        let currentDestY = 0

        for (let i = 0; i < numBlocks; i++) {
          ctx.drawImage(
            canvas,
            0, 0, scaledScrollWidth, scaledCalendarHeight,
            0, currentDestY, scaledScrollWidth, scaledCalendarHeight
          )
          currentDestY += scaledCalendarHeight

          const block = blockHeights[i]
          ctx.drawImage(
            canvas,
            0, block.srcStart, scaledScrollWidth, block.destHeight,
            0, currentDestY, scaledScrollWidth, block.destHeight
          )
          currentDestY += block.destHeight
        }

        canvas = newCanvas
        scrollHeight = newCanvasHeight / actualScaleY
      } else {
        console.warn('[export] Failed to get 2D context for new canvas. It might be too large.')
      }
    }
  }

  if (format === 'pdf') {
    const imgData = canvas.toDataURL('image/jpeg', 0.9)
    const orientation =
      requestedOrientation === 'portrait'
        ? 'p'
        : requestedOrientation === 'landscape'
          ? 'l'
          : scrollWidth > scrollHeight
            ? 'l'
            : 'p'
    const pdf = new jsPDF({
      orientation,
      unit: 'px',
      format: [scrollWidth, scrollHeight],
      compress: true
    })

    pdf.addImage(imgData, 'JPEG', 0, 0, scrollWidth, scrollHeight, undefined, 'FAST')

    if (download) {
      pdf.save(`${filename}.pdf`)
    }
    return pdf.output('blob')
  } else {
    const imgData = canvas.toDataURL('image/png')
    if (download) triggerDownload(imgData, `${filename}.png`)
    return imgData
  }
}
