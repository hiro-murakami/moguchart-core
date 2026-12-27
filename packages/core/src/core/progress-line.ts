import type {
  AutoScheduleCalendarMode,
  GanttChartOptionProgressLine,
  GanttHolidayChecker,
  GanttProgressLineSeries,
  GanttRow,
  GanttTask,
  ProgressLinePoint,
  ProgressLinePointStatus,
  ProgressLineReport,
} from './types.js'
import {
  addWorkingTimeMs,
  computeWorkingDurationMs,
  createNonWorkingDayChecker,
} from './auto-schedule.js'
import { clampProgress, dateToX, isMilestoneTask } from './utils.js'

const MS_PER_DAY = 1000 * 60 * 60 * 24
const ON_TRACK_EPSILON_MS = 60 * 1000 // 1分未満は予定通りとみなす
const FILTERED_OPACITY_RE = /opacity:\s*0(\.\d+)?/i

/**
 * 単一タスクの進捗点および基準日比差異の計算オプション
 */
export interface TaskProgressVarianceOptions {
  /** 稼働日計算モード（デフォルト: 'calendar'） */
  calendarMode?: AutoScheduleCalendarMode
  /** 祝日・休日判定関数 */
  isHoliday?: GanttHolidayChecker
  /** 非営業日とする曜日配列（デフォルト: [0, 6]） */
  nonWorkingDays?: number[]
  /** 進捗点計算に営業日設定を反映するか（デフォルト: true） */
  useWorkingDays?: boolean
  /** 基準日以降に終了する完了済みタスクを先行として屈曲させるか（デフォルト: true） */
  bendFutureCompleted?: boolean
  /** フィルタ非一致タスクをスキップするか（デフォルト: true） */
  skipFilteredOut?: boolean
}

/**
 * 単一タスクの進捗差異評価結果
 */
export interface TaskProgressVarianceResult {
  progressDate: Date
  varianceMs: number
  varianceDays: number
  varianceWorkingDays?: number
  status: ProgressLinePointStatus
  progress: number
  shouldBend: boolean
}

/**
 * イナズマ線計算用の行レイアウト入力（GanttChartElement.calculateLayout の各要素と互換）
 */
export interface ProgressLineRowLayout {
  top: number
  height: number
  laneResult: {
    tasksWithLanes: Array<GanttTask & { lane: number }>
    laneCount: number
  }
}

/**
 * イナズマ線計算用のカレンダー・描画コンテキスト
 */
export interface ProgressLineCalendarContext {
  calStart: Date
  pxPerDay: number
  pxPerMonth?: number
  barHeight: number
  barMargin: number
  calendarMode?: AutoScheduleCalendarMode
  isHoliday?: GanttHolidayChecker
  nonWorkingDays?: number[]
  currentTime?: Date
  collapsedRowIds?: ReadonlySet<string>
  rowsWithChildren?: ReadonlySet<string>
}

function toValidDateMs(input: Date | string | number | undefined | null): number | null {
  if (input === undefined || input === null) return null
  const ms = input instanceof Date ? input.getTime() : new Date(input).getTime()
  return Number.isNaN(ms) ? null : ms
}

