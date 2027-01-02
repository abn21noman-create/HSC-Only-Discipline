// Discipline OS — framework-free utilities (node-testable)

export const pad2 = (n) => String(n).padStart(2, '0')

/** Local-timezone YYYY-MM-DD — never UTC-shifted. */
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

export const todayKey = () => dayKey(new Date())

export function daysBetween(a, b) {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000)
}

export function addDaysKey(key, n) {
  const [y, m, d] = key.split('-').map(Number)
  const t = new Date(y, m - 1, d + n)
  return dayKey(t)
}

/** Collision-proof id with a prefix. */
export function uid(prefix = 'x') {
  const rnd = Math.random().toString(36).slice(2, 8)
  const t = Date.now().toString(36)
  return `${prefix}_${t}${rnd}`
}

export function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full / blocked — app still works in memory
  }
}

export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))

/** Latin digits → Bengali digits (০১২৩৪৫৬৭৮৯) for all visible numbers. */
export const bn = (v) => String(v).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])

/** Deterministic-friendly Fisher-Yates; returns a NEW array. */
export function shuffle(list) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export const HOUR = 3600000

/** Discipline score: 40% tasks + 40% rules + 20% pledge (0–100). */
export function disciplineScore({ taskPct = 0, rulesDone = 0, rulesTotal = 5, signed = false }) {
  const score =
    (clamp(Number(taskPct) || 0, 0, 100) * 0.4 +
      (clamp(Number(rulesDone) || 0, 0, rulesTotal) / rulesTotal) * 40 +
      (signed ? 20 : 0))
  return Math.round(clamp(score, 0, 100))
}

/** Days remaining until the HSC final target. */
export function countdownDays(target = '2028-06-18', from = todayKey()) {
  return Math.max(0, daysBetween(from, target))
}

/** Gamification levels — derived from real activity, no extra storage. */
export const LEVELS = [
  { min: 0, title: 'নবীন যোদ্ধা', emoji: '🌱' },
  { min: 250, title: 'অনুশীলনী', emoji: '📘' },
  { min: 600, title: 'একাগ্র সাধক', emoji: '🔥' },
  { min: 1100, title: 'শৃঙ্খলাবান', emoji: '⚔️' },
  { min: 1800, title: 'ডিসিপ্লিন মাস্টার', emoji: '👑' },
]

export function levelFor(xp) {
  let idx = 0
  LEVELS.forEach((l, i) => {
    if (xp >= l.min) idx = i
  })
  const cur = LEVELS[idx]
  const next = LEVELS[idx + 1] || null
  const span = next ? next.min - cur.min : 1
  return {
    index: idx,
    title: cur.title,
    emoji: cur.emoji,
    next: next ? next.min : null,
    pct: next ? Math.round(((xp - cur.min) / span) * 100) : 100,
  }
}
