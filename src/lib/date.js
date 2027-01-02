// Local (device-timezone) date helpers.
// Never use toISOString().slice(0,10) for "today" — it is the UTC date and is
// the previous day in Bangladesh (UTC+6) between local midnight and 06:00.

function pad(n) {
  return String(n).padStart(2, '0')
}

/** Today's LOCAL date as 'YYYY-MM-DD'. */
export function todayKey() {
  return dateKeyOf(new Date())
}

/** Any Date (or parseable value) → LOCAL date key 'YYYY-MM-DD' ('' if invalid). */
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
