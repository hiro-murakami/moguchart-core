import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  clampProgress,
  calculateRowProgress,
  calculateWeightedRowProgress,
  calculateProjectProgress,
} from '../core/utils'
import { GanttBarElement } from '../components/gantt-bar'
import type { GanttRow, GanttTask, GanttChartOption, TaskProgressChangeEventDetail } from '../core/types'

describe('Task Progress Management', () => {
  describe('Progress Calculation Utilities', () => {
    describe('clampProgress', () => {
      it('clamps negative values to 0', () => {
        expect(clampProgress(-10)).toBe(0)
        expect(clampProgress(-0.1)).toBe(0)
      })

      it('clamps values above 100 to 100', () => {
        expect(clampProgress(120)).toBe(100)
        expect(clampProgress(100.5)).toBe(100)
      })

      it('handles NaN and non-number values gracefully', () => {
        expect(clampProgress(NaN)).toBe(0)
        expect(clampProgress(null as unknown as number)).toBe(0)
        expect(clampProgress(undefined as unknown as number)).toBe(0)
      })

      it('rounds to specified precision', () => {
        expect(clampProgress(50.456, 1)).toBe(50.5)
        expect(clampProgress(50.456, 0)).toBe(50)
        expect(clampProgress(50.456, 2)).toBe(50.46)
      })
    })

    describe('calculateRowProgress', () => {
      it('returns 0 for empty row or tasks array', () => {
        expect(calculateRowProgress([])).toBe(0)
        expect(calculateRowProgress({ id: 'r1', name: 'Row 1', tasks: [] })).toBe(0)
      })

      it('returns 0 when no tasks have progress defined', () => {
        const tasks: GanttTask[] = [
          { id: '1', start: new Date('2024-01-01'), end: new Date('2024-01-05') },
          { id: '2', start: new Date('2024-01-06'), end: new Date('2024-01-10') },
        ]
        expect(calculateRowProgress(tasks)).toBe(0)
      })

      it('calculates average progress for tasks with defined progress', () => {
        const tasks: GanttTask[] = [
          { id: '1', start: new Date('2024-01-01'), end: new Date('2024-01-05'), progress: 100 },
          { id: '2', start: new Date('2024-01-06'), end: new Date('2024-01-10'), progress: 50 },
          { id: '3', start: new Date('2024-01-11'), end: new Date('2024-01-15') }, // ignored in average
        ]
        expect(calculateRowProgress(tasks)).toBe(75)
      })

      it('accepts a GanttRow object directly', () => {
        const row: GanttRow = {
          id: 'r1',
          name: 'Row 1',
          tasks: [
            { id: '1', start: new Date('2024-01-01'), end: new Date('2024-01-05'), progress: 30 },
            { id: '2', start: new Date('2024-01-06'), end: new Date('2024-01-10'), progress: 70 },
          ],
        }
        expect(calculateRowProgress(row)).toBe(50)
      })
    })

    describe('calculateWeightedRowProgress', () => {
      it('calculates duration-weighted average progress', () => {
        // Task 1: 1 day, 100% progress
        // Task 2: 3 days, 0% progress
        // Total duration: 4 days -> (1 * 100 + 3 * 0) / 4 = 25%
        const tasks: GanttTask[] = [
          { id: '1', start: new Date('2024-01-01T00:00:00'), end: new Date('2024-01-02T00:00:00'), progress: 100 },
          { id: '2', start: new Date('2024-01-02T00:00:00'), end: new Date('2024-01-05T00:00:00'), progress: 0 },
        ]
        expect(calculateWeightedRowProgress(tasks)).toBe(25)
      })

      it('returns 0 for empty or undefined progress tasks', () => {
        expect(calculateWeightedRowProgress([])).toBe(0)
        const tasks: GanttTask[] = [
          { id: '1', start: new Date('2024-01-01'), end: new Date('2024-01-02') },
        ]
        expect(calculateWeightedRowProgress(tasks)).toBe(0)
      })
    })

    describe('calculateProjectProgress', () => {
      it('calculates weighted progress across all rows', () => {
        const rows: GanttRow[] = [
          {
            id: 'r1',
            name: 'Row 1',
            tasks: [
              { id: '1', start: new Date('2024-01-01T00:00:00'), end: new Date('2024-01-03T00:00:00'), progress: 100 }, // 2 days * 100
            ],
          },
          {
            id: 'r2',
            name: 'Row 2',
            tasks: [
              { id: '2', start: new Date('2024-01-01T00:00:00'), end: new Date('2024-01-03T00:00:00'), progress: 50 }, // 2 days * 50
            ],
          },
        ]
        // (2 * 100 + 2 * 50) / 4 = 75%
        expect(calculateProjectProgress(rows)).toBe(75)
      })

      it('returns 0 for empty project rows', () => {
        expect(calculateProjectProgress([])).toBe(0)
      })
    })
  })

  describe('GanttBar Component Progress Rendering', () => {
    let bar: GanttBarElement
    const defaultOption: GanttChartOption = {
      calendar: {
        start: new Date('2024-01-01T00:00:00'),
        end: new Date('2024-01-31T00:00:00'),
        pxPerDay: 50,
      },
      bar: {
        height: 30,
        margin: 5,
        cornerRadius: 4,
      },
      progress: {
        enabled: true,
        editable: true,
        showLabel: true,
      },
    }

    beforeEach(async () => {
      bar = new GanttBarElement()
      bar.option = defaultOption
      bar.task = {
        id: 'task-1',
        name: 'Feature Development',
        start: new Date('2024-01-02T00:00:00'),
        end: new Date('2024-01-06T00:00:00'),
        progress: 60,
      }
      document.body.appendChild(bar)
      await bar.updateComplete
    })

    afterEach(() => {
      bar.remove()
    })

    it('renders progress bar element with correct width', async () => {
      const progressBar = bar.shadowRoot?.querySelector('.progress-bar') as HTMLElement
      expect(progressBar).not.toBeNull()
      expect(progressBar.style.width).toBe('60%')
    })

    it('does not render progress bar when progress is undefined', async () => {
      bar.task = {
        id: 'task-2',
        name: 'No Progress Task',
        start: new Date('2024-01-02T00:00:00'),
        end: new Date('2024-01-06T00:00:00'),
      }
      await bar.updateComplete

      const progressBar = bar.shadowRoot?.querySelector('.progress-bar')
      expect(progressBar).toBeNull()
    })

    it('does not render progress bar when option.progress.enabled is false', async () => {
      bar.option = {
        ...defaultOption,
        progress: {
          ...defaultOption.progress,
          enabled: false,
        },
      }
      await bar.updateComplete

      const progressBar = bar.shadowRoot?.querySelector('.progress-bar')
      expect(progressBar).toBeNull()
    })

    it('renders progress label when showLabel is true', async () => {
      const progressLabel = bar.shadowRoot?.querySelector('.progress-label') as HTMLElement
      expect(progressLabel).not.toBeNull()
      expect(progressLabel.textContent).toBe('60%')
      expect(progressLabel.classList.contains('pos-inside')).toBe(true)
    })

    it('applies custom labelPosition class', async () => {
      bar.option = {
        ...defaultOption,
        progress: {
          ...defaultOption.progress,
          showLabel: true,
          labelPosition: 'right',
        },
      }
      await bar.updateComplete

      const progressLabel = bar.shadowRoot?.querySelector('.progress-label') as HTMLElement
      expect(progressLabel).not.toBeNull()
      expect(progressLabel.classList.contains('pos-right')).toBe(true)
    })

    it('uses custom labelFormatter when provided', async () => {
      bar.option = {
        ...defaultOption,
        progress: {
          ...defaultOption.progress,
          showLabel: true,
          labelFormatter: (p) => `Done: ${p}%`,
        },
      }
      await bar.updateComplete

      const progressLabel = bar.shadowRoot?.querySelector('.progress-label') as HTMLElement
      expect(progressLabel.textContent).toBe('Done: 60%')
    })

    it('renders progress label for summary task by default when showLabel is true', async () => {
      bar.task = {
        ...bar.task,
        type: 'summary',
      }
      bar.option = {
        ...defaultOption,
        progress: {
          ...defaultOption.progress,
          showLabel: true,
        },
      }
      await bar.updateComplete

      const progressLabel = bar.shadowRoot?.querySelector('.progress-label') as HTMLElement
      expect(progressLabel).not.toBeNull()
      expect(progressLabel.textContent).toBe('60%')
      const taskGroup = bar.shadowRoot?.querySelector('.task-group')
      expect(taskGroup?.classList.contains('summary-task-group')).toBe(true)
    })

    it('does not render progress label for summary task when showSummaryLabel is false', async () => {
      bar.task = {
        ...bar.task,
        type: 'summary',
      }
      bar.option = {
        ...defaultOption,
        progress: {
          ...defaultOption.progress,
          showLabel: true,
          showSummaryLabel: false,
        },
      }
      await bar.updateComplete

      const progressLabel = bar.shadowRoot?.querySelector('.progress-label')
      expect(progressLabel).toBeNull()
    })

    it('renders progress label for summary task when showSummaryLabel is true', async () => {
      bar.task = {
        ...bar.task,
        type: 'summary',
      }
      bar.option = {
        ...defaultOption,
        progress: {
          ...defaultOption.progress,
          showLabel: true,
          showSummaryLabel: true,
        },
      }
      await bar.updateComplete

      const progressLabel = bar.shadowRoot?.querySelector('.progress-label') as HTMLElement
      expect(progressLabel).not.toBeNull()
      expect(progressLabel.textContent).toBe('60%')
    })

    it('applies summaryColor to summary task progress bar', async () => {
      bar.task = {
        ...bar.task,
        type: 'summary',
      }
      bar.option = {
        ...defaultOption,
        progress: {
          ...defaultOption.progress,
          summaryColor: 'rgb(255, 0, 0)',
        },
      }
      await bar.updateComplete

      const progressBar = bar.shadowRoot?.querySelector('.progress-bar') as HTMLElement
      expect(progressBar).not.toBeNull()
      expect(progressBar.style.backgroundColor).toBe('rgb(255, 0, 0)')
    })

    it('does not render progress label element when labelFormatter returns empty string', async () => {
      bar.option = {
        ...defaultOption,
        progress: {
          ...defaultOption.progress,
          showLabel: true,
          labelFormatter: () => '',
        },
      }
      await bar.updateComplete

      const progressLabel = bar.shadowRoot?.querySelector('.progress-label')
      expect(progressLabel).toBeNull()
    })

    it('applies indicatorPosition bottom/top styles', async () => {
      bar.option = {
        ...defaultOption,
        progress: {
          ...defaultOption.progress,
          indicatorPosition: 'bottom',
        },
      }
      await bar.updateComplete

      let progressBar = bar.shadowRoot?.querySelector('.progress-bar') as HTMLElement
      expect(progressBar.classList.contains('indicator-bottom')).toBe(true)

      bar.option = {
        ...defaultOption,
        progress: {
          ...defaultOption.progress,
          indicatorPosition: 'top',
        },
      }
      await bar.updateComplete

      progressBar = bar.shadowRoot?.querySelector('.progress-bar') as HTMLElement
      expect(progressBar.classList.contains('indicator-top')).toBe(true)
    })

    it('renders editable progress handle when editable is true and not readOnly', async () => {
      const handle = bar.shadowRoot?.querySelector('.handle-progress') as HTMLElement
      expect(handle).not.toBeNull()
      expect(handle.style.left).toBe('60%')
    })

    it('restricts progress handle pointer-events to the bottom knob area only', () => {
      const cssText = GanttBarElement.styles.toString()
      const handleBlock = cssText.match(/\.handle-progress\s*\{([^}]*)\}/)?.[1] ?? ''
      const knobBlock = cssText.match(/\.handle-progress-knob\s*\{([^}]*)\}/)?.[1] ?? ''

      expect(handleBlock).toContain('pointer-events: none')
      expect(knobBlock).toContain('pointer-events: auto')
    })

    it('does not render progress handle in readOnly mode', async () => {
      bar.option = {
        ...defaultOption,
        readOnly: true,
      }
      await bar.updateComplete

      const handle = bar.shadowRoot?.querySelector('.handle-progress')
      expect(handle).toBeNull()
    })
  })

  describe('Progress Drag Interaction & Events', () => {
    let bar: GanttBarElement

    beforeEach(async () => {
      bar = new GanttBarElement()
      bar.option = {
        calendar: {
          start: new Date('2024-01-01T00:00:00'),
          end: new Date('2024-01-31T00:00:00'),
          pxPerDay: 50,
        },
        progress: {
          enabled: true,
          editable: true,
          snapStep: 5,
        },
      }
      bar.task = {
        id: 'task-1',
        name: 'Task 1',
        start: new Date('2024-01-01T00:00:00'),
        end: new Date('2024-01-05T00:00:00'),
        progress: 50,
      }
      document.body.appendChild(bar)
      await bar.updateComplete

      // Mock getBoundingClientRect on .bar
      const barEl = bar.shadowRoot?.querySelector('.bar') as HTMLElement
      if (barEl) {
        vi.spyOn(barEl, 'getBoundingClientRect').mockReturnValue({
          left: 100,
          top: 50,
          right: 300,
          bottom: 80,
          width: 200,
          height: 30,
          x: 100,
          y: 50,
          toJSON: () => {},
        })
      }
    })

    afterEach(() => {
      bar.remove()
    })

    it('dispatches task-progress-change on drag completion with new progress value', async () => {
      const handle = bar.shadowRoot?.querySelector('.handle-progress') as HTMLElement
      expect(handle).not.toBeNull()

      handle.setPointerCapture = vi.fn()
      handle.releasePointerCapture = vi.fn()

      const progressEventPromise = new Promise<CustomEvent<TaskProgressChangeEventDetail>>((resolve) => {
        bar.addEventListener('task-progress-change', (e) => {
          resolve(e as CustomEvent<TaskProgressChangeEventDetail>)
        }, { once: true })
      })

      // pointerdown at clientX: 200 (which corresponds to 50% on 100..300 width 200)
      handle.dispatchEvent(
        new PointerEvent('pointerdown', {
          clientX: 200,
          pointerId: 1,
          bubbles: true,
        }),
      )

      // pointermove +40px -> width 100px + 40px = 140px / 200px = 70%
      window.dispatchEvent(
        new PointerEvent('pointermove', {
          clientX: 240,
          pointerId: 1,
          bubbles: true,
        }),
      )

      // pointerup to complete
      window.dispatchEvent(
        new PointerEvent('pointerup', {
          clientX: 240,
          pointerId: 1,
          bubbles: true,
        }),
      )

      const event = await progressEventPromise
      expect(event.detail.task.id).toBe('task-1')
      expect(event.detail.progress).toBe(70)
      expect(event.detail.originalProgress).toBe(50)
      expect(event.detail.cancelled).toBe(false)
    })

    it('dispatches task-progress-change with cancelled=true on Escape key', async () => {
      const handle = bar.shadowRoot?.querySelector('.handle-progress') as HTMLElement
      expect(handle).not.toBeNull()

      handle.setPointerCapture = vi.fn()
      handle.releasePointerCapture = vi.fn()

      const progressEventPromise = new Promise<CustomEvent<TaskProgressChangeEventDetail>>((resolve) => {
        bar.addEventListener('task-progress-change', (e) => {
          resolve(e as CustomEvent<TaskProgressChangeEventDetail>)
        }, { once: true })
      })

      handle.dispatchEvent(
        new PointerEvent('pointerdown', {
          clientX: 200,
          pointerId: 1,
          bubbles: true,
        }),
      )

      // Press Escape
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

      const event = await progressEventPromise
      expect(event.detail.cancelled).toBe(true)
      expect(event.detail.progress).toBe(50)
    })
  })

  describe('Progress Handle Placement & Overlap Avoidance', () => {
    let bar: GanttBarElement
    const baseOption: GanttChartOption = {
      calendar: {
        start: new Date('2024-01-01T00:00:00'),
        end: new Date('2024-01-31T00:00:00'),
        pxPerDay: 50,
      },
      bar: {
        height: 28,
        margin: 4,
      },
      progress: {
        enabled: true,
        editable: true,
      },
    }

    beforeEach(async () => {
      bar = new GanttBarElement()
      bar.option = baseOption
      bar.task = {
        id: 'task-1',
        name: 'Task 1',
        start: new Date('2024-01-02T00:00:00'),
        end: new Date('2024-01-06T00:00:00'),
        progress: 50,
      }
      document.body.appendChild(bar)
      await bar.updateComplete
    })

    afterEach(() => {
      bar.remove()
    })

    it('offsets progress knob to straddle bottom edge without intruding deep into bar interior', () => {
      const cssText = GanttBarElement.styles.toString()
      const knobBlock = cssText.match(/\.handle-progress-knob\s*\{([^}]*)\}/)?.[1] ?? ''
      const knobBeforeBlock = cssText.match(/\.handle-progress-knob::before\s*\{([^}]*)\}/)?.[1] ?? ''

      expect(knobBlock).toContain('margin-bottom: -7px')
      expect(knobBeforeBlock).toContain('top: -1px')
      expect(knobBeforeBlock).toContain('bottom: -5px')

      // DOM order: .handle-progress comes after .handle-left / .handle-right for sibling hover feedback
      const taskGroup = bar.shadowRoot?.querySelector('.task-group') as HTMLElement
      const children = Array.from(taskGroup.children)
      const rightResizeIdx = children.findIndex((el) => el.classList.contains('handle-right'))
      const progressIdx = children.findIndex((el) => el.classList.contains('handle-progress'))
      expect(rightResizeIdx).toBeGreaterThanOrEqual(0)
      expect(progressIdx).toBeGreaterThan(rightResizeIdx)
    })

    it('marks progress handle with at-start or at-end classes at 0% and 100%', async () => {
      let handle = bar.shadowRoot?.querySelector('.handle-progress') as HTMLElement
      expect(handle.classList.contains('at-start')).toBe(false)
      expect(handle.classList.contains('at-end')).toBe(false)

      bar.task = { ...bar.task, progress: 0 }
      await bar.updateComplete
      handle = bar.shadowRoot?.querySelector('.handle-progress') as HTMLElement
      expect(handle.classList.contains('at-start')).toBe(true)
      expect(handle.classList.contains('at-end')).toBe(false)

      bar.task = { ...bar.task, progress: 100 }
      await bar.updateComplete
      handle = bar.shadowRoot?.querySelector('.handle-progress') as HTMLElement
      expect(handle.classList.contains('at-start')).toBe(false)
      expect(handle.classList.contains('at-end')).toBe(true)
    })

    it('flips progress handle to top edge by default when bottom baseline is active', async () => {
      bar.option = {
        ...baseOption,
        baseline: {
          enabled: true,
          position: 'bottom',
        },
      }
      bar.task = {
        ...bar.task,
        baseline: {
          start: new Date('2024-01-02T00:00:00'),
          end: new Date('2024-01-05T00:00:00'),
        },
      }
      await bar.updateComplete

      let handle = bar.shadowRoot?.querySelector('.handle-progress') as HTMLElement
      expect(handle.classList.contains('flip-top')).toBe(true)

      // When baseline is at top, keep progress handle at bottom by default
      bar.option = {
        ...baseOption,
        baseline: {
          enabled: true,
          position: 'top',
        },
      }
      await bar.updateComplete
      handle = bar.shadowRoot?.querySelector('.handle-progress') as HTMLElement
      expect(handle.classList.contains('flip-top')).toBe(false)
    })

    it('flips progress handle to top edge when bar is near bottom of viewport or scroll container', async () => {
      const origInnerHeight = window.innerHeight
      Object.defineProperty(window, 'innerHeight', { value: 600, configurable: true })

      try {
        const mockChart = document.createElement('gantt-chart') as HTMLElement & { calendarHeight?: number }
        mockChart.calendarHeight = 50
        const chartShadow = mockChart.attachShadow({ mode: 'open' })
        const scrollContainer = document.createElement('div')
        scrollContainer.className = 'scroll-container'
        Object.defineProperty(scrollContainer, 'clientHeight', { value: 383, configurable: true })
        chartShadow.appendChild(scrollContainer)

        bar.remove()
        scrollContainer.appendChild(bar)
        await bar.updateComplete

        vi.spyOn(mockChart, 'getBoundingClientRect').mockReturnValue({
          left: 0,
          top: 100,
          right: 800,
          bottom: 500,
          width: 800,
          height: 400,
          x: 0,
          y: 100,
          toJSON: () => {},
        })
        vi.spyOn(scrollContainer, 'getBoundingClientRect').mockReturnValue({
          left: 0,
          top: 100,
          right: 800,
          bottom: 500,
          width: 800,
          height: 400,
          x: 0,
          y: 100,
          toJSON: () => {},
        })

        const taskGroup = bar.shadowRoot?.querySelector('.task-group') as HTMLElement

        // Plenty of space below (visible bottom = 100 + 383 = 483, bar bottom = 250 -> 233px)
        const rectSpy = vi.spyOn(taskGroup, 'getBoundingClientRect').mockReturnValue({
          left: 100,
          top: 222,
          right: 300,
          bottom: 250,
          width: 200,
          height: 28,
          x: 100,
          y: 222,
          toJSON: () => {},
        })

        taskGroup.dispatchEvent(new MouseEvent('mouseenter'))
        await bar.updateComplete
        let handle = bar.shadowRoot?.querySelector('.handle-progress') as HTMLElement
        expect(handle.classList.contains('flip-top')).toBe(false)

        // Near bottom of visible scroll container (above horizontal scrollbar at y=483, bar bottom = 479 -> 4px left)
        rectSpy.mockReturnValue({
          left: 100,
          top: 451,
          right: 300,
          bottom: 479,
          width: 200,
          height: 28,
          x: 100,
          y: 451,
          toJSON: () => {},
        })

        taskGroup.dispatchEvent(new MouseEvent('mouseenter'))
        await bar.updateComplete
        handle = bar.shadowRoot?.querySelector('.handle-progress') as HTMLElement
        expect(handle.classList.contains('flip-top')).toBe(true)

        // Also flips when sticky grid-footer-row blocks space below
        const footerRow = document.createElement('div')
        footerRow.className = 'grid-footer-row'
        chartShadow.appendChild(footerRow)
        vi.spyOn(footerRow, 'getBoundingClientRect').mockReturnValue({
          left: 0,
          top: 440,
          right: 800,
          bottom: 483,
          width: 800,
          height: 43,
          x: 0,
          y: 440,
          toJSON: () => {},
        })
        rectSpy.mockReturnValue({
          left: 100,
          top: 408,
          right: 300,
          bottom: 436,
          width: 200,
          height: 28,
          x: 100,
          y: 408,
          toJSON: () => {},
        })

        taskGroup.dispatchEvent(new MouseEvent('mouseenter'))
        await bar.updateComplete
        handle = bar.shadowRoot?.querySelector('.handle-progress') as HTMLElement
        expect(handle.classList.contains('flip-top')).toBe(true)

        mockChart.remove()
      } finally {
        Object.defineProperty(window, 'innerHeight', { value: origInnerHeight, configurable: true })
      }
    })
  })
})
