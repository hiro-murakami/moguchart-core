import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { GanttChartElement } from '@mogura/moguchart-core'
import { exportPlugin, exportChart, computePdfTileLayout, resolveSafeExportScale } from '../index.js'

// Window.matchMediaのモック
const matchMediaMock = vi.fn()
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: matchMediaMock,
})

// ResizeObserverのモック
globalThis.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.mock('html2canvas-pro', () => {
  return {
    default: vi.fn().mockImplementation((_targetEl: HTMLElement, options: any) => {
      const canvas = document.createElement('canvas')
      canvas.width = options.width || 800
      canvas.height = options.height || 600
      canvas.toDataURL = vi.fn((type?: string) => `data:${type || 'image/png'};base64,mockData`)
      return Promise.resolve(canvas)
    }),
  }
})

describe('@mogura/moguchart-plugin-export', () => {
  let element: GanttChartElement

  beforeEach(async () => {
    const mediaQueryListMock = {
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    matchMediaMock.mockReturnValue(mediaQueryListMock)

    element = new GanttChartElement()
    element.option = {
      calendar: {
        start: new Date('2024-01-01'),
        end: new Date('2024-01-31'),
        pxPerDay: 50,
      },
    }
    element.rows = [
      {
        id: 'row-1',
        name: 'Row 1',
        tasks: [
          {
            id: 'task-1',
            name: 'Task 1',
            start: new Date('2024-01-05'),
            end: new Date('2024-01-15'),
          },
        ],
      },
    ]
    document.body.appendChild(element)
    await element.updateComplete
  })

  afterEach(() => {
    if (element && element.parentNode) {
      element.parentNode.removeChild(element)
    }
    vi.clearAllMocks()
  })

  it('exportPlugin registers exportImage method on GanttChartElement', async () => {
    element.use(exportPlugin())
    const result = await element.exportImage('png', { download: false })
    expect(result).toBeDefined()
    expect(typeof result).toBe('string')
    expect((result as string).startsWith('data:image/png')).toBe(true)
  })

  it('exportPlugin preserves and restores scrollLeft and scrollTop', async () => {
    element.use(exportPlugin())
    const scrollContainer = element.shadowRoot?.querySelector('.scroll-container') as HTMLElement
    if (scrollContainer) {
      scrollContainer.scrollLeft = 120
      scrollContainer.scrollTop = 45
    }

    await element.exportImage('png', { download: false })

    if (scrollContainer) {
      expect(scrollContainer.scrollLeft).toBe(120)
      expect(scrollContainer.scrollTop).toBe(45)
    }
  })

  it('exportChart standalone function exports chart successfully', async () => {
    const result = await exportChart(element, 'png', { download: false })
    expect(result).toBeDefined()
    expect(typeof result).toBe('string')
    expect((result as string).startsWith('data:image/png')).toBe(true)
  })

  it('passes useCORS: true to html2canvas and waits for Shadow DOM images before capture', async () => {
    const html2canvasMock = (await import('html2canvas-pro')).default as unknown as ReturnType<typeof vi.fn>
    let imgLoadedBeforeCapture = false
    let pendingImg: HTMLImageElement | null = null

    element.option = {
      ...element.option,
      customRendering: {
        barContent: () => {
          const img = document.createElement('img')
          img.setAttribute('src', 'https://example.com/task-thumb.png')
          Object.defineProperty(img, 'complete', { configurable: true, get: () => imgLoadedBeforeCapture })
          Object.defineProperty(img, 'naturalWidth', { configurable: true, get: () => (imgLoadedBeforeCapture ? 64 : 0) })
          pendingImg = img
          return img
        },
      },
    }
    element.use(exportPlugin())
    await element.updateComplete

    let observedLoadedAtCapture = false
    html2canvasMock.mockImplementationOnce((_targetEl: HTMLElement, options: any) => {
      observedLoadedAtCapture = imgLoadedBeforeCapture
      expect(options.useCORS).toBe(true)
      const canvas = document.createElement('canvas')
      canvas.width = options.width || 800
      canvas.height = options.height || 600
      canvas.toDataURL = vi.fn((type?: string) => `data:${type || 'image/png'};base64,mockData`)
      return Promise.resolve(canvas)
    })

    const exportPromise = element.exportImage('png', { download: false })
    await new Promise((r) => setTimeout(r, 20))
    expect(html2canvasMock).not.toHaveBeenCalled()

    imgLoadedBeforeCapture = true
    pendingImg?.dispatchEvent(new Event('load'))

    await exportPromise
    expect(html2canvasMock).toHaveBeenCalledTimes(1)
    expect(observedLoadedAtCapture).toBe(true)
  })

  it('resolveSafeExportScale clamps scale when dimensions exceed safe canvas limits', () => {
    const normal = resolveSafeExportScale(1000, 800, 2)
    expect(normal).toEqual({ scale: 2, clamped: false })

    const huge = resolveSafeExportScale(12000, 6000, 2)
    expect(huge.clamped).toBe(true)
    expect(huge.scale).toBeLessThan(2)
    expect(huge.scale).toBeGreaterThanOrEqual(0.25)
  })

  it('computePdfTileLayout tiles wide/tall charts along row boundaries with header repetition', () => {
    const layout = computePdfTileLayout({
      totalWidth: 2400,
      totalHeight: 1600,
      calendarHeight: 60,
      rowHeaderWidth: 200,
      rowBottoms: Array.from({ length: 30 }, (_, i) => (i + 1) * 50),
      pageSize: 'a4',
      orientation: 'landscape',
      repeatCalendarHeader: true,
      repeatRowHeader: true,
      marginMm: 10,
    })

    expect(layout.orientation).toBe('l')
    expect(layout.pageWidthMm).toBe(297)
    expect(layout.pageHeightMm).toBe(210)
    expect(layout.tiles.length).toBeGreaterThan(2)

    const maxRowPage = Math.max(...layout.tiles.map((t) => t.rowPage))
    const maxColPage = Math.max(...layout.tiles.map((t) => t.colPage))
    expect(maxRowPage).toBeGreaterThanOrEqual(1)
    expect(maxColPage).toBeGreaterThanOrEqual(1)

    for (const tile of layout.tiles) {
      expect(tile.includeCalendarHeader).toBe(true)
      expect(tile.includeRowHeader).toBe(true)
    }

    // repeatCalendarHeader/repeatRowHeader を false にした場合は 2枚目以降で除外される
    const noRepeat = computePdfTileLayout({
      totalWidth: 2400,
      totalHeight: 1600,
      calendarHeight: 60,
      rowHeaderWidth: 200,
      rowBottoms: Array.from({ length: 30 }, (_, i) => (i + 1) * 50),
      pageSize: 'a4',
      orientation: 'landscape',
      repeatCalendarHeader: false,
      repeatRowHeader: false,
    })
    const secondRowSecondCol = noRepeat.tiles.find((t) => t.rowPage === 1 && t.colPage === 1)
    expect(secondRowSecondCol?.includeCalendarHeader).toBe(false)
    expect(secondRowSecondCol?.includeRowHeader).toBe(false)
  })
})
