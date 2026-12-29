/**
 * 夏時間（DST）に強いローカルカレンダー日付計算ユーティリティ
 */

export const MS_PER_DAY = 1000 * 60 * 60 * 24

/**
 * 2つのローカル Date 間のカレンダー日差（整数日）を返します。
 * UTC の年月日へ正規化して計算するため、夏時間（DST）切替日の 23時間/25時間 の影響を受けません。
 */
export function diffCalendarDays(start: Date, end: Date): number {
  if (!(start instanceof Date) || !(end instanceof Date)) return 0
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0
  const utcStart = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())
  const utcEnd = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate())
  return Math.round((utcEnd - utcStart) / MS_PER_DAY)
}

/**
 * 2つのローカル Date 間の正確なカレンダー日差（時刻の小数部分を含む）を返します。
 * タイムゾーンオフセット差分（DST 切替）を補正するため、ローカル 00:00 → 翌日 00:00 は常に厳密に 1.0 になります。
 */
export function diffExactCalendarDays(start: Date, end: Date): number {
  if (!(start instanceof Date) || !(end instanceof Date)) return 0
  const startMs = start.getTime()
  const endMs = end.getTime()
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return 0
  const tzOffsetDiffMs = (start.getTimezoneOffset() - end.getTimezoneOffset()) * 60 * 1000
  return (endMs - startMs + tzOffsetDiffMs) / MS_PER_DAY
}

/**
 * 指定されたローカル Date に指定日数（整数または小数）を加算した新しい Date を返します。
 * 夏時間（DST）を跨いでもローカル時刻（例: 00:00）が 23:00 / 01:00 にズレません。
 */
export function addCalendarDays(date: Date, days: number): Date {
  if (!(date instanceof Date) || Number.isNaN(date.getTime()) || !Number.isFinite(days)) {
    return new Date(NaN)
  }
  if (Number.isInteger(days)) {
    return new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() + days,
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
      date.getMilliseconds(),
    )
  }
  const utcBase = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds(),
  )
  const targetUtc = new Date(utcBase + days * MS_PER_DAY)
  return new Date(
    targetUtc.getUTCFullYear(),
    targetUtc.getUTCMonth(),
    targetUtc.getUTCDate(),
    targetUtc.getUTCHours(),
    targetUtc.getUTCMinutes(),
    targetUtc.getUTCSeconds(),
    targetUtc.getUTCMilliseconds(),
  )
}
