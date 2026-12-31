import type { GanttChartElement, GanttPlugin } from '@mogura/moguchart-core'
import {
  exportGanttWithHtml2Canvas,
  computePdfTileLayout,
  resolveSafeExportScale,
  type ExportImageOptions,
  type ExportPdfPageSize,
  type ExportPdfOrientation,
  type PdfTileSlice,
  type PdfTileLayoutResult,
} from './export.js'

export interface ExportPluginConfig {
  defaultScale?: number
  defaultFilename?: string
  /** エクスポート時に一時的にズーム倍率を100%に正規化するかどうか。デフォルト: true */
  normalizeZoom?: boolean
}

/**
 * Shadow DOM を再帰的に走査し、すべての <img> 要素を収集する
 */
function collectShadowImages(root: DocumentFragment | HTMLElement | null | undefined, out: HTMLImageElement[] = []): HTMLImageElement[] {
  if (!root) return out
  const elements = root.querySelectorAll('*')
  for (let i = 0; i < elements.length; i++) {
    const el = elements[i] as HTMLElement
    if (el.tagName === 'IMG') {
      out.push(el as HTMLImageElement)
    }
    if (el.shadowRoot) {
      collectShadowImages(el.shadowRoot, out)
    }
  }
  return out
}

/**
 * エクスポート展開後の子コンポーネント（gantt-row / gantt-bar 等）の描画完了と、
 * Shadow DOM 内に含まれるすべての <img> のロード・デコード完了を待機する
 */
async function waitForChartRenderAndImages(chart: GanttChartElement, timeoutMs = 5000): Promise<void> {
  await chart.updateComplete

  // 子 Lit 要素 (gantt-calendar / gantt-row) の updateComplete を待機
  const root = chart.shadowRoot
  if (root) {
    const childHosts = Array.from(root.querySelectorAll('gantt-calendar, gantt-row')) as Array<
      HTMLElement & { updateComplete?: Promise<unknown> }
    >
    await Promise.all(childHosts.map((el) => el.updateComplete).filter(Boolean))

    // 孫 Lit 要素 (gantt-bar) の updateComplete を待機
    const barHosts: Array<Promise<unknown>> = []
    for (const host of childHosts) {
      if (!host.shadowRoot) continue
      const bars = host.shadowRoot.querySelectorAll('gantt-bar')
      for (let i = 0; i < bars.length; i++) {
        const bar = bars[i] as HTMLElement & { updateComplete?: Promise<unknown> }
        if (bar.updateComplete) barHosts.push(bar.updateComplete)
      }
    }
    if (barHosts.length > 0) {
      await Promise.all(barHosts)
    }

    // Shadow DOM 内の全 <img> のロード・デコード完了を待機（タイムアウト付き）
    const images = collectShadowImages(root)
    if (images.length > 0) {
      const waitOne = (img: HTMLImageElement): Promise<void> => {
        if (!img.getAttribute('src') && !img.src) return Promise.resolve()
        if (img.complete) {
          if (img.naturalWidth > 0 && typeof img.decode === 'function') {
            return img.decode().catch(() => {})
          }
          return Promise.resolve()
        }
        return new Promise<void>((resolve) => {
          const done = () => {
            img.removeEventListener('load', onLoad)
            img.removeEventListener('error', done)
            resolve()
          }
          const onLoad = () => {
            img.removeEventListener('load', onLoad)
            img.removeEventListener('error', done)
            if (typeof img.decode === 'function') {
              img.decode().catch(() => {}).finally(() => resolve())
            } else {
              resolve()
            }
          }
          img.addEventListener('load', onLoad, { once: true })
          img.addEventListener('error', done, { once: true })
        })
      }

      const allLoaded = Promise.all(images.map(waitOne)).then(() => {})
      if (timeoutMs > 0) {
        let timerId: ReturnType<typeof setTimeout> | undefined
        const timeout = new Promise<void>((resolve) => {
          timerId = setTimeout(resolve, timeoutMs)
        })
        await Promise.race([allLoaded, timeout])
        if (timerId !== undefined) clearTimeout(timerId)
      } else {
        await allLoaded
      }
    }
  }

  await new Promise((r) => requestAnimationFrame(r))
}