function getStartOfDayMs(ms: number): number {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

function getStartOfNextDayMs(dayStartMs: number): number {
  const d = new Date(dayStartMs)
  d.setDate(d.getDate() + 1)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

function roundToOneDecimal(val: number): number {
  const rounded = Math.round(val * 10) / 10
  return Object.is(rounded, -0) ? 0 : rounded
}

function isTaskFilteredOut(task: GanttTask): boolean {
  return (
    (task as any)._isFilteredOut === true ||
    (typeof task.style === 'string' && FILTERED_OPACITY_RE.test(task.style))
  )
}

function computeSignedWorkingMs(
  fromMs: number,
  toMs: number,
  isNonWorkingDay: (dayStartMs: number) => boolean,
): number {
  if (fromMs === toMs) return 0
  const sign = toMs > fromMs ? 1 : -1
  const startMs = sign > 0 ? fromMs : toMs
  const endMs = sign > 0 ? toMs : fromMs

  let workingMs = 0
  let dayStart = getStartOfDayMs(startMs)
  let guard = 0

  while (dayStart < endMs && guard < 10000) {
    guard++
    const dayEnd = getStartOfNextDayMs(dayStart)
    if (!isNonWorkingDay(dayStart)) {
      const segStart = Math.max(startMs, dayStart)
      const segEnd = Math.min(endMs, dayEnd)
      if (segEnd > segStart) {
        workingMs += segEnd - segStart
      }
    }
    dayStart = dayEnd
  }

  return sign * workingMs
}

function resolveBaseDate(rawDate: Date | undefined, fallback: Date, alignToDayStart: boolean): Date {
  const ms = toValidDateMs(rawDate) ?? toValidDateMs(fallback) ?? Date.now()
  if (alignToDayStart) {
    return new Date(getStartOfDayMs(ms))
  }
  return new Date(ms)
}

/**
 * 単一タスクの進捗点（Progress Point）と基準日からの差異（遅延/先行日数）を計算する公開ユーティリティ
 */
export function calculateTaskProgressVariance(
  task: GanttTask,
  baseDate: Date,
  options: TaskProgressVarianceOptions = {},
  precomputedNonWorkingChecker?: ((dayStartMs: number) => boolean) | null,
): TaskProgressVarianceResult {
  const baseMs = toValidDateMs(baseDate) ?? Date.now()
  const progress = clampProgress(typeof task.progress === 'number' ? task.progress : 0)

  const skipResult: TaskProgressVarianceResult = {
    progressDate: new Date(baseMs),
    varianceMs: 0,
    varianceDays: 0,
    status: 'skipped',
    progress,
    shouldBend: false,
  }

  if (options.skipFilteredOut !== false && isTaskFilteredOut(task)) {
    return skipResult
  }

  const startMs = toValidDateMs(task.start)
  const endMs = toValidDateMs(task.end)
  if (startMs === null || endMs === null) {
    return skipResult
  }

  const bendFutureCompleted = options.bendFutureCompleted !== false
  const useWorkingDays = options.useWorkingDays !== false
  const isNonWorkingDay =
    useWorkingDays
      ? (precomputedNonWorkingChecker !== undefined
          ? precomputedNonWorkingChecker
          : createNonWorkingDayChecker(
              options.calendarMode,
              options.isHoliday,
              options.nonWorkingDays,
            ))
      : null

  const buildResult = (progMs: number, shouldBend: boolean): TaskProgressVarianceResult => {
    if (!shouldBend) {
      return {
        progressDate: new Date(baseMs),
        varianceMs: 0,
        varianceDays: 0,
        varianceWorkingDays: isNonWorkingDay ? 0 : undefined,
        status: 'skipped',
        progress,
        shouldBend: false,
      }
    }
    const rawDiffMs = progMs - baseMs
    const varianceDays = roundToOneDecimal(rawDiffMs / MS_PER_DAY)
    let effectiveDiffMs = rawDiffMs
    let varianceWorkingDays: number | undefined
    if (isNonWorkingDay) {
      effectiveDiffMs = computeSignedWorkingMs(baseMs, progMs, isNonWorkingDay)
      varianceWorkingDays = roundToOneDecimal(effectiveDiffMs / MS_PER_DAY)
    }

    let status: ProgressLinePointStatus = 'on-track'
    if (effectiveDiffMs < -ON_TRACK_EPSILON_MS) {
      status = 'behind'
    } else if (effectiveDiffMs > ON_TRACK_EPSILON_MS) {
      status = 'ahead'
    }

    return {
      progressDate: new Date(progMs),
      varianceMs: effectiveDiffMs,
      varianceDays,
      varianceWorkingDays,
      status,
      progress,
      shouldBend: true,
    }
  }

  // マイルストーンタスクの判定
  if (isMilestoneTask(task)) {
    if (progress >= 100) {
      if (startMs > baseMs && bendFutureCompleted) {
        return buildResult(startMs, true)
      }
      return buildResult(baseMs, false)
    }
    if (startMs < baseMs) {
      return buildResult(startMs, true)
    }
    return buildResult(baseMs, false)
  }

  const effectiveEndMs = Math.max(startMs, endMs)

  // 完了済みタスク（progress >= 100）
  if (progress >= 100) {
    if (effectiveEndMs <= baseMs) {
      return buildResult(baseMs, false)
    }
    if (bendFutureCompleted) {
      return buildResult(effectiveEndMs, true)
    }
    return buildResult(baseMs, false)
  }

  // 未着手の未来タスク（progress <= 0 かつ開始日が基準日以降）
  if (progress <= 0 && startMs >= baseMs) {
    return buildResult(baseMs, false)
  }

  // 進行中・遅延・前倒し着手タスクの進捗点算出
  let progMs: number
  if (progress <= 0 || effectiveEndMs <= startMs) {
    progMs = startMs
  } else if (isNonWorkingDay) {
    const workingDurMs = computeWorkingDurationMs(startMs, effectiveEndMs, isNonWorkingDay)
    progMs = addWorkingTimeMs(startMs, workingDurMs * (progress / 100), isNonWorkingDay)
  } else {
    progMs = startMs + (effectiveEndMs - startMs) * (progress / 100)
  }

  return buildResult(progMs, true)
}

/**
 * 正規化されたイナズマ線系列定義を解決する（単体指定と lines 配列指定を統一）
 */
export interface ResolvedProgressLineSeries extends Required<
  Pick<GanttProgressLineSeries, 'id' | 'strokeWidth' | 'pointRadius'>
> {
  label?: string
  baseDate: Date
  color?: string
  behindColor?: string
  aheadColor?: string
  baseLineColor?: string
  strokeDasharray?: string
}

export function resolveProgressLineSeriesList(
  option: GanttChartOptionProgressLine | undefined,
  currentTime: Date = new Date(),
): ResolvedProgressLineSeries[] {
  if (!option || option.enabled !== true) return []

  const alignToDayStart = option.alignToDayStart !== false
  const rawList: GanttProgressLineSeries[] =
    option.lines && option.lines.length > 0 ? option.lines : [option]

  return rawList.map((item, idx) => ({
    id: item.id ?? (rawList.length === 1 ? 'default' : `line-${idx}`),
    label: item.label ?? (rawList.length === 1 ? option.label : undefined),
    baseDate: resolveBaseDate(item.baseDate ?? option.baseDate, currentTime, alignToDayStart),
    color: item.color ?? option.color,
    behindColor: item.behindColor ?? option.behindColor,
    aheadColor: item.aheadColor ?? option.aheadColor,
    baseLineColor: item.baseLineColor ?? option.baseLineColor,
    strokeWidth: item.strokeWidth ?? option.strokeWidth ?? 2,
    strokeDasharray: item.strokeDasharray ?? option.strokeDasharray,
    pointRadius: item.pointRadius ?? option.pointRadius ?? 3.5,
  }))
}

/**
 * 単一系列のイナズマ線（頂点リストおよび進捗集計レポート）を計算する
 */
export function computeProgressLine(
  displayRows: GanttRow[],
  rowLayouts: ProgressLineRowLayout[],
  option: GanttChartOptionProgressLine,
  calendarContext: ProgressLineCalendarContext,
  seriesOverride?: ResolvedProgressLineSeries,
): ProgressLineReport {
  const series: ResolvedProgressLineSeries = seriesOverride ?? {
    id: option.id ?? 'default',
    label: option.label,
    baseDate: resolveBaseDate(
      option.baseDate,
      calendarContext.currentTime ?? new Date(),
      option.alignToDayStart !== false,
    ),
    color: option.color,
    behindColor: option.behindColor,
    aheadColor: option.aheadColor,
    baseLineColor: option.baseLineColor,
    strokeWidth: option.strokeWidth ?? 2,
    strokeDasharray: option.strokeDasharray,
    pointRadius: option.pointRadius ?? 3.5,
  }

  const { calStart, pxPerDay, pxPerMonth, barHeight, barMargin } = calendarContext
  const laneStride = barHeight + barMargin
  const baseX = dateToX(series.baseDate, calStart, pxPerDay, pxPerMonth)

  const useWorkingDays = option.useWorkingDays !== false
  const isNonWorkingDay = useWorkingDays
    ? createNonWorkingDayChecker(
        calendarContext.calendarMode,
        calendarContext.isHoliday,
        calendarContext.nonWorkingDays,
      )
    : null

  const varianceOptions: TaskProgressVarianceOptions = {
    calendarMode: calendarContext.calendarMode,
    isHoliday: calendarContext.isHoliday,
    nonWorkingDays: calendarContext.nonWorkingDays,
    useWorkingDays,
    bendFutureCompleted: option.bendFutureCompleted,
    skipFilteredOut: option.skipFilteredOut,
  }

  const includeSummaryRows = option.includeSummaryRows === true
  const aggregateCollapsedParents = option.aggregateCollapsedParents !== false
  const collapsedRowIds = calendarContext.collapsedRowIds
  const rowsWithChildren = calendarContext.rowsWithChildren

  const points: ProgressLinePoint[] = []
  let evaluatedCount = 0
  let behindCount = 0
  let aheadCount = 0
  let onTrackCount = 0
  let maxDelayDays = 0
  let varianceSum = 0

  const rowCount = Math.min(displayRows.length, rowLayouts.length)

  for (let i = 0; i < rowCount; i++) {
    const row = displayRows[i]
    const layout = rowLayouts[i]
    const tasksWithLanes = layout.laneResult.tasksWithLanes

    const isParentRow = Boolean(rowsWithChildren?.has(row.id))
    const isCollapsedParent = isParentRow && Boolean(collapsedRowIds?.has(row.id))

    // レーンごとにタスクを整理
    const tasksByLane = new Map<number, Array<GanttTask & { lane: number }>>()
    for (let j = 0; j < tasksWithLanes.length; j++) {
      const task = tasksWithLanes[j]
      const isSummaryTask = task.type === 'summary' || (task as any).isSummary === true
      if (isSummaryTask) {
        const allowThisSummary = isCollapsedParent
          ? aggregateCollapsedParents
          : includeSummaryRows
        if (!allowThisSummary) continue
      }
      let laneList = tasksByLane.get(task.lane)
      if (!laneList) {
        laneList = []
        tasksByLane.set(task.lane, laneList)
      }
      laneList.push(task)
    }

    if (tasksByLane.size === 0) {
      // 評価対象タスクのない行（空行や展開中サマリー行）は基準線上を直進
      points.push({
        rowId: row.id,
        taskId: null,
        taskName: row.name,
        x: baseX,
        y: layout.top + layout.height / 2,
        progressDate: new Date(series.baseDate.getTime()),
        varianceDays: 0,
        varianceWorkingDays: isNonWorkingDay ? 0 : undefined,
        status: 'skipped',
        progress: 0,
      })
      continue
    }

    const sortedLanes = Array.from(tasksByLane.keys()).sort((a, b) => a - b)

    for (let l = 0; l < sortedLanes.length; l++) {
      const laneIdx = sortedLanes[l]
      const laneTasks = tasksByLane.get(laneIdx)!
      const laneCenterY = layout.top + laneIdx * laneStride + barMargin + barHeight / 2

      // 同一レーンに複数タスクがある場合は、屈曲対象の中から最も遅延しているタスクを代表として選択
      let chosenTask: GanttTask | null = null
      let chosenResult: TaskProgressVarianceResult | null = null

      for (let k = 0; k < laneTasks.length; k++) {
        const task = laneTasks[k]
        const res = calculateTaskProgressVariance(
          task,
          series.baseDate,
          varianceOptions,
          isNonWorkingDay,
        )
        if (!res.shouldBend) continue
        if (!chosenResult || res.varianceMs < chosenResult.varianceMs) {
          chosenTask = task
          chosenResult = res
        }
      }

      if (!chosenTask || !chosenResult) {
        points.push({
          rowId: row.id,
          taskId: laneTasks[0]?.id ?? null,
          taskName: laneTasks[0]?.name || row.name,
          x: baseX,
          y: laneCenterY,
          progressDate: new Date(series.baseDate.getTime()),
          varianceDays: 0,
          varianceWorkingDays: isNonWorkingDay ? 0 : undefined,
          status: 'skipped',
          progress: clampProgress(laneTasks[0]?.progress ?? 0),
        })
        continue
      }

      const pointX = dateToX(chosenResult.progressDate, calStart, pxPerDay, pxPerMonth)
      const effectiveVarianceDays =
        chosenResult.varianceWorkingDays ?? chosenResult.varianceDays

      evaluatedCount++
      varianceSum += effectiveVarianceDays
      if (chosenResult.status === 'behind') {
        behindCount++
        const delayMag = Math.abs(effectiveVarianceDays)
        if (delayMag > maxDelayDays) maxDelayDays = delayMag
      } else if (chosenResult.status === 'ahead') {
        aheadCount++
      } else {
        onTrackCount++
      }

      points.push({
        rowId: row.id,
        taskId: chosenTask.id,
        taskName: chosenTask.name || row.name,
        x: pointX,
        y: laneCenterY,
        progressDate: chosenResult.progressDate,
        varianceDays: chosenResult.varianceDays,
        varianceWorkingDays: chosenResult.varianceWorkingDays,
        status: chosenResult.status,
        progress: chosenResult.progress,
      })
    }
  }

  return {
    id: series.id,
    label: series.label,
    baseDate: series.baseDate,
    baseX,
    points,
    summary: {
      evaluatedCount,
      behindCount,
      aheadCount,
      onTrackCount,
      maxDelayDays: roundToOneDecimal(maxDelayDays),
      averageVarianceDays:
        evaluatedCount > 0 ? roundToOneDecimal(varianceSum / evaluatedCount) : 0,
    },
  }
}

/**
 * 設定された全系列（単体または lines 配列）のイナズマ線を一括計算する
 */
export function computeAllProgressLines(
  displayRows: GanttRow[],
  rowLayouts: ProgressLineRowLayout[],
  option: GanttChartOptionProgressLine | undefined,
  calendarContext: ProgressLineCalendarContext,
): Array<{ series: ResolvedProgressLineSeries; report: ProgressLineReport }> {
  const seriesList = resolveProgressLineSeriesList(option, calendarContext.currentTime)
  if (!option || seriesList.length === 0) return []

  return seriesList.map((series) => ({
    series,
    report: computeProgressLine(displayRows, rowLayouts, option, calendarContext, series),
  }))
}
