// Discipline score: 40% today's tasks + 40% daily rules + 20% pledge.

import { DEFAULT_DISCIPLINE_RULES } from '../data/syllabus.js'

export function disciplineScore({ taskPct, checkedRulesCount, pledgeSigned }) {
  const total = Math.max(1, DEFAULT_DISCIPLINE_RULES.length)
  return Math.min(
    100,
    Math.round(taskPct * 0.4 + (checkedRulesCount / total) * 40 + (pledgeSigned ? 20 : 0))
  )
}
