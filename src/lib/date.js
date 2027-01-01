// Local (device-timezone) date helpers.
// NOTE: Never use new Date().toISOString().slice(0, 10) for "today" — it returns
// the UTC date, which is the previous day for Bangladesh (UTC+6) between
// local midnight and 06:00. That broke streaks and "today's tasks".

function pad(n) {
  return String(n).padStart(2, '0')
}

/** Returns today's LOCAL date as 'YYYY-MM-DD'. */
export function todayKey() {
  return dateKeyOf(new Date())
}

/** Converts any Date (or parseable value) to its LOCAL date key 'YYYY-MM-DD'. */
export function dateKeyOf(value) {
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Whole-day difference between two 'YYYY-MM-DD' keys (b - a). */
export function diffDays(a, b) {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  const ms = Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)
  return Math.round(ms / 86400000)
}
