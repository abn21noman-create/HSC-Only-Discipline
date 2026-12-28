// Local-date helpers.
//
// Using `new Date().toISOString().slice(0, 10)` gives the *UTC* date, which is
// wrong near midnight in Bangladesh (UTC+6): at 00:30 local time the UTC date
// is still yesterday, so today's tasks get flagged as "missed". Always build
// the key from local year/month/day instead.

export function toDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(d.getTime())) return null
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const getTodayKey = () => toDateKey()

// Count consecutive days (ending today, or yesterday if today has no session
// yet) that contain at least one focus session.
export function computeStreak(sessions = []) {
  const days = new Set()
  for (const s of sessions || []) {
    if (!s?.completedAt) continue
    const key = toDateKey(new Date(s.completedAt))
    if (key) days.add(key)
  }
  if (days.size === 0) return 0

  const cursor = new Date()
  cursor.setHours(0, 0, 0, 0)

  // Today may not have a session yet — the streak still counts if yesterday did.
  if (!days.has(toDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
    if (!days.has(toDateKey(cursor))) return 0
  }

  let streak = 0
  while (days.has(toDateKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

// Sum focus minutes per local day for the last 7 days (oldest → today),
// used by the dashboard weekly chart.
export function getLast7DaysFocus(sessions = [], fromDate = new Date()) {
  const byDay = new Map()
  for (const s of sessions || []) {
    if (!s?.completedAt) continue
    const key = toDateKey(new Date(s.completedAt))
    if (key) byDay.set(key, (byDay.get(key) || 0) + (Number(s.minutes) || 0))
  }

  const days = []
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(fromDate)
    d.setHours(12, 0, 0, 0)
    d.setDate(d.getDate() - i)
    const key = toDateKey(d)
    days.push({
      key,
      minutes: byDay.get(key) || 0,
      dateLabel: d.getDate(),
      weekdayLabel: d.toLocaleDateString('bn-BD', { weekday: 'short' }),
    })
  }
  return days
}
