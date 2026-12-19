import type { GanttRow, GanttTask } from './types.js'

/**
 * 各行の階層レベル（深さ: ルートは0, その子は1, 孫は2...）を計算します。
 * 循環参照や存在しない親IDがある場合でも安全にフォールバックします。
 *
 * @param rows ガント行の配列
 * @returns 行ID -> 階層レベルのMap
 */
export function computeRowLevels(rows: GanttRow[]): Map<string, number> {
  const rowMap = new Map<string, GanttRow>()
  for (let i = 0; i < rows.length; i++) {
    rowMap.set(rows[i].id, rows[i])
  }

  const levels = new Map<string, number>()

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    if (levels.has(row.id)) continue

    // パスを辿って計算済みノードに到達したらメモ化再利用（循環参照も安全にガード）
    const chain: string[] = [row.id]
    const inChain = new Set<string>([row.id])
    let currParentId = row.parentId
    let baseLevel = 0
    let hitCycle = false

    while (currParentId) {
      const cachedParentLevel = levels.get(currParentId)
      if (cachedParentLevel !== undefined) {
        baseLevel = cachedParentLevel + 1
        break
      }
      if (inChain.has(currParentId)) {
        // 循環参照を検出した場合はループを終了（従来の動作と同じく開始行からのホップ数にフォールバック）
        hitCycle = true
        break
      }
      const parentRow = rowMap.get(currParentId)
      if (!parentRow) {
        break
      }
      inChain.add(currParentId)
      chain.push(currParentId)
      currParentId = parentRow.parentId
    }

    if (hitCycle) {
      // 循環参照に含まれる開始行は従来どおり自分起点で訪問したユニーク親数を記録
      levels.set(row.id, chain.length - 1)
    } else {
      for (let k = chain.length - 1; k >= 0; k--) {
        levels.set(chain[k], baseLevel + (chain.length - 1 - k))
      }
    }
  }

  return levels
}

/**
 * 各行のWBSコード（例: "1", "1.1", "1.2", "2", "2.1"...）を行の順序に基づいて自動採番します。
 *
 * @param rows ガント行の配列
 * @returns 行ID -> WBSコードのMap
 */
export function computeRowWbsCodes(rows: GanttRow[]): Map<string, string> {
  const rowMap = new Map<string, GanttRow>()
  for (const row of rows) {
    rowMap.set(row.id, row)
  }

  const wbsCodes = new Map<string, string>()
  // 各親ID配下での現在のカウンター（親ID -> 次のインデックス数値）
  const counters = new Map<string, number>()

  for (const row of rows) {
    const parentIdKey = row.parentId && rowMap.has(row.parentId) ? row.parentId : '__root__'
    const currentCount = (counters.get(parentIdKey) ?? 0) + 1
    counters.set(parentIdKey, currentCount)

    if (parentIdKey === '__root__') {
      wbsCodes.set(row.id, String(currentCount))
    } else {
      const parentWbs = wbsCodes.get(row.parentId!) ?? ''
      const code = parentWbs ? `${parentWbs}.${currentCount}` : String(currentCount)
      wbsCodes.set(row.id, code)
    }
  }

  return wbsCodes
}

/**
 * 指定された親行の直下、または再帰的なすべての子孫行IDを取得します。
 *
 * @param rows ガント行の配列
 * @param parentId 親行のID
 * @param recursive 再帰的に孫以降も取得するかどうか (デフォルト: true)
 * @returns 子行IDの配列
 */
export function computeChildRowIds(
  rows: GanttRow[],
  parentId: string,
  recursive = true,
): string[] {
  const childrenMap = new Map<string, string[]>()
  for (const row of rows) {
    if (row.parentId) {
      const list = childrenMap.get(row.parentId) ?? []
      list.push(row.id)
      childrenMap.set(row.parentId, list)
    }
  }

  const result: string[] = []
  const queue = [...(childrenMap.get(parentId) ?? [])]
  const visited = new Set<string>()
  let head = 0

  while (head < queue.length) {
    const childId = queue[head++]
    if (visited.has(childId)) continue
    visited.add(childId)
    result.push(childId)

    if (recursive) {
      const nextChildren = childrenMap.get(childId)
      if (nextChildren) {
        for (let i = 0; i < nextChildren.length; i++) {
          queue.push(nextChildren[i])
        }
      }
    }
  }

  return result
}

/**
 * 折りたたまれた親行を持つ子孫行を除外した、実際に画面に表示されるべき可視行リストを返します。
 *
 * @param rows ガント行の配列
 * @param includeHidden `row.visible === false` の行も含めるか (showHiddenRows 用、デフォルト: false)
 * @returns 表示対象の行配列
 */
