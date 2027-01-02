// Task logic — lives here ONCE, used identically for localStorage loads and
// cloud hydration (the old code had two diverging copies).

import { DEFAULT_TASKS, FINAL_DAILY_ROUTINE } from '../data/syllabus.js'

export const ROUTINE_TITLES = new Set(FINAL_DAILY_ROUTINE.map((item) => item.title))

/**
 * Keep only today's tasks + still-pending carry-overs; recompute the missed
 * flag; drop corrupted (null/undefined) entries. Never returns null items.
 */
export function normalizeTasks(rawTasks, today) {
  const list = Array.isArray(rawTasks) ? rawTasks : DEFAULT_TASKS
  return list
    .filter(Boolean)
    .filter((t) => !t.completed || !t.taskDate || t.taskDate === today)
    .map((t) => {
      if (!t.taskDate) return { ...t, taskDate: today, missed: Boolean(t.missed) }
      if (t.taskDate < today && !t.completed) return { ...t, missed: true }
      return t
    })
}

/** Remove duplicate copies of routine tasks (legacy loader created several). */
export function dedupeRoutineCopies(tasks) {
  const seen = new Set()
  return tasks.filter((t) => {
    if (!t || !ROUTINE_TITLES.has(t.title)) return true
    const key = `${t.title}|${t.taskDate}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * Merge cloud + local task lists.
 * Cloud is source of truth for existing rows; local-only rows (created
 * offline / before login) are returned separately so the caller can push
 * them up — signing in never wipes offline progress.
 */
export function mergeTaskLists(cloudTasks, localTasks, today) {
  const cloud = dedupeRoutineCopies(normalizeTasks(cloudTasks, today))
  const keyOf = (t) => `${t.title}|${t.completed}|${t.taskDate}`
  const keys = new Set(cloud.map(keyOf))
  const localOnly = normalizeTasks(localTasks, today).filter(
    (t) => t && (!t.completed || t.taskDate === today) && !keys.has(keyOf(t))
  )
  return { cloud, localOnly }
}
