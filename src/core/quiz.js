// Quiz logic — validators, sanitizing, key-stripping, grading.
// The answer key never travels to participants (host-authoritative).

import { shuffle } from './util'

export function isValidMcq(q) {
  if (!q || typeof q !== 'object') return false
  if (typeof q.id !== 'string' || !q.id) return false
  if (typeof q.subject !== 'string' || !q.subject) return false
  if (typeof q.q !== 'string' || !q.q.trim()) return false
  if (!Array.isArray(q.options) || q.options.length !== 4) return false
  if (q.options.some((o) => typeof o !== 'string' || !o.trim())) return false
  if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) return false
  return true
}

export function isValidCq(c) {
  if (!c || typeof c !== 'object') return false
  if (typeof c.stem !== 'string' || !c.stem.trim()) return false
  if (!c.parts || typeof c.parts !== 'object') return false
  return true
}

/** Corrupted/hand-edited entries are dropped, never rendered. */
export function cleanMcqs(list) {
  return Array.isArray(list) ? list.filter(isValidMcq) : []
}

export function cleanCqs(list) {
  return Array.isArray(list) ? list.filter(isValidCq) : []
}

/** Public payload — answers stripped before ANY broadcast. */
export function stripKey(questions) {
  return questions.map(({ answer, ...rest }) => rest)
}

/** Grade raw answer pairs [[questionId, chosenIdx]] against the keyed set. */
export function grade(pairs, keyed) {
  const byId = new Map(Array.isArray(pairs) ? pairs.filter((p) => Array.isArray(p)) : [])
  return keyed.reduce((acc, q) => (byId.get(q.id) === q.answer ? acc + 1 : acc), 0)
}

export const pickQuestions = (pool, n) => shuffle(pool).slice(0, Math.max(1, n))
