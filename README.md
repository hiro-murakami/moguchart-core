# @mogura/moguchart-core

![demo-light.png](https://raw.githubusercontent.com/hiro-murakami/qiita-content/main/images/moguchart-core-introduction/demo-light.png)

[日本語](./README.ja.md) | [Demo](https://moguchart-core.vercel.app/?lang=en)

A lightweight yet feature-rich Gantt chart Web Component built with Lit. Works seamlessly with Vue, React, Angular, Svelte, and any other modern web framework.

- **Online Demo**: [https://moguchart-core.vercel.app/?lang=en](https://moguchart-core.vercel.app/?lang=en)
- **npm Package**: [@mogura/moguchart-core](https://www.npmjs.com/package/@mogura/moguchart-core)

## Features

- 🚀 **Framework-agnostic & Zero External Runtime Dependencies**: Built as standard Web Components (Custom Elements) with zero external runtime dependencies beyond `lit` (peer dependency), compatible with any frontend framework and strict `node16` / `nodenext` TypeScript ESM module resolution.
- ⚡ **2D Virtual Scrolling & Sparse Background Rendering**: Combines vertical row virtualization (Y-axis) with horizontal timeline virtualization (`calendar.virtualScrollX`, X-axis) and sparse weekend/holiday cell rendering for smooth 60fps performance across hundreds of rows and multi-year timelines.
- ↩️ **Operation History (Undo / Redo)**: Command pattern-based history manager. Complete undo/redo support for timeline task creation, movement, duration resizing, progress & deadline adjustments, deletion, row reordering, dependency creation/updating/deletion, and inline grid edits (`Ctrl+Z` / `Ctrl+Y`).
- 🔍 **Comprehensive Zoom & Semantic Zoom (`option.zoom.semanticScale`)**: Smooth magnification adjustments based on percentage (50% to 200%) and scale factors (0.5 to 2.0) synchronizing calendar width, row header width, bar height, and font scale (`--moguchart-font-scale`), plus **Semantic Zoom** that seamlessly transitions timeline granularity across **`Month ⇄ Week ⇄ Day ⇄ Hour`** views and adapts `snapDuration` while keeping the cursor/pinch anchor fixed. Supports keyboard shortcuts (`Ctrl/Cmd + + / - / 0`), mouse wheel zoom, and 2-finger touch pinch zoom.
- 📱 **Touch Device (Tablet & Mobile) Optimization (`option.touch`)**:
  - Automatic differentiation between 1-finger swipe scrolling and long-press task bar drag movement
  - Smooth 2-finger pinch-in / pinch-out zoom anchored at the midpoint between fingers (`zoomToPercentAtPoint`)
  - Enlarged touch hit areas and visual handle indicators for resize handles, dependency connectors, and progress knobs on touch-selected bars, plus optional haptic feedback
- 🖱️ **Rich Interactive Controls**:
  - Direct timeline task creation via `Alt(Option) + Drag` or double-clicking empty timeline space (`option.taskCreation` / `task-create` event)
  - Drag & drop task movement (with optional cross-row vertical movement and automatic viewport edge scrolling `autoScrollOnDrag`)
  - Handle-based task duration resizing
  - Drag & drop row reordering
  - Column header width resizing and drag & drop column reordering (`column-reorder`)
  - Marquee selection (rubberband drag selection) for batch task selection (with Shift / Ctrl / Cmd additive selection support)
  - Multi-task selection and synchronized batch dragging (Ctrl / Cmd + click, marquee selection)
  - Safe drag cancellation and snapback when cursor exits chart boundaries
  - Double-click (exposing row name DOM container via `contentTarget`) and right-click event handling
- 🎨 **Highly Customizable**:
  - Custom rendering for task bars, row headers, quarter/month/week/day/hour calendar cells, row header tooltips, tooltips, and drag info overlays (passing `{ isExporting, theme, option, ... }` context as the 2nd argument)
  - Flexible task bar label positioning (`labelPosition: 'inside' | 'right' | 'left' | 'auto'` with smart `'auto'` overflow placement outside narrow bars) and **Sticky Bar Labels** (`bar.stickyLabel`) that follow the visible left edge when scrolling long bars
  - Enhanced **Tooltip Engine** (`option.tooltip`) supporting cursor-tracking (`position: 'cursor'`), viewport clamping, interactive hover-retained tooltips (`interactive`, `hideDelay`), native holiday name tooltips (`showHolidayTooltip`), and `hideTooltip()`
  - Light / Dark / System theme switching + custom color palettes
  - 13 built-in task bar fill patterns (stripes, dots, checkerboard, grid, etc.)
  - Native CSS variable-driven styling and exposed Shadow DOM **`::part()`** styling hooks (`bar`, `bar-label`, `row`, `row-header`, `grid-cell`, `calendar`, `tooltip`, `minimap`, etc.)
- 🔗 **Interactive Dependencies & Auto-Scheduling**:
  - Support all 4 standard dependency relationships (`FS`: Finish-to-Start, `SS`: Start-to-Start, `FF`: Finish-to-Finish, `SF`: Start-to-Finish) and lag/lead time (`lag` in minutes) via `GanttDependencyLink` (with 100% backward compatibility for string task IDs)
  - Topological cascade **Auto-Scheduling** (`autoSchedule`, `scheduleMode: 'push-only' | 'strict'`, `respectMovable`) seamlessly linked with `option.calendar` working-day settings (`calendarMode`, `nonWorkingDays`, `isHoliday`) for non-working day skipping and working-duration/lag preservation across drag/resize, multi-task move, keyboard movement, inline grid cell editing, and programmatic `chart.autoSchedule()`
  - Direct task dependencies visualised with orthogonal segmented lines or Bezier curves routed accurately to left/right bar endpoints
  - Click, double-click, and right-click (`contextmenu`) support on dependency lines, plus a **built-in dependency edit popover & on-line edit (pencil) button** for changing relationship types (`FS` / `SS` / `FF` / `SF`) and lag/lead times (`dependency-edit` / `dependency-update` events, `updateDependency()` method)
  - One-click deletion via on-line "×" button or `Delete` / `Backspace` key
  - Proximity connector toggle (`showConnectors`)
  - Automatic critical path detection and highlighted visualization (`showCriticalPath`)
- 📅 **Flexible Calendar, Timeline & Working-Day Management**:
  - Day / Week / Month view switching plus top-tier **Quarter (`Q1`–`Q4`) Header** (`showQuarters`) with configurable fiscal year start month (`quarterStartMonth`: e.g., Jan, Apr, Oct)
  - **Automatic Timeline Range Extension** (`autoExtend` / `calendar-range-change` event) when tasks are dragged or edited near/beyond calendar boundaries
  - Dynamic zoom levels (`pxPerDay` or `pxPerMonth`) with smooth mouse-wheel zoom support
  - Current time indicator line with date badge (auto-refresh support)
  - Working-day calculation modes (`calendarMode: 'calendar' | 'weekends' | 'weekends-holidays'`), custom regular off-days (`nonWorkingDays`), and custom holiday detection (`isHoliday`) supporting per-holiday `{ name, color }` metadata
  - Working-day duration preservation when dragging tasks across weekends/holidays (`preserveWorkingDaysOnDrag`) and automatic working-day count display in tooltips
  - Configurable week start day
  - Built-in internationalization (Japanese, English, and custom locale extensibility)
- 🔤 **Font Scaling (`fontScale`)**: Scale all text font sizes throughout the Gantt chart uniformly via `fontScale` option or `--moguchart-font-scale` CSS variable; calendar headers, task bars, as well as WBS tree toggle buttons and spacers scale dynamically to guarantee optimal layouts across display densities.
- 🏁 **Milestones & Time Ranges (`calendar.timeRanges`)**: Display chart-wide vertical milestone lines with badges (`calendar.milestones`), row-level diamond milestone tasks (`task.type: 'milestone'`, `bar.milestoneColor`), and full-height **Time Range highlight bands** (`calendar.timeRanges` with solid/dashed borders, hatched/custom patterns, sticky header/body labels, minimap rendering, and `time-range-click` events).
- ⚡ **Progress Line (Inazuma Line / `option.progressLine`)**: Visualize project-wide schedule variance from a base date (or multiple historical base dates via `lines`) with a zigzag progress line, working-day-aware progress point calculation, collapsed WBS parent aggregation, status-colored nodes, hover tooltips, `progress-line-point-click` events, and `getProgressLineReport()` summary API.
- 📏 **Schedule Float / Slack (`option.float`, `totalFloat` & `freeFloat` Grid Columns)**: Full CPM forward & backward pass calculating **Total Float** and **Free Float** across `FS`/`SS`/`FF`/`SF` dependencies + lag, working-day calendars, `SNET`/`FNLT` constraints, and optional deadlines (including negative float detection), with `'total' | 'free' | 'both'` bar overlays, tooltip display, built-in `'totalFloat'` / `'freeFloat'` grid columns, and `getTaskFloats()` / `getTaskFloat()` APIs.
- 📍 **Markers**: Place labeled triangle marker indicators on individual row timelines.
- 🗺️ **Overview Minimap**: Floating bird's-eye canvas preview of the entire chart, interactive pan & scroll synchronization, click-to-jump, drag-to-move, edge drag-resizing, opacity slider, and collapsible window state.
- 📊 **Task Progress Management**:
  - Task bar progress overlay (full, bottom, or top indicator styles)
  - Interactive drag-adjust handle for quick progress modification (with snap increments)
  - Configurable progress labels (custom positioning & formatters)
  - Automatic progress label display for summary tasks and customizable summary progress bar color (`summaryColor`)
  - `task-progress-change` custom event
  - Progress calculation utility functions (simple & duration-weighted row/project averages)
  - Automatic progress visualization on the overview minimap
- 🧩 **Plugin Architecture, Subpath Utils & Custom Overlay Slot**: Modular architecture with zero external runtime dependencies plus a lightweight `@mogura/moguchart-core/utils` subpath export (~26 KB gzip, pure calculation & types without DOM/Custom Element side effects), cancellable `before*` / `after*` lifecycle hooks, `onViewportChange` hooks, and a custom timeline `renderOverlay` slot.
- 📷 **Image & Multi-Page PDF Export Plugin**: Full Gantt chart PNG image and multi-page tiled PDF export (`pageSize: 'a4' | 'a3' | 'letter'`, automatic row-boundary splitting, repeated calendar & row headers per page, safe Canvas scale clamping) powered by `@mogura/moguchart-plugin-export`.
- 📊 **Excel Spreadsheet Export Plugin**: Styled Excel (.xlsx) schedule and timeline export powered by `@mogura/moguchart-plugin-excel` (multi-language `ja`/`en`/`zh`, WBS hierarchy, pinned/frozen columns, `workingDays`/`deadline`/`totalFloat`/`freeFloat`/`baselineStart`/`baselineEnd` columns, `respectFilter`/`respectCollapsed`, custom `nonWorkingDays`, `showTimeRanges`, and holiday formatting).
- ✨ **Advanced Integration**:
  - External drag & drop for task creation, move / copy modes, and grid snapping
  - Typed `addEventListener` via single-source `GanttChartEventMap` and extensible `meta` fields on tasks, rows, and markers
  - Navigation & viewport APIs: `hitTest`, `selectTask`, `scrollToTask`, `scrollToDate`, `scrollToToday`, `scrollToRow`, `expandToRow`, `getViewportState`, and `getRowPositions`
- 🌳 **WBS (Hierarchical Tree & Collapsible Rows)**:
  - Unlimited parent-child hierarchy via `parentId`
  - Indented display with crisp inline SVG expand/collapse toggle buttons (▶/▼)
  - Automatically calculated summary task bars (bracket style) from child tasks
  - Configurable summary task bar colors (chart default `summaryColor` and row-level `summaryColor` overrides)
  - Coexistence of summary task bars and normal tasks within parent rows (two-lane rendering)
  - Configurable progress label display on summary task bars (`showSummaryLabel`)
  - Automated opacity & dimmed styling linking when all child tasks are filtered out
  - Collapsing seamlessly integrated with virtual scrolling and overview minimap
  - Safe drag & drop reordering preserving hierarchy (prevents circular nesting, moves subtrees together)
  - Programmatic expand/collapse methods (`toggleRowCollapse`, `collapseAll`, `expandAll`)
- 📈 **Baseline & Schedule Variance Tracking (Plan vs. Actual)**:
  - Concurrent rendering of planned baseline schedules (`task.baseline`) and actual timelines within each row lane
  - Three versatile placement layouts: smart split below actual bar (`bottom`), above (`top`), or behind (`overlay`)
  - Delay highlighting: automatically marks delayed tasks (`task.end > baseline.end`) with an accent line indicator (`.task-delayed`)
  - Rich tooltip integration with planned duration, progress, and delay/early schedule variance badges
  - WBS parent summary aggregation of descendant task baselines
  - Synchronized bird's-eye rendering on the overview minimap (2D Canvas)
  - Helper functions for individual task variance (`calculateTaskDelay`) and project-wide statistics (`calculateProjectBaselineSummary`)
- ⏰ **Task Deadlines & Scheduling Constraints**:
  - Render task due-date markers (`task.deadline`) with dashed connectors on timelines, supporting interactive drag-and-drop deadline editing (`task-deadline-change`, Undo/Redo history)
  - Automatic overdue highlighting (`.task-overdue`), overdue day badges (`+Xd`), and overdue/remaining day indicators in tooltips
  - Auto-scheduling constraints (`SNET`: Start No Earlier Than / `FNLT`: Finish No Later Than via `task.constraintType` & `task.constraintDate`) with interactive drag boundary shade guides, violation highlights, and automatic drop/keyboard clamping (`option.constraint`)
  - Deadline status helper (`calculateTaskDeadline`) and built-in `'deadline'` grid column
- 📋 **Multi-Column Data Grid (WBS Table)**:
  - Display and interact with the row header area as a full-featured multi-column data table
  - Built-in standard columns: WBS code (`wbs`), task name (`name`), start date/month/datetime (`startDate`/`startMonth`/`startDateTime`), end date/month/datetime (`endDate`/`endMonth`/`endDateTime`), duration (`duration`), working days (`workingDays`), progress (`progress`), and deadline (`deadline`), with automatic header title and format adaptation across Day, Week, Month, and Hourly view modes
  - Automatic calculations for summary and multi-task rows (earliest start, latest end, calendar duration, weighted average progress) plus an optional **sticky summary footer row** (`option.grid.showFooter`)
  - **Hierarchical Column Sorting** (`option.grid.sortable: true`, `column-sort` event): Click column headers to sort sibling rows in ascending/descending order while preserving WBS hierarchy (with natural numeric sorting for WBS codes)
  - **Spreadsheet Cell Range Selection & TSV Copy-Paste** (`option.grid.cellSelection: true`): Click, drag, or `Shift + Arrow` to select rectangular cell ranges, and press `Ctrl/Cmd+C` / `Ctrl/Cmd+V` for Excel / Google Sheets compatible TSV copy & batch paste (with Undo/Redo integration)
  - **Inline Cell Editing & Continuous Keyboard Navigation** (`option.grid.editable: true`): Direct editing via double-click or single-click (or `Enter` / `F2` on a selected cell), built-in editors (`text`, `number`, `date`, `datetime`, `month`, `select`, **`multiselect`** with chip display & search filter) and custom DOM editor functions (with `theme` & `onChange` context callbacks), spreadsheet-style `Tab` / `Shift+Tab` (next/previous editable cell with row wrap) and `Enter` / `Shift+Enter` (same column down/up) navigation (`navigateCellEdit`) that automatically skips read-only cells, automatic linkage with single-task `movable` / `resizable` / `progressResizable` settings, visual distinction between editable (`.grid-cell-editable`) and read-only (`.grid-cell-readonly`) cells, Undo/Redo history integration, and `cell-edit` events
  - Custom column definitions with `field`, `valueGetter`, `valueSetter`, `formatter`, `renderCell`, `comparator`, `footerValueGetter`, `footerFormatter`, and `renderFooterCell`, plus 2-tier layout coexistence with `customRendering.cornerContent`
  - Column header drag-resizing (`column-resize` event), **left-pinned (frozen) columns** (`pinned: 'left' | true`), and **drag-and-drop column reordering** (`reorderable`, `column-reorder` event)
  - Splitter-based area resizing with synchronized independent horizontal scrolling within the grid area (via trackpad swipe, Shift+wheel, or wheel over grid headers)
- 🔎 **WBS-Aware Filtering & Search (`option.filter` / `setFilter`)**:
  - Combine substring text search (across row names, task names, WBS codes, grid columns, and custom fields), status filters (`incomplete` / `completed` / `overdue` / `inProgress`), task types, date ranges, and custom row predicates
  - Choose between `'hide'` mode (hides unmatched rows while preserving WBS ancestor chains and auto-expanding matched collapsed parents) and `'dim'` mode (dims unmatched rows/tasks in place), with `filter-change` event notifications
- ♿ **WAI-ARIA Accessibility**: Built-in `role="treegrid"`, `role="columnheader"` (with `aria-sort`), `role="row"` (`aria-level` / `aria-expanded` / `aria-selected`), task bar `role="button"` & `role="progressbar"` attributes, and localized ARIA labels (`MoguchartLocale.aria`)
- ⌨️ **Keyboard Navigation & Shortcuts**: Arrow key navigation & selection, Shift + Arrow task movement, Delete / Backspace task & dependency deletion, grid cell arrow selection & `Ctrl/Cmd+C` / `Ctrl/Cmd+V` TSV copy-paste, `Tab`/`Shift+Tab`/`Enter`/`Shift+Enter` inline grid cell navigation, Undo / Redo (`Ctrl+Z` / `Ctrl+Y`), and zoom controls.

## Packages (Ecosystem)

Moguchart is structured as a modular monorepo, allowing you to choose the exact package tailored to your stack:

| Package | Description |
|---|---|
| **[@mogura/moguchart-core](https://www.npmjs.com/package/@mogura/moguchart-core)** | Core Web Component (built with Lit). Lightweight and framework-agnostic. |
| **[@mogura/moguchart-react](https://www.npmjs.com/package/@mogura/moguchart-react)** | **Official React wrapper**. Provides type-safe props, camelCase events, and ref support. |
| **[@mogura/moguchart-vue](https://www.npmjs.com/package/@mogura/moguchart-vue)** | **Official Vue 3 wrapper**. Supports `<script setup>`, reactive props, and native emits. |
| **[@mogura/moguchart-plugin-export](https://www.npmjs.com/package/@mogura/moguchart-plugin-export)** | **Official export plugin**. Provides high-resolution PNG and PDF export. |
| **[@mogura/moguchart-plugin-excel](https://www.npmjs.com/package/@mogura/moguchart-plugin-excel)** | **Official Excel plugin**. Provides styled Excel (.xlsx) schedule and data table export. |

---

## Installation

Install the package suited for your application:

```bash
# Core (Web Components / Vanilla JS)
pnpm add @mogura/moguchart-core

# For React applications
pnpm add @mogura/moguchart-react @mogura/moguchart-core

# For Vue 3 applications
pnpm add @mogura/moguchart-vue @mogura/moguchart-core
```

## API Reference

For exhaustive configuration properties, methods, and event signatures, refer to the [API Reference (API.md)](./packages/core/doc/API.md) or the [Japanese API Reference (API.ja.md)](./packages/core/doc/API.ja.md).

---

## Usage with React (Official Wrapper)

Use [`@mogura/moguchart-react`](./packages/react/README.md) for first-class React support with full TypeScript typing, React synthetic events, and imperative `ref` calls:

```tsx
import React, { useRef } from 'react'
import {
  GanttChart,
  type GanttChartElement,
  type GanttRow,
  type GanttChartOption,
  type TaskUpdateEventDetail,
} from '@mogura/moguchart-react'
import { ExportPlugin } from '@mogura/moguchart-plugin-export'

export default function App() {
  const chartRef = useRef<GanttChartElement>(null)

  const rows: GanttRow[] = [
    {
      id: 'row-1',
      name: 'Development Phase',
      tasks: [
        {
          id: 'task-1',
          name: 'Requirements',
          start: new Date('2026-04-01'),
          end: new Date('2026-04-10'),
          progress: 100,
        },
        {
          id: 'task-2',
          name: 'Implementation',
          start: new Date('2026-04-11'),
          end: new Date('2026-04-25'),
          progress: 50,
        },
      ],
    },
  ]

  const option: GanttChartOption = {
    calendar: {
      start: new Date('2026-04-01'),
      end: new Date('2026-04-30'),
      pxPerDay: 40,
    },
    plugins: [new ExportPlugin()],
  }

  const handleTaskUpdate = (e: CustomEvent<TaskUpdateEventDetail>) => {
    console.log('Task updated:', e.detail)
  }

  const handleExportPng = async () => {
    await chartRef.current?.exportImage({ format: 'png', scale: 2 })
  }

  return (
    <div style={{ height: '600px' }}>
      <button onClick={handleExportPng}>Export PNG</button>
      <GanttChart
        ref={chartRef}
        rows={rows}
        option={option}
        theme="light"
        onTaskUpdate={handleTaskUpdate}
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  )
}
```

---

## Usage with Vue 3 (Official Wrapper)

Use [`@mogura/moguchart-vue`](./packages/vue/README.md) for seamless Vue 3 reactivity, Composition API (`<script setup>`), and native event listeners (`@task-update`):

```vue
<script setup lang="ts">
import { ref } from 'vue'
import {
  GanttChart,
  type GanttChartInstance,
  type GanttRow,
  type GanttChartOption,
  type TaskUpdateEventDetail,
} from '@mogura/moguchart-vue'
import { ExportPlugin } from '@mogura/moguchart-plugin-export'

const chartRef = ref<GanttChartInstance | null>(null)

const rows = ref<GanttRow[]>([
  {
    id: 'row-1',
    name: 'Development Phase',
    tasks: [
      {
        id: 'task-1',
        name: 'Requirements',
        start: new Date('2026-04-01'),
        end: new Date('2026-04-10'),
        progress: 100,
      },
    ],
  },
])

const option: GanttChartOption = {
  calendar: {
    start: new Date('2026-04-01'),
    end: new Date('2026-04-30'),
    pxPerDay: 40,
  },
  plugins: [new ExportPlugin()],
}

const handleTaskUpdate = (detail: TaskUpdateEventDetail) => {
  console.log('Task updated:', detail)
}

const handleExportPng = async () => {
  await chartRef.value?.exportImage({ format: 'png', scale: 2 })
}
</script>

<template>
  <div style="height: 600px;">
    <button @click="handleExportPng">Export PNG</button>
    <GanttChart
      ref="chartRef"
      :rows="rows"
      :option="option"
      theme="light"
      @task-update="handleTaskUpdate"
      style="width: 100%; height: 100%;"
    />
  </div>
</template>
```

---

## Usage with Plain HTML / Vanilla JS (Web Components)

To use Moguchart directly in standard HTML without any framework:

```html
<!DOCTYPE html>
<html>
<head>
  <script type="module">
    import '@mogura/moguchart-core'

    const chart = document.querySelector('gantt-chart')
    chart.rows = [
      {
        id: 'row-1',
        name: 'Task Group 1',
        tasks: [
          {
            id: 'task-1',
            name: 'Task 1',
            start: new Date('2026-04-01'),
            end: new Date('2026-04-10'),
          },
        ],
      },
    ]
    chart.option = {
      calendar: {
        start: new Date('2026-04-01'),
        end: new Date('2026-04-30'),
        pxPerDay: 40,
      },
    }

    chart.addEventListener('task-update', (e) => {
      console.log('Updated:', e.detail)
    })
  </script>
</head>
<body>
  <gantt-chart style="width: 100%; height: 500px;"></gantt-chart>
</body>
</html>
```

## Key Features

### Themes

Three theme modes are supported: `light`, `dark`, and `system` (automatic OS preference). Individual color tokens can be overridden using `customTheme`.

```javascript
const option = {
  theme: 'dark', // 'light' | 'dark' | 'system'
  customTheme: {
    bg: '#1a1a2e',
    text: '#e0e0e0',
    currentTimeLine: '#ff6b6b',
    criticalPath: '#ef4444',
  },
  // ...
}
```

### Milestones (Vertical Milestone Lines & Task-Level Milestones)

1. **Chart Vertical Milestone Lines (`calendar.milestones`)**: Render vertical milestone lines with name badges across the chart. Hover effects provide smooth visual feedback.
2. **Task-Level Milestones (`task.type: 'milestone'`)**: Set `type: 'milestone'` on individual tasks to render diamond symbols directly on row timelines, complete with drag movement, dependency connections, minimap rendering, multi-column grid integration (`0 days` duration/working days and synchronized start/end date editing), and Excel export (`◆` markers).

```javascript
// 1. Chart-wide vertical milestone lines
option.calendar.milestones = [
  {
    id: 'ms-1',
    name: 'Alpha Release',
    start: new Date('2025-04-08'),
    color: '#8b5cf6',
    width: 4,
  },
  {
    id: 'ms-2',
    name: 'Production Release',
    start: new Date('2025-05-01'),
    color: '#10b981',
  },
]

// 2. Row-level milestone task (type: 'milestone')
option.bar = {
  milestoneColor: '#8b5cf6', // Default diamond color for milestone tasks (default: '#8b5cf6')
}
const milestoneRow = {
  id: 'row-gate',
  name: 'Architecture Sign-off',
  tasks: [
    {
      id: 'task-ms-1',
      name: 'Design Approved',
      type: 'milestone',
      start: new Date('2025-04-15'),
      end: new Date('2025-04-15'),
      dependencies: ['task-design'],
    },
  ],
}
```

### Task Bar Label Positioning (`labelPosition`)

Control where task name labels are placed via `option.bar.labelPosition` (chart-wide default) or `task.labelPosition` (per-task override): `'inside'` | `'right'` | `'left'` | `'auto'`. Setting `'auto'` automatically places the label outside to the right (`'right'`) whenever a task bar is too narrow to fit its text.

```javascript
const option = {
  bar: {
    labelPosition: 'auto', // 'inside' (default) | 'right' | 'left' | 'auto'
  },
  // ...
}
```

### Working-Day & Custom Holiday Settings (`calendarMode` / `nonWorkingDays` / `isHoliday` / `preserveWorkingDaysOnDrag`)

Configure project-wide working-day rules in `option.calendar`. These settings unify calendar/row background shading, tooltip working-day counts, the `workingDays` grid column, drag working-day preservation, and topological auto-scheduling.

```javascript
const option = {
  calendar: {
    start: new Date('2026-04-01'),
    end: new Date('2026-05-31'),
    pxPerDay: 40,
    calendarMode: 'weekends-holidays', // 'calendar' (default) | 'weekends' | 'weekends-holidays'
    nonWorkingDays: [0, 6], // Non-working weekdays (0 = Sunday .. 6 = Saturday, default: [0, 6])
    preserveWorkingDaysOnDrag: true, // Preserve working-day duration when dragging tasks across weekends/holidays
    // Return a boolean or a { name, color } metadata object
    isHoliday: (date) => {
      if (date.getMonth() === 4 && date.getDate() === 5) {
        return { name: 'Company Holiday', color: '#fee2e2' } // Per-holiday custom background color
      }
      return false
    },
  },
}
```

### Markers

Add markers to any row's `markers` property to display triangle icons with text labels along the timeline.

```javascript
const rows = [
  {
    id: 'row-1',
    name: 'Task A',
    tasks: [/* ... */],
    markers: [
      {
        id: 'marker-1',
        name: 'Review Deadline',
        date: new Date('2025-04-10'),
        anchor: 'end',
        type: 'triangle-right',
        fontSize: 'sm', // 'xs' | 'sm' | 'md' | 'lg' | 'xl'
        color: '#ef4444',
      },
    ],
  },
]
```

### Task Bar Patterns

Apply any of the 13 built-in SVG patterns to task bars. Preset constants are exported for type safety.

```javascript
import { PATTERN_DIAGONAL_STRIPE } from '@mogura/moguchart-core'

const task = {
  id: 't-1',
  name: 'WIP',
  start: new Date('2025-01-01'),
  end: new Date('2025-01-05'),
  style: 'background-color: #60a5fa',
  pattern: PATTERN_DIAGONAL_STRIPE, // Using preset
  // or specify custom pattern:
  // pattern: { type: 'checkerboard', color: '#ffffff80' }
}
```

Available pattern types:
`diagonal-stripe`, `diagonal-stripe-thin`, `diagonal-stripe-thick`, `diagonal-stripe-reverse`, `vertical-stripe`, `horizontal-stripe`, `checkerboard`, `dots`, `dots-dense`, `triangle`, `circle`, `grid`, `diagonal-grid`.

### Row Reordering

Set `enableRowReordering: true` to allow users to reorder rows via drag & drop.

```javascript
const option = {
  enableRowReordering: true,
  // ...
}

chart.addEventListener('row-reordered', (e) => {
  console.log('Reordered rows:', e.detail.rows)
})
```

### Cross-Row Task Movement (`enableCrossRowMove`)

By default, dragging a task bar permits moving it vertically across different rows (`enableCrossRowMove: true`). Set this option to `false` to restrict movement strictly to the horizontal timeline of its original row.

```javascript
const option = {
  enableCrossRowMove: false, // Restrict task drag movement to the same row
  // ...
}
```

### Multi-Task Selection & Batch Operations

Hold `Ctrl` (macOS: `Cmd`) and click task bars, or use **Marquee Selection** to select multiple tasks. Once selected, dragging any selected task moves all of them collectively while preserving their relative dates.

```javascript
chart.addEventListener('task-update', (e) => {
  const detail = e.detail
  if (!detail.isDragging && detail.selectedTaskIds?.length > 1) {
    // Drop event for multi-task selection
    for (const taskId of detail.selectedTaskIds) {
      applyDxToTask(taskId, detail.dx)
    }
  }
})
```

### Snap Feature

Control the time-snapping interval during drag movement and resizing via `snapDuration` (in minutes). When using monthly view mode (`pxPerMonth`), snapping automatically aligns to month boundaries.

```javascript
const option = {
  snapDuration: 60, // Snap to 1-hour increments (default: 1440 = 1 day)
  // ...
}
```

### View Modes

#### Week View Mode

Set `calendar.showWeeks: true` to display a two-tiered calendar header with week numbers. Automatically activates when `pxPerDay` is under 20.

```javascript
const option = {
  calendar: {
    start: new Date('2025-01-01'),
    end: new Date('2025-12-31'),
    pxPerDay: 15,
    showWeeks: true,
    weekStartDay: 1, // 1 = Monday (default)
    weekFormat: (weekNum) => `W${weekNum}`,
  },
}
```

#### Monthly View Mode

Set `calendar.pxPerMonth` to render months with equal pixel widths, suitable for long-term project planning.

```javascript
const option = {
  calendar: {
    start: new Date('2025-01-01'),
    end: new Date('2027-12-31'),
    pxPerDay: 1,
    pxPerMonth: 120, // 120px per month
    showMonthsRow: true, // Two-row header: year on top, month below
  },
}
```

#### Quarter (`Q1`–`Q4`) Header & Fiscal Year Configuration (`showQuarters` / `quarterStartMonth`)

Set `calendar.showQuarters: true` to display a top-tier quarter (`Q1`–`Q4`) header row. Use `quarterStartMonth` (`1` = Jan calendar year, `4` = April FY, `10` = October FY, etc.) to align quarters with your organization's fiscal year.

```javascript
const option = {
  calendar: {
    start: new Date('2026-04-01'),
    end: new Date('2027-03-31'),
    pxPerDay: 20,
    showQuarters: true, // Display quarter header row (default: false)
    quarterStartMonth: 4, // April fiscal year start (FY2026 Q1–Q4)
    quarterTextAlign: 'center', // 'left' | 'center' | 'right'
    // quarterFormat: (q, fy) => `FY${fy} Q${q}`, // Custom label formatter
  },
}
```

#### Viewport Edge Auto-Scroll & Automatic Calendar Range Extension (`autoScrollOnDrag` / `autoExtend`)

Dragging a task bar, resize handle, or dependency connector near viewport edges automatically scrolls the chart (`autoScrollOnDrag: true`). Enabling `autoExtend` automatically expands `calendar.start` / `calendar.end` when tasks are dragged or edited near/beyond timeline boundaries.

```javascript
const option = {
  calendar: {
    start: new Date('2026-04-01'),
    end: new Date('2026-04-30'),
    pxPerDay: 40,
    virtualScrollX: true, // Horizontal (X-axis) virtual scrolling (default: true)
    autoScrollOnDrag: true, // Auto-scroll viewport at edges during drag (default: true)
    autoExtend: {
      enabled: true,
      extendDays: 7, // Days added per extension in day/week mode (default: 7)
      extendMonths: 1, // Months added per extension in monthly mode (default: 1)
      edgeThresholdPx: 40, // Edge proximity threshold in px (default: 40)
    },
  },
}

// Listen to automatic calendar range extensions
chart.addEventListener('calendar-range-change', (e) => {
  const { start, end, previousStart, previousEnd, direction } = e.detail
  console.log(`Calendar range extended (${direction}):`, start, 'to', end)
})
```

### Touch Device (Tablet & Mobile) Optimization (`option.touch`)

On touch screens, Moguchart automatically distinguishes between normal 1-finger swipe scrolling and long-press task bar dragging, and supports smooth 2-finger pinch-in / pinch-out zooming anchored at the midpoint between fingers.

```javascript
const option = {
  zoom: { enabled: true },
  touch: {
    enabled: true, // Enable touch optimizations (default: true)
    longPressDelay: 250, // Long-press delay (ms) before starting task drag (default: 250)
    moveSlop: 8, // Movement threshold (px) to treat as scroll before long-press (default: 8)
    pinchZoom: true, // Enable 2-finger pinch-to-zoom (defaults to zoom.enabled)
    hapticFeedback: false, // Trigger navigator.vibrate feedback on long-press (default: false)
  },
}
```

### Font Scaling (`fontScale`)

Use the `fontScale` option (or the CSS custom property `--moguchart-font-scale`) to scale all text font sizes throughout the Gantt chart uniformly.

This is ideal for synchronizing font sizes when adjusting overall chart zoom or resolution, or for creating compact high-density views.

```javascript
const option = {
  // Scale font sizes down to 80%
  fontScale: 0.8,
  // ...
}
```

You can also control it via CSS custom properties:

```css
gantt-chart {
  --moguchart-font-scale: 0.85;
}
```

Font scaling is automatically applied to calendar headers (year/month, weeks, days, hours, badges), row headers, WBS code badges, tree toggle icons, task bar labels, progress labels, markers, tooltips, and drag info overlays.

### Dependency Line Settings & Auto-Scheduling

Configure task dependency curves, interactive operations, and topological cascade auto-scheduling with the `dependency` option:

- `lineStyle`: `'orthogonal'` (rounded segmented lines, default) or `'curve'` (Bezier curves).
- `showArrows`: Toggle directional arrow heads (default: `true`).
- `arrowSize`: Arrow dimensions in pixels (default: `8`).
- `showConnectors`: Control whether circular connection handles appear on hover (default: `true`).
- `showCriticalPath`: Automatically detect the longest chain (critical path) and highlight connected tasks and lines.
- `creatable`: Allow creating links via connector drag (default: `true`). Dragging between left/right connectors automatically infers `'FS' | 'SS' | 'FF' | 'SF'`.
- `deletable`: Allow deleting links via keyboard or button (default: `true`).
- `showDeleteButton`: Display "×" delete button on selected link (default: `true`).
- `autoSchedule`: Automatically cascade date changes to successor tasks when a predecessor task is moved, resized, or edited (default: `false`). Working-day skipping and duration/lag preservation follow `option.calendar.calendarMode`, `option.calendar.nonWorkingDays`, and `option.calendar.isHoliday`.
- `scheduleMode`: `'push-only'` (default: shifts successors forward only when constraints are violated) or `'strict'` (always shifts successors in lockstep with predecessor dates and lag).
- `respectMovable`: Exclude tasks with `movable: 'none' | 'y'` from automatic cascade movement (default: `true`).

Each item in `task.dependencies` can be a simple task ID string (`'task-1'`, treated as `FS` with `0` lag) or a `GanttDependencyLink` object (`{ taskId: 'task-1', type: 'FS' | 'SS' | 'FF' | 'SF', lag: 1440 }`, where `lag` is in minutes).

Lines can be clicked, double-clicked, or right-clicked (`dependency-click`), selected (`dependency-select`), and deleted by clicking the "×" button or pressing `Delete` / `Backspace`.

```javascript
const rows = [
  {
    id: 'row-1',
    name: 'Backend API',
    tasks: [
      { id: 't-1', name: 'Schema Design', start: new Date('2026-04-01'), end: new Date('2026-04-05') },
      {
        id: 't-2',
        name: 'API Implementation',
        start: new Date('2026-04-06'),
        end: new Date('2026-04-12'),
        // Supports string taskId or GanttDependencyLink ({ taskId, type: 'FS' | 'SS' | 'FF' | 'SF', lag })
        dependencies: [{ taskId: 't-1', type: 'FS', lag: 1440 }], // +1 day (1440 min) lag
      },
    ],
  },
]

const option = {
  calendar: {
    start: new Date('2026-04-01'),
    end: new Date('2026-04-30'),
    pxPerDay: 40,
    calendarMode: 'weekends-holidays', // 'calendar' (default) | 'weekends' | 'weekends-holidays'
    // nonWorkingDays: [0, 6], // Non-working weekdays (default: [0, 6])
    // isHoliday: (date) => false, // Optional holiday checker (boolean or { name, color })
  },
  dependency: {
    lineStyle: 'orthogonal',
    cornerRadius: 8,
    showArrows: true,
    arrowSize: 10,
    showConnectors: true,
    showCriticalPath: true,
    creatable: true,
    deletable: true,
    showDeleteButton: true,
    enableEditPopover: true, // Built-in dependency edit popover on double-click or edit button (default: true)
    showEditButton: true, // Show edit (pencil) button on selected line (default: enableEditPopover !== false)
    editPopoverTrigger: 'dblclick', // 'dblclick' (default) | 'click'
    autoSchedule: true, // Enable topological cascade auto-scheduling
    scheduleMode: 'push-only', // 'push-only' | 'strict'
    respectMovable: true,
  },
  // ...
}

// Programmatically recalculate and cascade all dependencies
const updatedTaskIds = chart.autoSchedule()

// Dependency selection, edit, update, and deletion events
chart.addEventListener('dependency-select', (e) => {
  console.log('Selected dependency:', e.detail.selected)
})
chart.addEventListener('dependency-edit', (e) => {
  console.log('Edit dependency triggered:', e.detail.sourceTaskId, '->', e.detail.targetTaskId)
  // Call e.preventDefault() (or set enableEditPopover: false) to open your own custom dialog
})
chart.addEventListener('dependency-update', (e) => {
  console.log('Updated dependency:', e.detail.previousDependency, '->', e.detail.dependency)
})
chart.addEventListener('dependency-delete', (e) => {
  console.log('Deleted dependency:', e.detail.sourceTaskId, '->', e.detail.targetTaskId)
})

// Programmatically update dependency type or lag (with Undo/Redo & auto-schedule support)
chart.updateDependency('t-1', 't-2', { type: 'SS', lagDays: 2 })
```

### Interactive Timeline Task Creation (`option.taskCreation`)

Enable `option.taskCreation` to let users create new tasks directly on empty timeline areas via `Alt(Option) + Drag` (with live ghost preview and grid snapping) or double-click, integrated with Undo/Redo (`'task-create'`) and `beforeTaskCreate` / `afterTaskCreate` plugin hooks.

```javascript
const option = {
  taskCreation: {
    enabled: true,
    trigger: 'alt-drag-or-dblclick', // 'alt-drag-or-dblclick' (default) | 'alt-drag' | 'dblclick' | 'drag'
    defaultTaskName: 'New Task',
    defaultBarColor: '#3b82f6',
    allowOnSummaryRow: false,
    // Optional factory to customize initial task fields/ID
    createTask: ({ row, start, end }) => ({
      id: `task-${Date.now()}`,
      name: `${row.name} Task`,
      progress: 0,
    }),
  },
}

chart.addEventListener('task-create', (e) => {
  const { task, rowId, source } = e.detail
  console.log(`Created task in row ${rowId} (${source}):`, task)
})
```

### Task Progress Management

Visualize and interactively edit progress on task bars by specifying `progress` (`0` to `100`). Set `editable: true` to enable dragging the progress adjustment handle on the task bar. When `showLabel: true` is enabled, summary tasks also display their aggregated progress labels automatically.

```javascript
import {
  clampProgress,
  calculateRowProgress,
  calculateWeightedRowProgress,
  calculateProjectProgress,
} from '@mogura/moguchart-core'

const option = {
  progress: {
    enabled: true,
    editable: true, // Allow interactive handle dragging
    color: '#3b82f6', // Progress bar color for normal tasks
    summaryColor: 'rgba(255, 255, 255, 0.35)', // Progress bar color for summary tasks
    showLabel: true, // Display progress text (e.g. "50%")
    showSummaryLabel: true, // Show progress label on summary tasks (default: true)
    labelPosition: 'inside', // 'inside' | 'right' | 'left' | 'center'
    snapStep: 5, // Snap in 5% increments
    indicatorPosition: 'full', // 'full' | 'bottom' | 'top'
  },
}

// Progress change event listener
chart.addEventListener('task-progress-change', (e) => {
  const { task, progress, originalProgress, cancelled } = e.detail
  console.log(`Task ${task.id}: ${originalProgress}% -> ${progress}%`)
})

// Progress calculation helper functions
const rowSimpleAvg = calculateRowProgress(row)
const rowWeightedAvg = calculateWeightedRowProgress(row)
const projectWeightedAvg = calculateProjectProgress(rows)
```

### Marquee Range Selection (Rubberband Selection)

Click and drag on empty calendar background space to select multiple task bars enclosed or intersected by the selection rectangle.
Hold `Shift`, `Ctrl`, or `Cmd` while dragging to accumulate selections additively.

```javascript
const option = {
  selection: {
    marquee: true, // Enable marquee selection (default: true)
    borderColor: '#3b82f6', // Selection border color
    backgroundColor: 'rgba(59, 130, 246, 0.15)', // Box fill color
  },
}

// Selection change event listener
chart.addEventListener('bar-selection-change', (e) => {
  console.log('Selected task IDs:', e.detail.selectedIds)
})
```

### Overview Minimap

Display a floating bird's-eye preview window that renders the entire project's tasks, milestones, and current viewport finder.
The minimap supports drag-panning, edge-resizing, opacity adjustment, and collapsing.

```javascript
const option = {
  minimap: {
    enabled: true,
    width: 240,
    preserveAspectRatio: true,
    resizable: true,
    collapsible: true,
    collapsed: false,
    opacity: 0.85,
    position: { right: 16, bottom: 16 }, // Anchor offset from bottom-right (px)
  },
}

// Minimap interaction events
chart.addEventListener('minimap-move', (e) => console.log('Position:', e.detail.position))
chart.addEventListener('minimap-resize', (e) => console.log('Size:', e.detail.width, e.detail.height))
chart.addEventListener('minimap-collapse', (e) => console.log('Collapsed:', e.detail.collapsed))
```

### Internationalization (i18n) & Locales

moguchart-core comes with built-in Japanese (`jaLocale`, default) and English (`enLocale`) support. You can also define custom locales implementing the `MoguchartLocale` interface.

```javascript
import { enLocale } from '@mogura/moguchart-core'

const option = {
  locale: enLocale,
  // ...
}
```

Custom locale implementation example:

```typescript
import type { MoguchartLocale } from '@mogura/moguchart-core'

const frLocale: MoguchartLocale = {
  monthFormat: 'MMM YYYY',
  monthRowFormat: 'MMM',
  dateFormat: (d) => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`,
  timeUnitDateFormat: (d) =>
    `${d.getDate()} ${['jan', 'fév', 'mar', 'avr', 'mai', 'jun', 'jul', 'aoû', 'sep', 'oct', 'nov', 'déc'][d.getMonth()]} ${d.getFullYear()}`,
  dateTimeFormat: (d) => {
    const date = `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
    const h = d.getHours()
    const m = d.getMinutes()
    if (h === 0 && m === 0) return date
    return `${date} ${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
  },
  yearMonthFormat: (d) => `${d.getFullYear()}/${d.getMonth() + 1}`,
  duration: {
    days: (n) => `${n} jour${n > 1 ? 's' : ''}`,
    hours: (n) => `${n} heure${n > 1 ? 's' : ''}`,
    minutes: (n) => `${n} minute${n > 1 ? 's' : ''}`,
    zero: '0 minute',
  },
  tooltip: {
    duration: (d) => `Durée: ${d} jour${d > 1 ? 's' : ''}`,
    progress: (p) => `Progression: ${p}%`,
  },
  dragOverlay: {
    noTitle: 'Sans titre',
    moveTo: (name) => `Déplacer vers: ${name}`,
    movingTasks: (c) => `Déplacement de ${c} tâche${c > 1 ? 's' : ''}`,
  },
}
```

### WBS (Hierarchical Tree, Collapse / Expand & Summary Tasks)

By specifying `parentId` on rows, you can build an unlimited hierarchical structure (e.g. Project > Phase > Task).
Parent rows automatically display expand/collapse toggle buttons (▼/▶) and render summary task bars (bracket style) calculated from child tasks. If a parent row also contains its own tasks, both summary and normal tasks are rendered together (summary task on the top lane, normal tasks below).

```javascript
const rows = [
  {
    id: 'project-1',
    name: 'Project Alpha',
    parentId: null,
    tasks: [], // autoSummary: true will aggregate from child tasks
  },
  {
    id: 'task-1-1',
    name: 'Requirements',
    parentId: 'project-1',
    tasks: [
      {
        id: 't-1',
        name: 'Interviews',
        start: new Date('2025-04-01'),
        end: new Date('2025-04-10'),
        progress: 100,
      },
    ],
  },
  {
    id: 'task-1-2',
    name: 'Architecture',
    parentId: 'project-1',
    tasks: [
      {
        id: 't-2',
        name: 'Design Spec',
        start: new Date('2025-04-11'),
        end: new Date('2025-04-25'),
        dependencies: ['t-1'],
        progress: 50,
      },
    ],
  },
]

const option = {
  tree: {
    enabled: true, // Enable tree view (default: true)
    indentWidth: 16, // Indent width per level in px (default: 16)
    showToggleIcon: true, // Show expand/collapse toggle icon (default: true)
    showWbsCode: true, // Display WBS numbering like "1", "1.1"
    autoSummary: true, // Automatically calculate dates & progress from child tasks
    summaryColor: '#334155', // Default summary task bar color (can be overridden by row.summaryColor)
  },
}

// Row collapse/expand toggle event
chart.addEventListener('row-toggle-collapse', (e) => {
  const { rowId, collapsed } = e.detail
  console.log(`Row ${rowId} was ${collapsed ? 'collapsed' : 'expanded'}`)
})
```

### Baseline & Variance Tracking (Plan vs. Actual Comparison)

Configure baseline schedules on tasks (`task.baseline`) to compare planned dates and progress against actual performance side-by-side.
The layout seamlessly adapts without altering overall row heights or impacting virtual scrolling performance.

```javascript
import { calculateTaskDelay, calculateProjectBaselineSummary } from '@mogura/moguchart-core'

const rows = [
  {
    id: 'row-1',
    name: 'Feature Engineering',
    tasks: [
      {
        id: 'task-1',
        name: 'UI Implementation',
        start: new Date('2026-04-01'),
        end: new Date('2026-04-14'), // Actual: extended to April 14
        progress: 80,
        baseline: {
          start: new Date('2026-04-01'),
          end: new Date('2026-04-10'), // Planned: scheduled for April 10 (4 days delay)
          progress: 100,
        },
      },
    ],
  },
]

const option = {
  baseline: {
    enabled: true, // Enable baseline rendering (default: false)
    position: 'bottom', // 'bottom' (split below) | 'top' (above) | 'overlay' (layered behind)
    highlightDelay: true, // Highlight tasks where actual end exceeds baseline end (default: true)
    delayColor: '#ef4444', // Highlight color for delayed tasks
    showTooltip: true, // Show baseline dates and delay variance in tooltips (default: true)
    autoSummary: true, // Automatically aggregate child baselines in WBS parent summary rows (default: true)
  },
}

// Calculate delay or early completion for an individual task
delayInfo = calculateTaskDelay(rows[0].tasks[0])
console.log(`Is delayed: ${delayInfo.isDelayed}, Delay in days: ${delayInfo.delayDays}`)

// Aggregate project-wide baseline statistics
const summary = calculateProjectBaselineSummary(rows)
console.log(`Total: ${summary.totalBaselineTasks}, Delayed: ${summary.delayedTasksCount}, Max delay: ${summary.maxDelayDays} days`)
```

### Task Deadlines & Scheduling Constraints (`deadline` / `constraintType`)

Set `task.deadline` to render due-date markers and dashed connectors on the timeline, automatically highlighting overdue tasks (`task.end > task.deadline`) with overdue day badges (`+Xd`). Deadline markers can also be dragged interactively on the timeline (`task-deadline-change` event & Undo/Redo support), and tasks support scheduling constraints (`SNET`: Start No Earlier Than / `FNLT`: Finish No Later Than) integrated with auto-scheduling.

```javascript
const rows = [
  {
    id: 'row-1',
    name: 'API Implementation',
    tasks: [
      {
        id: 'task-1',
        name: 'Auth Endpoint Development',
        start: new Date('2026-04-05'),
        end: new Date('2026-04-12'),
        deadline: new Date('2026-04-10'), // Due date (highlighted as 2 days overdue)
        constraintType: 'SNET', // 'SNET' (Start No Earlier Than) | 'FNLT' (Finish No Later Than)
        constraintDate: new Date('2026-04-03'),
      },
    ],
  },
]

const option = {
  deadline: {
    enabled: true, // Enable deadline markers (default: true)
    color: '#f59e0b', // Normal deadline marker color
    overdueColor: '#ef4444', // Overdue highlight color
    highlightOverdue: true, // Highlight overdue tasks (default: true)
    showConnector: true, // Show dashed connector between task bar and marker (default: true)
    showOverdueBadge: true, // Show overdue badge (+Xd) (default: true)
    showTooltip: true, // Display deadline & overdue/remaining days in tooltips (default: true)
    editable: true, // Allow dragging deadline markers on the timeline (default: true)
  },
  constraint: {
    enabled: true, // Enable SNET / FNLT constraint integration & tooltip display (default: true)
    showDragGuide: true, // Show out-of-bounds diagonal shade & boundary guide during drag/resize (default: true)
    clampOnDrop: true, // Automatically clamp dates to constraint boundaries on drop & Shift+Arrow move (default: true)
    showTooltip: true, // Display constraint type and date in tooltips (default: true)
  },
}

// Listen to interactive deadline drag changes
chart.addEventListener('task-deadline-change', (e) => {
  const { task, deadline, originalDeadline } = e.detail
  console.log(`Task ${task.name} deadline changed:`, originalDeadline, '->', deadline)
})
```

### Timeline Time Ranges (`calendar.timeRanges`)

Highlight date spans across the full timeline height—such as sprints, integration test windows, or release freezes—with customizable colors, dashed/solid borders, hatched or built-in SVG patterns, sticky header/body labels, minimap rendering, and interactive click events.

```javascript
const option = {
  calendar: {
    start: new Date('2026-04-01'),
    end: new Date('2026-04-30'),
    pxPerDay: 40,
    timeRanges: [
      {
        id: 'sprint-1',
        name: 'Sprint 1',
        start: new Date('2026-04-01'),
        end: new Date('2026-04-11'),
        color: 'rgba(59, 130, 246, 0.08)',
        borderColor: 'rgba(59, 130, 246, 0.45)',
        interactive: true,
      },
      {
        id: 'freeze',
        name: 'Release Freeze',
        start: new Date('2026-04-25'),
        end: new Date('2026-04-30'),
        color: 'rgba(239, 68, 68, 0.1)',
        borderColor: '#ef4444',
        pattern: 'hatched',
        labelPosition: 'both', // 'header' (default) | 'body-top' | 'both' | 'none'
        interactive: true,
      },
    ],
  },
}

chart.addEventListener('time-range-click', (e) => {
  console.log('Clicked time range:', e.detail.timeRange.name)
})
```

### Progress Line (Inazuma Line / `option.progressLine`)

Plot a zigzag progress line anchored at a base date (defaults to `currentTime`) to visualize behind-schedule (bending left) and ahead-of-schedule (bending right) tasks across the entire chart. Supports working-day progress points, WBS collapsed parent aggregation, multiple comparison series (`lines`), vertical virtual scrolling, minimap overlay, and `getProgressLineReport()`.

```javascript
const option = {
  progressLine: {
    enabled: true,
    baseDate: new Date('2026-04-15'),
    colorByStatus: true, // Color nodes red when behind, green when ahead
    showBaseLine: true, // Show vertical dashed reference line at baseDate
    useWorkingDays: true, // Follow calendarMode working-day rules
    // Optional: compare multiple dates simultaneously
    // lines: [
    //   { id: 'last-week', label: 'Last Week', baseDate: new Date('2026-04-08'), strokeDasharray: '4 4', color: '#94a3b8' },
    //   { id: 'this-week', label: 'This Week', baseDate: new Date('2026-04-15'), color: '#ef4444' },
    // ],
  },
}

const report = chart.getProgressLineReport()
console.log('Behind tasks:', report?.summary.behindCount, 'Max delay:', report?.summary.maxDelayDays)
```

### Schedule Float / Slack (`option.float` & `'totalFloat'` / `'freeFloat'` Grid Columns)

Run a full CPM forward & backward pass to compute **Total Float** and **Free Float** (supporting `FS`/`SS`/`FF`/`SF` dependencies, lag, working-day calendars, `SNET`/`FNLT` constraints, deadlines, and negative float). Render float bars right after task bars and display numeric values in built-in `'totalFloat'` / `'freeFloat'` grid columns and tooltips.

```javascript
const option = {
  float: {
    enabled: true,
    mode: 'both', // 'total' (default) | 'free' | 'both'
    showLabel: true, // Show '+3d' / '-2d' badges
    showTooltip: true, // Include Total/Free float in task tooltips
    respectConstraints: true, // Include SNET/FNLT constraints (default: true)
    respectDeadlines: false, // Optionally cap Late Finish at task.deadline
  },
  grid: {
    enabled: true,
    columns: [
      { id: 'wbs' },
      { id: 'name' },
      { id: 'totalFloat' },
      { id: 'freeFloat' },
    ],
  },
}

const floatResult = chart.getTaskFloats()
const taskFloat = chart.getTaskFloat('task-1')
console.log(taskFloat?.totalFloatDays, taskFloat?.freeFloatDays)
```

### Multi-Column Data Grid (WBS Table & Inline Editing)

Display the row header area as an interactive multi-column data table. Configure built-in WBS hierarchy codes, task names, dates, durations, working days, progress, deadlines (`deadline`), and custom columns. Set `editable: true` to enable inline cell editing via double-click, single-click, or pressing `Enter` / `F2` on a selected cell (editable cells receive `.grid-cell-editable`, while read-only cells such as summary/multi-task aggregated cells and the `wbs` column receive `.grid-cell-readonly` for visual distinction; single-task date, duration, and progress cells also automatically respect `task.movable`, `task.resizable`, and `task.progressResizable`).

Spreadsheet-style grid interactions include:
- **Continuous Cell Navigation**: Press `Tab` / `Shift+Tab` (right/left with row wrapping) or `Enter` / `Shift+Enter` (down/up in the same column) while editing to commit and move across editable cells automatically skipping read-only cells.
- **Column Reordering & Hierarchical Sorting**: Reorder columns via drag & drop on headers (`reorderable: true`), and click column headers to sort sibling rows ascending/descending while preserving WBS tree hierarchy (`sortable: true`).
- **Sticky Summary Footer Row**: Display an aggregated footer row at the bottom of the grid showing total tasks, date span, total duration/working days, average progress, and max deadline (`showFooter: true`).
- **Cell Range Selection & TSV Copy-Paste**: Select rectangular cell ranges via click, drag, or `Shift + Arrow`, and copy/paste TSV data seamlessly with Excel or Google Sheets via `Ctrl/Cmd+C` / `Ctrl/Cmd+V` (with batch Undo/Redo support).

Depending on the active view mode, `startDate`, `endDate`, and `deadline` column titles, display formats, and editor types automatically adapt (`Start Month` / `End Month` in monthly mode; `Start Date/Time` / `End Date/Time` in hourly mode). When used together with `customRendering.cornerContent`, the top-left corner renders in a 2-tier layout with `cornerContent` in the upper row and grid column headers in the lower row.

```javascript
const option = {
  // Data Grid configuration
  grid: {
    enabled: true, // Enable grid mode (default: true if columns is defined)
    width: 780, // Total initial width of grid area (px)
    splitterResizable: true, // Allow resizing grid area width via splitter (default: true)
    reorderable: true, // Allow drag-and-drop column reordering (default: true)
    sortable: true, // Allow hierarchical column sorting on header click (default: true)
    showFooter: true, // Display sticky summary footer row at bottom (default: false)
    cellSelection: true, // Enable cell range selection and TSV copy/paste (default: true)
    showBorders: true, // Display cell borders (default: true)
    editable: true, // Enable inline cell editing (default: false)
    editTrigger: 'dblclick', // Trigger to start editing ('dblclick' | 'click', default: 'dblclick')
    columns: [
      { id: 'wbs', width: 60, pinned: 'left', reorderable: false }, // WBS code (pinned: 'left' keeps column frozen on horizontal scroll)
      { id: 'name', width: 220, pinned: 'left' }, // Task name (pinned left, includes tree indent, collapse toggle, and text editing)
      { id: 'startDate', width: 125 }, // Start date (adapts to date/month/datetime editor)
      { id: 'endDate', width: 125 }, // End date (adapts to date/month/datetime editor)
      { id: 'duration', width: 80 }, // Duration in calendar days (numeric editor)
      { id: 'workingDays', width: 80 }, // Working days excluding non-working days & holidays (numeric editor)
      { id: 'progress', width: 70 }, // Progress (0–100% numeric editor)
      { id: 'deadline', width: 125 }, // Deadline (overdue highlight & date editor)
      {
        id: 'assignee',
        title: 'Assignee',
        width: 100,
        field: 'assignee', // binds to row.assignee for reading & writing
        editor: 'select', // 'text' | 'number' | 'date' | 'datetime' | 'month' | 'select' or custom function
        editorOptions: [
          { label: 'Alice', value: 'Alice' },
          { label: 'Bob', value: 'Bob' },
          { label: 'Charlie', value: 'Charlie' },
        ],
        renderCell: (value) => {
          // Custom DOM element rendering
          const badge = document.createElement('span')
          badge.className = 'badge'
          badge.textContent = value || 'Unassigned'
          return badge
        },
      },
    ],
  },
}

// Listen to inline cell edit commit events
chart.addEventListener('cell-edit', (event) => {
  const { rowId, columnId, oldValue, newValue, row, rows } = event.detail
  console.log(`Row ${rowId} column ${columnId} updated:`, oldValue, '->', newValue)
})

// Listen to column resize events
chart.addEventListener('column-resize', (event) => {
  const { columnId, width, previousWidth, isFinal } = event.detail
  if (isFinal) {
    console.log(`Column ${columnId} resized to ${width}px`)
  }
})

// Listen to column reorder events
chart.addEventListener('column-reorder', (event) => {
  const { columnId, targetColumnId, position, columnIds } = event.detail
  console.log(`Column ${columnId} moved ${position} of ${targetColumnId}:`, columnIds)
})

// Programmatic cell editing, sorting, range selection & TSV copy-paste
chart.startCellEdit('row-1', 'name') // Start editing
chart.navigateCellEdit('row-1', 'name', 'next') // Move to adjacent editable cell ('next' | 'prev' | 'down' | 'up')
chart.commitCellEdit('Updated Task Name', 'down') // Commit edit and move to next row in same column
chart.cancelCellEdit() // Cancel edit
chart.sortByColumn('startDate', 'asc') // Sort by column ('asc' | 'desc' | null)
chart.selectGridCells({ start: { rowId: 'row-1', columnId: 'name' }, end: { rowId: 'row-2', columnId: 'endDate' } })
const tsv = chart.copySelectedCellsToTsv() // Copy selected range as TSV string
chart.pasteTsvToCells(tsv, 'row-3', 'name') // Batch paste TSV starting at target cell
```

### WBS-Aware Filtering & Search (`option.filter` / `setFilter`)

Filter rows and tasks by keyword, status, task kind, date range, or custom predicate via `option.filter` or `chart.setFilter()` while automatically preserving WBS parent-child hierarchy.

```javascript
// Apply filter declaratively or imperatively
const result = chart.setFilter({
  query: 'API', // Case-insensitive match across row/task names, WBS codes, and grid columns
  status: 'overdue', // 'all' | 'incomplete' | 'completed' | 'overdue' | 'inProgress'
  mode: 'hide', // 'hide' (preserve ancestors & hide non-matches) | 'dim' (dim non-matches)
  autoExpandMatches: true, // Auto-expand collapsed parents that contain matched descendants
})
console.log(`Matched: ${result.matchedRowCount} / ${result.totalRowCount} rows`)

// Clear active filter
chart.clearFilter()

// Listen to filter state changes
chart.addEventListener('filter-change', (e) => {
  console.log('Filter changed:', e.detail.filter, e.detail.result)
})
```

### Public Methods

#### selectTask

Selects a task by ID and automatically scrolls the chart to bring it into view.

```javascript
const chart = document.querySelector('gantt-chart')
const found = chart.selectTask('task-1')
```

#### hitTest

Determines the row ID and calendar date corresponding to a given screen coordinate (e.g. from mouse events).

```javascript
document.addEventListener('mousemove', (e) => {
  const result = chart.hitTest(e.clientX, e.clientY)
  if (result) {
    console.log(`Row: ${result.rowId}, Date: ${result.date}`)
  }
})
```

#### scrollToTask

Smoothly scrolls the Gantt chart container so that the specified task comes into view (centered vertically, with row header width and an extra 40px margin applied horizontally).

```javascript
chart.scrollToTask('task-1')
```

#### scrollToPosition / resetScroll

Scrolls to specific coordinates or resets scroll back to origin.

```javascript
// Smooth scroll to position
chart.scrollToPosition({ left: 400, top: 200, behavior: 'smooth' })

// Reset scroll to top-left (0, 0)
chart.resetScroll()
```

#### Export Plugin (`@mogura/moguchart-plugin-export`)

Export the entire Gantt chart to a PNG image or PDF document. The export feature is packaged as a dedicated modular plugin (`@mogura/moguchart-plugin-export`) to keep the core bundle ultra-lightweight.

```bash
pnpm add @mogura/moguchart-plugin-export
```

```javascript
import '@mogura/moguchart-core'
import { exportPlugin } from '@mogura/moguchart-plugin-export'

// Register plugin to chart instance (chart.use or option.plugins)
chart.use(exportPlugin())

// Automatically download as PNG image
await chart.exportImage('png', {
  filename: 'gantt-chart',
  download: true,
  scale: 2,
})

// Retrieve or download as PDF
const pdfBlob = await chart.exportImage('pdf', {
  filename: 'gantt-chart',
  download: true,
})
```

You can also dynamically load the plugin on-demand (e.g. only when clicking the export button):

```javascript
const { exportChart } = await import('@mogura/moguchart-plugin-export')
await exportChart(chart, 'png', { download: true })
```

#### Excel Export Plugin (`@mogura/moguchart-plugin-excel`)

Export your Gantt chart data into beautifully styled Excel (`.xlsx`) files completely in the browser. Supports an interactive timeline view with colored task cells (visual Gantt) and multi-language support (English, Japanese, Simplified Chinese, or custom locales).

```bash
pnpm add @mogura/moguchart-plugin-excel
```

```javascript
import '@mogura/moguchart-core'
import { excelPlugin } from '@mogura/moguchart-plugin-excel'

// Register plugin with the chart
chart.use(excelPlugin({
  defaultFilename: 'project-schedule.xlsx',
  themeColor: '#3B82F6',
}))

// Export with visual timeline (auto-downloads in browser)
await chart.exportExcel()

// Export in English
await chart.exportExcel({
  locale: 'en',
  filename: 'project-schedule.xlsx',
})
```

Or dynamically import and run as a standalone function:

```javascript
const { exportExcel } = await import('@mogura/moguchart-plugin-excel')
await exportExcel(chart, { filename: 'schedule.xlsx', locale: 'en' })
```

#### Zoom Operations (`zoomIn`, `zoomOut`, `zoomToPercent`, `zoomToScale`, `zoomToFit`, `resetZoom`)

Enable zoom via `option.zoom` (wheel zoom with Ctrl / Cmd key, keyboard shortcuts `Ctrl/Cmd + + / - / 0`) and control zoom level programmatically:

```javascript
const option = {
  zoom: {
    enabled: true, // Enable zoom features (default: false)
    minPercent: 50, // Minimum zoom percentage (default: 50)
    maxPercent: 200, // Maximum zoom percentage (default: 200)
    initialPercent: 100, // Initial zoom percentage (default: 100)
    shortcuts: true, // Enable keyboard shortcuts (default: true)
    scaleElements: {
      calendar: true,
      rowHeader: true,
      barHeight: true,
      fontScale: true,
    },
    // Optional: seamlessly transition across Month ⇄ Week ⇄ Day ⇄ Hour scales during continuous zoom
    semanticScale: {
      enabled: true,
      scales: ['month', 'week', 'day', 'hour'],
      autoSnapDuration: true,
    },
  },
}

// Programmatic zoom control
chart.zoomIn() // Zoom in by one step (Chrome-compliant preset)
chart.zoomOut() // Zoom out by one step
chart.zoomToPercent(125) // Zoom to 125%
chart.zoomToScale(1.5) // Zoom to 1.5x
chart.zoomToFit() // Auto-fit all tasks into the visible container width
chart.resetZoom() // Reset to 100% (default scale)

// Listen to zoom level changes
chart.addEventListener('zoom-change', (e) => {
  console.log('Zoom changed:', e.detail.zoomPercent + '%', 'scale:', e.detail.zoomScale)
})
```

#### Operation History / Undo & Redo (`undo`, `redo`, `clearHistory`)

User actions (task moving, resizing, progress editing, deleting, row reordering, dependency creation and deletion) are automatically recorded. You can undo and redo them programmatically or via keyboard shortcuts (`Ctrl+Z` / `Ctrl+Y` / `Cmd+Shift+Z`).

```javascript
const option = {
  history: {
    enabled: true, // Enable history tracking (default: true)
    maxDepth: 50, // Maximum history steps to retain (default: 50)
    keyboard: true, // Enable undo/redo keyboard shortcuts (default: true)
  },
}

// Perform Undo / Redo
if (chart.canUndo) {
  await chart.undo()
}
if (chart.canRedo) {
  await chart.redo()
}

// Clear history
chart.clearHistory()

// Listen to history state changes
chart.addEventListener('history-change', (e) => {
  undoBtn.disabled = !e.detail.canUndo
  redoBtn.disabled = !e.detail.canRedo
})
```

#### Dependency Deletion & Auto-Scheduling (`triggerDependencyDelete`, `autoSchedule`)

Programmatically remove a dependency connection between two tasks or execute topological cascade auto-scheduling:

```javascript
chart.triggerDependencyDelete('task-1', 'task-2')

// Recalculate downstream schedules (returns array of updated task IDs)
const updatedIds = chart.autoSchedule()
const cascadedFromTask1 = chart.autoSchedule(['task-1'], { mode: 'strict' })
```

#### WBS & Collapse Operations (`toggleRowCollapse`, `collapseAll`, `expandAll`)

```javascript
// Toggle collapse state for a specific row
chart.toggleRowCollapse('row-1') // Toggle
chart.toggleRowCollapse('row-1', true) // Collapse
chart.toggleRowCollapse('row-1', false) // Expand

// Batch operations
chart.collapseAll() // Collapse all parent rows with children
chart.expandAll() // Expand all rows
```

#### getRowPositions

Returns layout metrics (`top`, `height`, `bottom`) for all rows within the virtual container.

```javascript
const rowPositions = chart.getRowPositions()
console.log('Row positions:', rowPositions)
```

### Utility Functions

`@mogura/moguchart-core` exports various helper utilities for hierarchical WBS calculations, critical path detection, progress aggregations, baseline variance, and multi-column grid operations:

```typescript
import {
  // WBS & Tree calculations
  computeRowLevels,
  computeRowWbsCodes,
  computeChildRowIds,
  computeVisibleTreeRows,
  computeSummaryTask,
  canDropRow,
  // Critical path computation
  computeCriticalPath,
  // Auto-scheduling, working-day, holiday & dependency helpers
  propagateAutoSchedule,
  computeRequiredStartMs,
  createNonWorkingDayChecker,
  createCustomHolidayResolver,
  resolveHolidayMeta,
  parseLocalDateToStartOfDayMs,
  countWorkingDays,
  addWorkingDays,
  computeWorkingDurationMs,
  snapToWorkingStartMs,
  addWorkingTimeMs,
  getDependencyTaskId,
  normalizeDependencyLink,
  endpointsToDependencyType,
  dependencyTypeToEndpoints,
  createDependencyEntry,
  hasDependencyTarget,
  removeDependencyTarget,
  // Milestone & task label helpers
  isMilestoneTask,
  estimateTaskLabelWidth,
  // Progress calculations
  clampProgress,
  calculateRowProgress,
  calculateWeightedRowProgress,
  calculateProjectProgress,
  // Baseline (plan vs actual) & deadline calculations
  calculateTaskDelay,
  calculateTaskDeadline,
  calculateProjectBaselineSummary,
  // Security & style sanitization helpers
  sanitizeCssValue,
  sanitizeInlineStyle,
  // Multi-Column Grid calculations, pinning, sorting, footer summary, TSV & inline editing helpers
  calculateRowSummaryDates,
  normalizeGridColumns,
  isGridColumnPinned,
  partitionGridColumns,
  reorderGridColumns,
  compareWbsCodes,
  compareGridRowValues,
  sortGridRowsHierarchically,
  calculateGridFooterSummary,
  getGridFooterCellValue,
  formatGridFooterCellValue,
  resolveGridCellRange,
  formatGridRangeToTsv,
  parseTsvString,
  getGridCellValue,
  formatGridCellValue,
  resolveColumnEditorType,
  isGridCellEditable,
  findAdjacentEditableCell,
  formatGridCellEditValue,
  applyGridCellEdit,
  // WBS-aware filtering, semantic zoom & timeline task creation helpers
  evaluateRowFilter,
  isFilterConfigActive,
  resolveSemanticZoomConfig,
  resolveSemanticScale,
  resolveTaskCreationConfig,
} from '@mogura/moguchart-core'

// 1. Calculate depth level for all rows
const levels = computeRowLevels(rows) // Map<string, number> (rowId -> level: 0, 1, 2...)
// 2. Generate WBS hierarchical numbering codes ("1", "1.1", "1.2", etc.)
const wbsCodes = computeRowWbsCodes(rows) // Map<string, string> (rowId -> wbsCode)
// 3. Get child / descendant row IDs for a row
const allDescendants = computeChildRowIds('project-1', rows, true) // Recursively get all descendants
const directChildren = computeChildRowIds('project-1', rows, false) // Direct children only
// 4. Extract rows currently visible based on collapse states
const visibleRows = computeVisibleTreeRows(rows)
// 5. Aggregate child tasks into a summary task
const summaryTask = computeSummaryTask(childTasks, 'project-1') // Min start, max end, weighted average progress
// 6. Safe D&D check to prevent circular parent-child nesting
const isDropAllowed = canDropRow('source-row-id', 'target-row-id', rows) // boolean
// 7. Find longest task dependency chains (critical path)
const criticalTaskIds = computeCriticalPath(allTasks) // Set<string>
// 8. Calculate earliest start, latest end, calendar days, duration (ms), and weighted progress across tasks in a row
const summaryDates = calculateRowSummaryDates(rows[0].tasks) // { start, end, durationDays, durationMs, progress }
```

### Keyboard Operations

When the Gantt chart element is focused, keyboard shortcuts allow fast navigation, task manipulation, undo/redo, and zooming:

| Key                    | Action                                      |
| :--------------------- | :------------------------------------------ |
| `←` `→`                | Move focus between tasks                    |
| `↑` `↓`                | Move focus to another row                   |
| `Enter` / `Space`      | Select the focused task                     |
| `Ctrl/Cmd + Enter`     | Toggle selection state (multi-select)       |
| `Shift + ←` `→`        | Move selected tasks backward / forward      |
| `Delete` / `Backspace` | Delete selected task or selected dependency |
| `Ctrl+Z` / `Cmd+Z`     | Undo last operation                        |
| `Ctrl+Y` / `Cmd+Shift+Z` | Redo last undone operation                |
| `Ctrl/Cmd + +`         | Zoom in                                     |
| `Ctrl/Cmd + -`         | Zoom out                                    |
| `Ctrl/Cmd + 0`         | Reset zoom to 100%                          |
| `Ctrl/Cmd + Wheel`     | Zoom in / Zoom out                          |
| `Escape`               | Clear current selection and focus           |

```javascript
const option = {
  keyboard: {
    enabled: true, // Default: true
    moveStep: 60, // Move distance per Shift+Arrow key press (minutes)
  },
  history: {
    keyboard: true, // Enable Undo/Redo shortcuts (default: true)
  },
  zoom: {
    shortcuts: true, // Enable Zoom shortcuts (default: true)
  },
}
```

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) ([日本語版: CHANGELOG.ja.md](./CHANGELOG.ja.md)) for release history and migration details.

## License

[MIT License](./LICENSE)