export function computeVisibleTreeRows(
  rows: GanttRow[],
  includeHidden = false,
): GanttRow[] {
  const rowMap = new Map<string, GanttRow>()
  const collapsedParentIds = new Set<string>()
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    rowMap.set(row.id, row)
    if (row.collapsed) {
      collapsedParentIds.add(row.id)
    }
  }

  if (collapsedParentIds.size === 0) {
    return includeHidden ? [...rows] : rows.filter((row) => row.visible !== false)
  }

  // 各行について「先祖のいずれかが collapsed か」をメモ化（O(N)）
  const hasCollapsedAncestor = new Map<string, boolean>()

  const checkAncestorCollapsed = (row: GanttRow): boolean => {
    let currParentId = row.parentId
    if (!currParentId) return false
    const chain: string[] = []
    const visited = new Set<string>([row.id])
    let collapsed = false

    while (currParentId) {
      if (collapsedParentIds.has(currParentId)) {
        collapsed = true
        break
      }
      const cached = hasCollapsedAncestor.get(currParentId)
      if (cached !== undefined) {
        collapsed = cached
        break
      }
      if (visited.has(currParentId)) break
      visited.add(currParentId)
      chain.push(currParentId)

      const parentRow = rowMap.get(currParentId)
      currParentId = parentRow?.parentId
    }

    for (let i = 0; i < chain.length; i++) {
      hasCollapsedAncestor.set(chain[i], collapsed)
    }
    return collapsed
  }

  const visible: GanttRow[] = []
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    if (!includeHidden && row.visible === false) continue
    if (!checkAncestorCollapsed(row)) {
      visible.push(row)
    }
  }
  return visible
}

/**
 * 子タスクの配列から、親サマリータスク（最小開始日〜最大終了日、加重平均進捗率）を計算します。
 *
 * @param childTasks 子タスクの配列
 * @param template サマリータスクの基本プロパティ（id, name 等）
 * @returns 計算されたサマリータスク。子タスクがない場合は null
 */
export function computeSummaryTask(
  childTasks: GanttTask[],
  template?: Partial<GanttTask>,
): GanttTask | null {
  if (!childTasks || childTasks.length === 0) {
    return null
  }

  let minStart = childTasks[0].start.getTime()
  let maxEnd = childTasks[0].end.getTime()
  let totalDurationMs = 0
  let weightedProgressSum = 0
  let hasAnyProgress = false

  let minBaselineStart = Infinity
  let maxBaselineEnd = -Infinity
  let totalBaselineDurationMs = 0
  let weightedBaselineProgressSum = 0
  let hasAnyBaseline = false
  let hasAnyBaselineProgress = false

  for (const task of childTasks) {
    const s = task.start.getTime()
    const e = task.end.getTime()
    if (s < minStart) minStart = s
    if (e > maxEnd) maxEnd = e

    const duration = Math.max(1, e - s)
    totalDurationMs += duration

    if (task.progress !== undefined && !Number.isNaN(task.progress)) {
      hasAnyProgress = true
      weightedProgressSum += (task.progress ?? 0) * duration
    }

    if (task.baseline) {
      const bs = task.baseline.start.getTime()
      const be = task.baseline.end.getTime()
      if (!Number.isNaN(bs) && !Number.isNaN(be)) {
        hasAnyBaseline = true
        if (bs < minBaselineStart) minBaselineStart = bs
        if (be > maxBaselineEnd) maxBaselineEnd = be

        const bDuration = Math.max(1, be - bs)
        totalBaselineDurationMs += bDuration

        if (task.baseline.progress !== undefined && !Number.isNaN(task.baseline.progress)) {
          hasAnyBaselineProgress = true
          weightedBaselineProgressSum += (task.baseline.progress ?? 0) * bDuration
        }
      }
    }
  }

  const calculatedProgress =
    hasAnyProgress && totalDurationMs > 0
      ? Math.round((weightedProgressSum / totalDurationMs) * 10) / 10
      : undefined

  const calculatedBaselineProgress =
    hasAnyBaselineProgress && totalBaselineDurationMs > 0
      ? Math.round((weightedBaselineProgressSum / totalBaselineDurationMs) * 10) / 10
      : undefined

  const baseline =
    template?.baseline ??
    (hasAnyBaseline && minBaselineStart !== Infinity && maxBaselineEnd !== -Infinity
      ? {
          start: new Date(minBaselineStart),
          end: new Date(maxBaselineEnd),
          progress: calculatedBaselineProgress,
        }
      : undefined)

  return {
    id: template?.id ?? 'summary-task',
    name: template?.name ?? '',
    start: new Date(minStart),
    end: new Date(maxEnd),
    type: 'summary',
    movable: 'none',
    resizable: false,
    progress: calculatedProgress,
    baseline,
    ...template,
    // type, movable, resizable はサマリー固定
    style: template?.style,
  }
}