/**
 * ガントチャートのエクスポート（PNG/PDF）プラグイン
 */
export function exportPlugin(config?: ExportPluginConfig): GanttPlugin<ExportPluginConfig> {
  return {
    name: 'export',
    version: '1.0.0',
    install(chart: GanttChartElement, options?: ExportPluginConfig) {
      const mergedConfig = { ...config, ...options }

      // chart.exportImage をバインドして既存の呼び出しとの後方互換性を担保
      chart.exportImage = async (
        format: 'png' | 'pdf' = 'png',
        opts: ExportImageOptions = {}
      ): Promise<string | Blob> => {
        const scrollContainer =
          (chart as any)._scrollContainer ||
          (chart.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null)
        const prevScrollLeft = scrollContainer ? scrollContainer.scrollLeft : 0
        const prevScrollTop = scrollContainer ? scrollContainer.scrollTop : 0

        const normalizeZoom = opts.normalizeZoom ?? mergedConfig.normalizeZoom ?? true
        const prevZoom = typeof (chart as any).getZoomPercent === 'function' ? (chart as any).getZoomPercent() : 100
        const shouldNormalize = normalizeZoom && typeof (chart as any).zoomToPercent === 'function' && prevZoom !== 100

        if (shouldNormalize) {
          (chart as any).zoomToPercent(100)
          await chart.updateComplete
        }

        ;(chart as any).isExporting = true
        await waitForChartRenderAndImages(chart)
        try {
          const finalOptions: ExportImageOptions = {
            scale: mergedConfig.defaultScale ?? 2,
            filename: mergedConfig.defaultFilename,
            normalizeZoom,
            ...opts,
          }
          return await exportGanttWithHtml2Canvas(chart, format, finalOptions)
        } finally {
          ;(chart as any).isExporting = false
          if (shouldNormalize) {
            (chart as any).zoomToPercent(prevZoom)
          }
          await chart.updateComplete
          if (scrollContainer) {
            scrollContainer.scrollLeft = prevScrollLeft
            scrollContainer.scrollTop = prevScrollTop
          }
        }
      }
    },
  }
}

/**
 * クラス形式の ExportPlugin
 */
export class ExportPlugin implements GanttPlugin<ExportPluginConfig> {
  name = 'export'
  version = '1.0.0'
  config?: ExportPluginConfig

  constructor(config?: ExportPluginConfig) {
    this.config = config
  }

  install(chart: GanttChartElement, options?: ExportPluginConfig) {
    return exportPlugin(this.config).install?.(chart, options)
  }
}

/**
 * スタンドアロン実行関数
 */
export async function exportChart(
  chart: GanttChartElement,
  format: 'png' | 'pdf' = 'png',
  options: ExportImageOptions = {}
): Promise<string | Blob> {
  const scrollContainer =
    (chart as any)._scrollContainer ||
    (chart.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null)
  const prevScrollLeft = scrollContainer ? scrollContainer.scrollLeft : 0
  const prevScrollTop = scrollContainer ? scrollContainer.scrollTop : 0

  const normalizeZoom = options.normalizeZoom ?? true
  const prevZoom = typeof (chart as any).getZoomPercent === 'function' ? (chart as any).getZoomPercent() : 100
  const shouldNormalize = normalizeZoom && typeof (chart as any).zoomToPercent === 'function' && prevZoom !== 100

  if (shouldNormalize) {
    (chart as any).zoomToPercent(100)
    await chart.updateComplete
  }

  ;(chart as any).isExporting = true
  await waitForChartRenderAndImages(chart)
  try {
    return await exportGanttWithHtml2Canvas(chart, format, options)
  } finally {
    ;(chart as any).isExporting = false
    if (shouldNormalize) {
      (chart as any).zoomToPercent(prevZoom)
    }
    await chart.updateComplete
    if (scrollContainer) {
      scrollContainer.scrollLeft = prevScrollLeft
      scrollContainer.scrollTop = prevScrollTop
    }
  }
}

export { exportGanttWithHtml2Canvas, computePdfTileLayout, resolveSafeExportScale }
export type {
  ExportImageOptions,
  ExportPdfPageSize,
  ExportPdfOrientation,
  PdfTileSlice,
  PdfTileLayoutResult,
}
