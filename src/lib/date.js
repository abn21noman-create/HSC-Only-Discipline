// Local (device-timezone) date helpers.
// NOTE: Never use new Date().toISOString().slice(0, 10) for "today" — it returns
// the UTC date, which is the previous day for Bangladesh (UTC+6) between
// local midnight and 06:00. That broke streaks and "today's tasks".

function pad(n) {
  return String(n).padStart(2, '0')
}

/** Returns today's LOCAL date as 'YYYY-MM-DD'. */
export function todayKey() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Whole-day difference between two 'YYYY-MM-DD' keys (b - a). */
export function diffDays(a, b) {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  const ms = Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)
  return Math.round(ms / 86400000)
}
