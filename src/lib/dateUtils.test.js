import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toDateKey, computeStreak, getLast7DaysFocus } from './dateUtils.js'

const at = (daysAgo, hour = 12) => {
  const d = new Date()
  d.setHours(hour, 0, 0, 0)
  d.setDate(d.getDate() - daysAgo)
  return d.toISOString()
}

test('toDateKey uses local date components', () => {
  // 2026-01-05 00:30 local — in UTC+6 this is still 2026-01-04 in UTC,
  // so a toISOString-based key would be off by one day.
  assert.equal(toDateKey(new Date(2026, 0, 5, 0, 30)), '2026-01-05')
  assert.equal(toDateKey(new Date(2026, 11, 31, 23, 59)), '2026-12-31')
})

test('computeStreak: empty sessions -> 0', () => {
  assert.equal(computeStreak([]), 0)
  assert.equal(computeStreak([{ subject: 'x' }]), 0)
})

test('computeStreak: today + yesterday + gap -> 2', () => {
  const sessions = [
    { completedAt: at(0) },
    { completedAt: at(1) },
    { completedAt: at(3) },
    { completedAt: at(3, 18) },
  ]
  assert.equal(computeStreak(sessions), 2)
})

test('computeStreak: no session today but yesterday counts', () => {
  const sessions = [{ completedAt: at(1) }, { completedAt: at(2) }]
  assert.equal(computeStreak(sessions), 2)
})

test('computeStreak: last session 2+ days ago -> 0', () => {
  assert.equal(computeStreak([{ completedAt: at(2) }]), 0)
})

test('getLast7DaysFocus: sums per day, ignores older than 7 days', () => {
  const sessions = [
    { minutes: 25, completedAt: at(0) },
    { minutes: 50, completedAt: at(1) },
    { minutes: 10, completedAt: at(1, 18) },
    { minutes: 90, completedAt: at(8) },
    { minutes: 5 },
  ]
  const days = getLast7DaysFocus(sessions)
  assert.equal(days.length, 7)
  assert.equal(days[6].minutes, 25)
  assert.equal(days[5].minutes, 60)
  assert.equal(days[0].minutes, 0)
  assert.equal(days[6].key, toDateKey(new Date()))
})
