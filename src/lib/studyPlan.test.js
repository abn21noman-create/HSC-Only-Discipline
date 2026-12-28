import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  addDaysKey,
  daysBetween,
  formatDateBn,
  getCurrentPhase,
  dailyQuota,
  chapterClasses,
  isFridayKey,
  buildSubjectPlan,
  getSubjectTodayTarget,
  loadPlanSettings,
  savePlanSettings,
  isValidKey,
} from './studyPlan.js'

const fakeSubject = {
  id: 'test',
  chapters: [
    { id: 't-1', no: 1, lectures: 10, days: 5 },
    { id: 't-2', no: 2, lectures: 9, days: 5 },
  ],
}

test('addDaysKey crosses month, year and leap day', () => {
  assert.equal(addDaysKey('2027-12-31', 1), '2028-01-01')
  assert.equal(addDaysKey('2028-02-28', 1), '2028-02-29')
  assert.equal(addDaysKey('2027-02-28', 1), '2027-03-01')
  assert.equal(addDaysKey('2027-01-01', -1), '2026-12-31')
})

test('daysBetween counts calendar days', () => {
  assert.equal(daysBetween('2026-12-28', '2027-12-31'), 368)
  assert.equal(daysBetween('2027-12-31', '2026-12-28'), -368)
  assert.equal(daysBetween('2027-06-15', '2027-06-15'), 0)
})

test('formatDateBn renders Bangla month names', () => {
  assert.equal(formatDateBn('2027-12-31'), '31 ডিসে 2027')
  assert.equal(formatDateBn('2028-04-15'), '15 এপ্রিল 2028')
  assert.equal(formatDateBn('bad'), '—')
})

test('isValidKey rejects malformed keys', () => {
  assert.equal(isValidKey('2027-12-31'), true)
  assert.equal(isValidKey('2027-13-01'), false)
  assert.equal(isValidKey('31-12-2027'), false)
  assert.equal(isValidKey(undefined), false)
})

test('phase boundaries', () => {
  assert.equal(getCurrentPhase('2027-12-31'), 1)
  assert.equal(getCurrentPhase('2028-01-01'), 2)
  assert.equal(getCurrentPhase('2028-03-31'), 2)
  assert.equal(getCurrentPhase('2028-04-01'), 3)
})

test('dailyQuota rounds up, minimum 1', () => {
  assert.equal(dailyQuota({ lectures: 13, days: 10 }), 2)
  assert.equal(dailyQuota({ lectures: 18, days: 15 }), 2)
  assert.equal(dailyQuota({ lectures: 5, days: 5 }), 1)
  assert.equal(dailyQuota({}), 1)
})

test('chapterClasses adds solving classes; quota uses the total', () => {
  assert.equal(chapterClasses({ lectures: 5, solving: 1 }), 6)
  assert.equal(chapterClasses({ lectures: 3 }), 3)
  assert.equal(chapterClasses({}), 0)
  assert.equal(dailyQuota({ lectures: 5, solving: 1, days: 9 }), 1)
  assert.equal(dailyQuota({ lectures: 5, solving: 1, days: 4 }), 2)
})

test('isFridayKey detects Fridays (local calendar)', () => {
  // 2027-01-01 is a Friday; 2027-01-02 is a Saturday.
  assert.equal(isFridayKey('2027-01-01'), true)
  assert.equal(isFridayKey('2027-01-02'), false)
  assert.equal(isFridayKey('junk'), false)
})

test('buildSubjectPlan at daily pace (7/week) is consecutive', () => {
  const plan = buildSubjectPlan(fakeSubject, '2027-01-01', 7)
  assert.equal(plan.totalDays, 10)
  assert.equal(plan.totalLectures, 19)
  assert.equal(plan.rows[0].planStartKey, '2027-01-01')
  assert.equal(plan.rows[0].planEndKey, '2027-01-05')
  assert.equal(plan.rows[1].planStartKey, '2027-01-06')
  assert.equal(plan.rows[1].planEndKey, '2027-01-10')
  assert.equal(plan.finishKey, '2027-01-10')
})

test('buildSubjectPlan at 3/week spreads calendar windows', () => {
  const plan = buildSubjectPlan(fakeSubject, '2027-01-01', 3)
  // chapter 1: study-days 0..4 -> offsets 0..floor(4*7/3)=9
  assert.equal(plan.rows[0].planStartKey, '2027-01-01')
  assert.equal(plan.rows[0].planEndKey, '2027-01-10')
  // chapter 2 starts at study-day 5 -> offset floor(5*7/3)=11
  assert.equal(plan.rows[1].planStartKey, '2027-01-12')
  // ends at study-day 9 -> offset floor(9*7/3)=21
  assert.equal(plan.rows[1].planEndKey, '2027-01-22')
})

test('today target: on-track inside the window', () => {
  const plan = buildSubjectPlan(fakeSubject, '2027-01-01', 7)
  const t = getSubjectTodayTarget(fakeSubject, plan, {}, '2027-01-03')
  assert.equal(t.status, 'on-track')
  assert.equal(t.current.chapter.id, 't-1')
})

test('today target: behind after planned end, with days count', () => {
  const plan = buildSubjectPlan(fakeSubject, '2027-01-01', 7)
  const t = getSubjectTodayTarget(fakeSubject, plan, {}, '2027-01-08')
  assert.equal(t.status, 'behind')
  assert.equal(t.current.chapter.id, 't-1')
  assert.equal(t.daysBehind, 3) // planned end 2027-01-05
})

test('today target: ahead when scheduled chapter already done', () => {
  const plan = buildSubjectPlan(fakeSubject, '2027-01-01', 7)
  const t = getSubjectTodayTarget(fakeSubject, plan, { 't-1': 'completed' }, '2027-01-03')
  assert.equal(t.status, 'ahead')
  assert.equal(t.current.chapter.id, 't-2')
})

test('today target: finished and upcoming', () => {
  const plan = buildSubjectPlan(fakeSubject, '2027-01-01', 7)
  const done = getSubjectTodayTarget(fakeSubject, plan, { 't-1': 'completed', 't-2': 'revision' }, '2027-01-03')
  assert.equal(done.status, 'finished')
  const upcoming = getSubjectTodayTarget(fakeSubject, plan, {}, '2026-12-01')
  assert.equal(upcoming.status, 'upcoming')
})

test('plan settings round-trip with defaults', () => {
  const store = new Map()
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
  }
  const initial = loadPlanSettings(storage)
  assert.match(initial.startKey, /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(initial.daysPerWeek, 3)
  savePlanSettings({ startKey: '2027-02-01', daysPerWeek: 4 }, storage)
  const loaded = loadPlanSettings(storage)
  assert.equal(loaded.startKey, '2027-02-01')
  assert.equal(loaded.daysPerWeek, 4)
  // corrupt values fall back safely
  savePlanSettings({ startKey: 'junk', daysPerWeek: 99 }, storage)
  const fixed = loadPlanSettings(storage)
  assert.match(fixed.startKey, /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(fixed.daysPerWeek, 7)
})