/**
 * 行ドラッグ＆ドロップ時に、移動先が安全かつWBSの階層構造（親子関係）を維持できるかを判定します。
 *
 * - 循環参照ガード: 移動対象自身または自身の子孫へのドロップ、および自身の親を自身（または自身の子孫）にするドロップは禁止
 * - 展開中親行の直下ガード: 展開中の親行の bottom は最初の子行の前への割り込みになるため禁止（親自身の子行の先頭移動を除く）
 * - ドロップ先に応じた階層（parentId）の変化:
 *   - ルート行へのドロップ: ルート行（parentId = null）に移動
 *   - 子行へのドロップ: その子行の兄弟行（同じ parentId）に移動
 *   - 親行へのドロップ: bottom なら先頭子行に移動、top なら親行の前（親行の兄弟）に移動
 *
 * @param rows ガント行の配列
 * @param movingRowIds 移動しようとしている行ID（単一または複数）
 * @param targetRowId ドロップ先の行ID
 * @param position ドロップ位置 ('top' または 'bottom'、省略時は行へのドロップ可否全般)
 * @returns ドロップ可能なら true, 不正な移動なら false
 */
export function canDropRow(
  rows: GanttRow[],
  movingRowIds: string | string[],
  targetRowId: string,
  position?: 'top' | 'bottom',
): boolean {
  const ids = Array.isArray(movingRowIds) ? movingRowIds : [movingRowIds]
  if (ids.length === 0) return false

  const movingIdSet = new Set<string>(ids)

  // 自分自身へのドロップは不可
  if (movingIdSet.has(targetRowId)) {
    return false
  }

  const rowMap = new Map<string, GanttRow>()
  let targetHasChildren = false
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    rowMap.set(r.id, r)
    if (r.parentId === targetRowId) {
      targetHasChildren = true
    }
  }

  const targetRow = rowMap.get(targetRowId)
  if (!targetRow) return false

  // 移動対象行の取得と同一親検証
  let firstParentId: string | null | undefined = undefined
  let movingCount = 0
  for (let i = 0; i < ids.length; i++) {
    const r = rowMap.get(ids[i])
    if (!r) continue
    const pid = r.parentId ?? null
    if (firstParentId === undefined) {
      firstParentId = pid
    } else if (pid !== firstParentId) {
      // 異なる親を持つ行が混ざっている複数行移動は禁止
      return false
    }
    movingCount++
  }
  if (movingCount === 0) return false
  const resolvedFirstParentId = firstParentId ?? null

  // ヘルパー: あるノードの祖先（自身含む）に movingIdSet の要素が存在するか O(depth) で判定
  const isSelfOrDescendantOfMoving = (startRowId: string): boolean => {
    let currId: string | null | undefined = startRowId
    const visited = new Set<string>()
    while (currId) {
      if (movingIdSet.has(currId)) return true
      if (visited.has(currId)) break
      visited.add(currId)
      const currRow = rowMap.get(currId)
      currId = currRow?.parentId
    }
    return false
  }

  // 循環参照ガード 1: 移動対象自身またはその子孫に targetRowId が含まれていないか検証
  if (isSelfOrDescendantOfMoving(targetRowId)) {
    return false
  }

  // もしターゲットが子を持ち、かつ展開されている場合、
  // 移動対象がその親自身の子行でなければ（先頭への移動以外）、親行の bottom に割り込むと最初の子の前に挟まるため禁止
  if (position === 'bottom') {
    if (targetHasChildren && !targetRow.collapsed) {
      if (resolvedFirstParentId !== targetRow.id) {
        return false
      }
    }
  }

  // ドロップ先で決まる新しい親IDの決定:
  // 1) ターゲットが自身の直接の親行（targetRow.id === resolvedFirstParentId）の場合:
  //    - bottom: 親配下の先頭に移動（親はそのまま resolvedFirstParentId）
  //    - top: 親行の前へ移動（親は targetRow.parentId）
  // 2) ターゲットがそれ以外の行の場合:
  //    - 常に targetRow.parentId が新しい親IDとなる
  const newParentId =
    resolvedFirstParentId !== null && targetRow.id === resolvedFirstParentId && position === 'bottom'
      ? resolvedFirstParentId
      : (targetRow.parentId ?? null)

  // 循環参照ガード 2: 新しい親IDが移動対象自身またはその子孫であってはならない
  // （例: 親行 P を P の子行 C の兄弟にすることはできない）
  if (newParentId !== null && isSelfOrDescendantOfMoving(newParentId)) {
    return false
  }

  return true
}
