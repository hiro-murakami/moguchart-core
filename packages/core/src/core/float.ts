import type {
  AutoScheduleCalendarMode,
  DependencyType,
  GanttDependencyLink,
  GanttHolidayChecker,
  GanttRow,
  GanttTask,
  ScheduleFloatResult,
  TaskConstraintType,
  TaskFloatInfo,
} from './types.js'
import {
  addWorkingTimeMs,
  computeRequiredStartMs,
  computeWorkingDurationMs,
  createNonWorkingDayChecker,
  normalizeDependencyLink,
  snapToWorkingStartMs,
} from './auto-schedule.js'
import { isMilestoneTask } from './utils.js'

const MS_PER_DAY = 1000 * 60 * 60 * 24

/**
 * フロート（余裕日数）計算オプション
 */
export interface ComputeScheduleFloatsOptions {
  /** 稼働日計算モード（デフォルト: 'calendar'） */
  calendarMode?: AutoScheduleCalendarMode
  /** 祝日・休日判定関数（'weekends-holidays' モード時に使用） */
  isHoliday?: GanttHolidayChecker
  /** 非営業日とする曜日配列（0=日曜..6=土曜。デフォルト: [0, 6]） */
  nonWorkingDays?: number[]
  /** 依存関係や制約を持たない独立タスクも計算結果に含めるか（デフォルト: false） */
  includeIndependentTasks?: boolean
  /** SNET / FNLT スケジュール制約を前方・後方パス計算に含めるか（デフォルト: true） */
  respectConstraints?: boolean
  /** task.deadline を最遅終了時刻 (LF) の上限として反映するか（デフォルト: false） */
  respectDeadlines?: boolean
  /** プロジェクト全体の目標完了日時（未指定時は全対象タスクの最大 EF） */
  projectEndDate?: Date
  /** クリティカル判定閾値 ms（デフォルト: 0。totalFloatMs <= threshold でクリティカル） */
  criticalThresholdMs?: number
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

/**
 * 2時刻間の符号付き実営業時間（ミリ秒）を算出する。
 * 非営業日のみを含む区間では 0 を返す（金曜終了→月曜開始の土日ギャップが 0 になる）。
 */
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

/**
 * 後続タスクの開始・終了時刻と依存関係（FS / SS / FF / SF ＋ ラグ）から、
 * 先行タスクに許容される最遅終了時刻 (LF) を逆算する。
 */
export function computeAllowedFinishMs(
  succStartMs: number,
  succEndMs: number,
  predDurationMs: number,
  type: DependencyType = 'FS',
  lagMinutes = 0,
  isNonWorkingDay?: ((dayStartMs: number) => boolean) | null,
): number {
  const lagMs = lagMinutes * 60 * 1000
  if (!isNonWorkingDay) {
    switch (type) {
      case 'SS':
        return succStartMs - lagMs + predDurationMs
      case 'FF':
        return succEndMs - lagMs
      case 'SF':
        return succEndMs - lagMs + predDurationMs
      case 'FS':
      default:
        return succStartMs - lagMs
    }
  }

  switch (type) {
    case 'SS': {
      const allowedPredStart = addWorkingTimeMs(succStartMs, -lagMs, isNonWorkingDay)
      return predDurationMs > 0
        ? addWorkingTimeMs(allowedPredStart, predDurationMs, isNonWorkingDay)
        : allowedPredStart
    }
    case 'FF': {
      return addWorkingTimeMs(succEndMs, -lagMs, isNonWorkingDay)
    }
    case 'SF': {
      const allowedPredStart = addWorkingTimeMs(succEndMs, -lagMs, isNonWorkingDay)
      return predDurationMs > 0
        ? addWorkingTimeMs(allowedPredStart, predDurationMs, isNonWorkingDay)
        : allowedPredStart
    }
    case 'FS':
    default: {
      return addWorkingTimeMs(succStartMs, -lagMs, isNonWorkingDay)
    }
  }
}

interface InternalTaskNode {
  id: string
  task: GanttTask
  startMs: number
  endMs: number
  durationMs: number
  workingDurationMs: number
  isMilestone: boolean
  dependencies: Required<GanttDependencyLink>[]
  constraintType?: TaskConstraintType
  constraintDateMs: number | null
  deadlineMs: number | null
}

interface OutgoingEdge {
  succId: string
  type: DependencyType
  lag: number
}

/**
 * CPM（Critical Path Method）の前方パス・後方パスを実行し、
 * 各タスクの Early/Late 時刻および Total Float（全余裕）・Free Float（自由余裕）を計算する。
 *
 * - 4種の依存関係（FS / SS / FF / SF）および正負のラグ（分）に対応
 * - 営業日・祝日設定（calendarMode / nonWorkingDays / isHoliday）に対応
 * - SNET / FNLT スケジュール制約および task.deadline 上限に対応（オプション制御）
 * - 循環依存は Kahn 法トポロジカルソートで安全に分離し cyclicTaskIds として報告
 */
export function computeScheduleFloats(
  rows: GanttRow[],
  options: ComputeScheduleFloatsOptions = {},
): ScheduleFloatResult {
  const includeIndependent = options.includeIndependentTasks === true
  const respectConstraints = options.respectConstraints !== false
  const respectDeadlines = options.respectDeadlines === true
  const criticalThresholdMs = options.criticalThresholdMs ?? 0
  const projectEndOverrideMs = toValidDateMs(options.projectEndDate)
  const isNonWorkingDay = createNonWorkingDayChecker(
    options.calendarMode,
    options.isHoliday,
    options.nonWorkingDays,
  )

  const nodeMap = new Map<string, InternalTaskNode>()
  const outgoing = new Map<string, OutgoingEdge[]>()
  const inDegree = new Map<string, number>()

  for (let r = 0; r < rows.length; r++) {
    const tasks = rows[r]?.tasks
    if (!tasks || tasks.length === 0) continue
    for (let t = 0; t < tasks.length; t++) {
      const task = tasks[t]
      if (!task || task.type === 'summary' || (task as any).isSummary) continue
      const startMs = toValidDateMs(task.start)
      const endMs = toValidDateMs(task.end)
      if (startMs === null || endMs === null) continue

      const milestone = isMilestoneTask(task)
      const effectiveEndMs = milestone ? startMs : Math.max(startMs, endMs)
      const durationMs = Math.max(0, effectiveEndMs - startMs)
      const workingDurationMs =
        isNonWorkingDay && durationMs > 0
          ? computeWorkingDurationMs(startMs, effectiveEndMs, isNonWorkingDay)
          : durationMs

      const deps = (task.dependencies ?? []).map(normalizeDependencyLink)
      const constraintDateMs =
        respectConstraints &&
        (task.constraintType === 'SNET' || task.constraintType === 'FNLT')
          ? toValidDateMs(task.constraintDate)
          : null
      const deadlineMs = respectDeadlines ? toValidDateMs(task.deadline) : null

      nodeMap.set(task.id, {
        id: task.id,
        task,
        startMs,
        endMs: effectiveEndMs,
        durationMs,
        workingDurationMs,
        isMilestone: milestone,
        dependencies: deps,
        constraintType: constraintDateMs !== null ? task.constraintType : undefined,
        constraintDateMs,
        deadlineMs,
      })
      inDegree.set(task.id, 0)
    }
  }

  if (nodeMap.size === 0) {
    return {
      floats: new Map(),
      criticalTaskIds: new Set(),
      projectEndMs: projectEndOverrideMs ?? 0,
      hasCycle: false,
      cyclicTaskIds: new Set(),
    }
  }

  // 依存グラフと接続済みタスク集合の構築
  const connectedIds = new Set<string>()
  for (const [taskId, node] of nodeMap) {
    let deg = 0
    for (const dep of node.dependencies) {
      if (dep.taskId === taskId) {
        // 自己ループは循環依存として検出できるようにカウント
        deg++
        const list = outgoing.get(taskId) ?? []
        list.push({ succId: taskId, type: dep.type, lag: dep.lag })
        outgoing.set(taskId, list)
        connectedIds.add(taskId)
        continue
      }
      if (!nodeMap.has(dep.taskId)) continue
      deg++
      const list = outgoing.get(dep.taskId) ?? []
      list.push({ succId: taskId, type: dep.type, lag: dep.lag })
      outgoing.set(dep.taskId, list)
      connectedIds.add(taskId)
      connectedIds.add(dep.taskId)
    }
    inDegree.set(taskId, deg)

    // FNLT 制約または締切（respectDeadlines 時）を持つタスクも接続対象に含める
    if (
      (node.constraintType === 'FNLT' && node.constraintDateMs !== null) ||
      node.deadlineMs !== null
    ) {
      connectedIds.add(taskId)
    }
  }

  // Kahn 法によるトポロジカルソート（全ノード対象）
  const queue: string[] = []
  for (const [id, deg] of inDegree) {
    if (deg === 0) queue.push(id)
  }

  const topoOrder: string[] = []
  let head = 0
  while (head < queue.length) {
    const id = queue[head++]
    topoOrder.push(id)
    const edges = outgoing.get(id)
    if (!edges) continue
    for (let i = 0; i < edges.length; i++) {
      const succId = edges[i].succId
      const nextDeg = (inDegree.get(succId) ?? 0) - 1
      inDegree.set(succId, nextDeg)
      if (nextDeg === 0) queue.push(succId)
    }
  }

  const acyclicSet = new Set(topoOrder)
  const cyclicTaskIds = new Set<string>()
  if (topoOrder.length < nodeMap.size) {
    for (const id of nodeMap.keys()) {
      if (!acyclicSet.has(id)) {
        cyclicTaskIds.add(id)
      }
    }
  }

  if (topoOrder.length === 0) {
    return {
      floats: new Map(),
      criticalTaskIds: new Set(),
      projectEndMs: projectEndOverrideMs ?? 0,
      hasCycle: cyclicTaskIds.size > 0,
      cyclicTaskIds,
    }
  }

  // --- 前方パス（Forward Pass: ES / EF） ---
  const esMap = new Map<string, number>()
  const efMap = new Map<string, number>()

  for (let i = 0; i < topoOrder.length; i++) {
    const id = topoOrder[i]
    const node = nodeMap.get(id)!
    const dur = isNonWorkingDay ? node.workingDurationMs : node.durationMs

    let es = node.startMs
    if (node.constraintType === 'SNET' && node.constraintDateMs !== null) {
      const effSnet = isNonWorkingDay
        ? snapToWorkingStartMs(node.constraintDateMs, isNonWorkingDay)
        : node.constraintDateMs
      if (effSnet > es) es = effSnet
    }

    for (let d = 0; d < node.dependencies.length; d++) {
      const dep = node.dependencies[d]
      if (!esMap.has(dep.taskId)) continue
      const predES = esMap.get(dep.taskId)!
      const predEF = efMap.get(dep.taskId)!
      const reqStart = computeRequiredStartMs(
        predES,
        predEF,
        dur,
        dep.type,
        dep.lag,
        isNonWorkingDay,
      )
      if (reqStart > es) {
        es = reqStart
      }
    }

    let ef: number
    if (node.isMilestone || dur <= 0) {
      ef = es
    } else if (es === node.startMs) {
      ef = node.endMs
    } else if (isNonWorkingDay) {
      ef = addWorkingTimeMs(es, dur, isNonWorkingDay)
    } else {
      ef = es + dur
    }

    esMap.set(id, es)
    efMap.set(id, ef)
  }

  // プロジェクト完了時刻 T_proj の決定
  // includeIndependent が false の場合は接続済みタスク群の最大 EF を基準にする（独立タスクが遥か未来にあっても影響されないようにする）
  let computedMaxEF = -Infinity
  const projectScopeIds = includeIndependent
    ? topoOrder
    : topoOrder.filter((id) => connectedIds.has(id))

  for (let i = 0; i < projectScopeIds.length; i++) {
    const ef = efMap.get(projectScopeIds[i])!
    if (ef > computedMaxEF) computedMaxEF = ef
  }

  if (computedMaxEF === -Infinity) {
    return {
      floats: new Map(),
      criticalTaskIds: new Set(),
      projectEndMs: projectEndOverrideMs ?? 0,
      hasCycle: cyclicTaskIds.size > 0,
      cyclicTaskIds,
    }
  }

  const projectEndMs = projectEndOverrideMs ?? computedMaxEF

  // --- 後方パス（Backward Pass: LF / LS） ---
  const lfMap = new Map<string, number>()
  const lsMap = new Map<string, number>()

  for (let i = topoOrder.length - 1; i >= 0; i--) {
    const id = topoOrder[i]
    const node = nodeMap.get(id)!
    const dur = isNonWorkingDay ? node.workingDurationMs : node.durationMs

    let lf = projectEndMs

    if (node.constraintType === 'FNLT' && node.constraintDateMs !== null) {
      if (node.constraintDateMs < lf) {
        lf = node.constraintDateMs
      }
    }
    if (node.deadlineMs !== null && node.deadlineMs < lf) {
      lf = node.deadlineMs
    }

    const edges = outgoing.get(id)
    if (edges && edges.length > 0) {
      for (let e = 0; e < edges.length; e++) {
        const edge = edges[e]
        if (!lsMap.has(edge.succId)) continue
        const succLS = lsMap.get(edge.succId)!
        const succLF = lfMap.get(edge.succId)!
        const allowedFinish = computeAllowedFinishMs(
          succLS,
          succLF,
          dur,
          edge.type,
          edge.lag,
          isNonWorkingDay,
        )
        if (allowedFinish < lf) {
          lf = allowedFinish
        }
      }
    }

    let ls: number
    if (node.isMilestone || dur <= 0) {
      ls = lf
    } else if (isNonWorkingDay) {
      ls = addWorkingTimeMs(lf, -dur, isNonWorkingDay)
    } else {
      ls = lf - dur
    }

    lfMap.set(id, lf)
    lsMap.set(id, ls)
  }

  // --- Total Float / Free Float の集計 ---
  const floats = new Map<string, TaskFloatInfo>()
  const criticalTaskIds = new Set<string>()

  for (let i = 0; i < topoOrder.length; i++) {
    const id = topoOrder[i]
    const isConnected = connectedIds.has(id)
    if (!includeIndependent && !isConnected) continue

    const node = nodeMap.get(id)!
    const dur = isNonWorkingDay ? node.workingDurationMs : node.durationMs
    const es = esMap.get(id)!
    const ef = efMap.get(id)!
    const ls = lsMap.get(id)!
    const lf = lfMap.get(id)!

    // Free Float 上限: 全後続の ES/EF に影響を与えない最遅終了時刻
    let freeFinishLimit = lf
    const edges = outgoing.get(id)
    if (edges && edges.length > 0) {
      for (let e = 0; e < edges.length; e++) {
        const edge = edges[e]
        if (!esMap.has(edge.succId)) continue
        const succES = esMap.get(edge.succId)!
        const succEF = efMap.get(edge.succId)!
        const allowedForFree = computeAllowedFinishMs(
          succES,
          succEF,
          dur,
          edge.type,
          edge.lag,
          isNonWorkingDay,
        )
        if (allowedForFree < freeFinishLimit) {
          freeFinishLimit = allowedForFree
        }
      }
    }

    let totalFloatMs: number
    let freeFloatMs: number
    let totalFloatDays: number
    let freeFloatDays: number
    let totalFloatWorkingDays: number | undefined
    let freeFloatWorkingDays: number | undefined
    let totalFloatEndDate: Date
    let freeFloatEndDate: Date

    if (isNonWorkingDay) {
      const tfWorkingMs = computeSignedWorkingMs(ef, lf, isNonWorkingDay)
      const ffWorkingMs = computeSignedWorkingMs(ef, freeFinishLimit, isNonWorkingDay)
      totalFloatMs = tfWorkingMs
      freeFloatMs = Math.min(tfWorkingMs, ffWorkingMs)
      totalFloatWorkingDays = roundToOneDecimal(totalFloatMs / MS_PER_DAY)
      freeFloatWorkingDays = roundToOneDecimal(freeFloatMs / MS_PER_DAY)
      totalFloatDays = totalFloatWorkingDays
      freeFloatDays = freeFloatWorkingDays
      totalFloatEndDate = new Date(totalFloatMs > 0 ? lf : ef)
      freeFloatEndDate = new Date(freeFloatMs > 0 ? freeFinishLimit : ef)
    } else {
      totalFloatMs = lf - ef
      freeFloatMs = Math.min(totalFloatMs, freeFinishLimit - ef)
      totalFloatDays = roundToOneDecimal(totalFloatMs / MS_PER_DAY)
      freeFloatDays = roundToOneDecimal(freeFloatMs / MS_PER_DAY)
      totalFloatEndDate = new Date(totalFloatMs > 0 ? lf : ef)
      freeFloatEndDate = new Date(freeFloatMs > 0 ? freeFinishLimit : ef)
    }

    const isNegative = totalFloatMs < 0
    const isCritical = totalFloatMs <= criticalThresholdMs
    if (isCritical) {
      criticalTaskIds.add(id)
    }

    floats.set(id, {
      taskId: id,
      earlyStartMs: es,
      earlyFinishMs: ef,
      lateStartMs: ls,
      lateFinishMs: lf,
      totalFloatMs,
      freeFloatMs,
      totalFloatDays,
      freeFloatDays,
      totalFloatWorkingDays,
      freeFloatWorkingDays,
      totalFloatEndDate,
      freeFloatEndDate,
      isCritical,
      isNegative,
      isConnected,
    })
  }

  return {
    floats,
    criticalTaskIds,
    projectEndMs,
    hasCycle: cyclicTaskIds.size > 0,
    cyclicTaskIds,
  }
}
