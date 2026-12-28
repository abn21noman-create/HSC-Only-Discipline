import { getTodayKey } from './dateUtils.js'

// HSC 2028 study-plan phases (NCTB: full syllabus; exam expected Apr–Jun 2028).
// Phase 1: first reading complete by 31 Dec 2027.
// Phase 2: revision + board questions (Jan–Mar 2028).
// Phase 3: model tests / final preparation (from 1 Apr 2028, ready by 15 Apr).
export const PHASE1_END_KEY = '2027-12-31'
export const REVISION_END_KEY = '2028-03-31'
export const READY_BY_KEY = '2028-04-15'

const PLAN_STORAGE_KEY = 'hsc2028_study_plan_v1'
export const DEFAULT_DAYS_PER_WEEK = 3

const MONTHS_BN = [
  'জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে',
]

const KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/

export function isValidKey(key) {
  if (typeof key !== 'string') return false
  const m = KEY_RE.exec(key)
  if (!m) return false
  const month = Number(m[2])
  const day = Number(m[3])
  return month >= 1 && month <= 12 && day >= 1 && day <= 31
}

function keyToUtcMs(key) {
  const [, y, mo, d] = KEY_RE.exec(key)
  return Date.UTC(Number(y), Number(mo) - 1, Number(d))
}

export function addDaysKey(key, n) {
  const date = new Date(keyToUtcMs(key) + n * 86400000)
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const d = String(date.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// Days from a -> b (b - a). Positive when b is after a.
export function daysBetween(a, b) {
  return Math.round((keyToUtcMs(b) - keyToUtcMs(a)) / 86400000)
}

// '2027-12-31' -> '31 ডিসে 2027'
export function formatDateBn(key) {
  if (!isValidKey(key)) return '—'
  const [, y, mo, d] = KEY_RE.exec(key)
  return `${Number(d)} ${MONTHS_BN[Number(mo) - 1]} ${y}`
}

export function getCurrentPhase(todayKey = getTodayKey()) {
  if (todayKey <= PHASE1_END_KEY) return 1
  if (todayKey <= REVISION_END_KEY) return 2
  return 3
}

// Total course classes for a chapter (Basic lectures + Math Solving classes).
export function chapterClasses(chapter) {
  return (Number(chapter?.lectures) || 0) + (Number(chapter?.solving) || 0)
}

// Classes to cover per study-day for a chapter (at least 1).
export function dailyQuota(chapter) {
  const days = Number(chapter?.days) || 1
  return Math.max(1, Math.ceil(chapterClasses(chapter) / days))
}

// Master Plan rhythm: Friday is revision + weekly exam day (no new classes).
export function isFridayKey(key) {
  if (!isValidKey(key)) return false
  const [, y, mo, d] = KEY_RE.exec(key)
  return new Date(Number(y), Number(mo) - 1, Number(d)).getDay() === 5
}

function clampDaysPerWeek(value) {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return DEFAULT_DAYS_PER_WEEK
  return Math.min(7, Math.max(1, n))
}

// Calendar offset (days after plan start) on which the i-th subject study-day
// (0-based) falls, when the subject is studied `daysPerWeek` days per week.
export function offsetForStudyDay(index, daysPerWeek) {
  return Math.floor((index * 7) / clampDaysPerWeek(daysPerWeek))
}

// Build the planned window (start/end calendar dates) for every chapter of a
// subject, chapters in order, at the given weekly pace.
export function buildSubjectPlan(subject, planStartKey, daysPerWeek = DEFAULT_DAYS_PER_WEEK) {
  const startKey = isValidKey(planStartKey) ? planStartKey : getTodayKey()
  const dpw = clampDaysPerWeek(daysPerWeek)
  let cursor = 0 // next unallocated subject study-day (0-based)
  let totalLectures = 0
  let totalClasses = 0
  const rows = (subject.chapters || []).map((chapter) => {
    const days = Math.max(1, Number(chapter.days) || 1)
    totalLectures += Number(chapter.lectures) || 0
    totalClasses += chapterClasses(chapter)
    const planStart = addDaysKey(startKey, offsetForStudyDay(cursor, dpw))
    const planEnd = addDaysKey(startKey, offsetForStudyDay(cursor + days - 1, dpw))
    cursor += days
    return { chapter, planStartKey: planStart, planEndKey: planEnd }
  })
  return {
    rows,
    totalDays: cursor,
    totalLectures,
    totalClasses,
    finishKey: rows.length ? rows[rows.length - 1].planEndKey : startKey,
  }
}

const DONE_STATUSES = new Set(['completed', 'revision'])
export const isChapterDone = (progressMap, chapterId) =>
  DONE_STATUSES.has(progressMap?.[chapterId] || 'not_started')

// Pace for one subject today: finished | ahead | on-track | behind | upcoming.
export function getSubjectTodayTarget(subject, plan, progressMap, todayKey = getTodayKey()) {
  const rows = plan?.rows || []
  const doneCount = rows.filter((r) => isChapterDone(progressMap, r.chapter.id)).length
  if (rows.length === 0 || doneCount === rows.length) {
    return { status: 'finished', current: null, scheduled: null, daysBehind: 0, doneCount, total: rows.length }
  }
  const current = rows.find((r) => !isChapterDone(progressMap, r.chapter.id))
  let scheduled = rows.find((r) => todayKey >= r.planStartKey && todayKey <= r.planEndKey) || null
  if (!scheduled && todayKey > rows[rows.length - 1].planEndKey) {
    scheduled = rows[rows.length - 1]
  }
  let status
  if (todayKey < rows[0].planStartKey) status = 'upcoming'
  else if (scheduled && isChapterDone(progressMap, scheduled.chapter.id)) status = 'ahead'
  else if (todayKey > current.planEndKey) status = 'behind'
  else status = 'on-track'
  return {
    status,
    current,
    scheduled,
    daysBehind: status === 'behind' ? daysBetween(current.planEndKey, todayKey) : 0,
    doneCount,
    total: rows.length,
  }
}

// Today's target info for every subject (for dashboard + syllabus tab).
export function getTodayTargets(subjects, settings, progressMap, todayKey = getTodayKey()) {
  const startKey = settings?.startKey
  const dpw = settings?.daysPerWeek
  return (subjects || []).map((subject) => {
    const plan = buildSubjectPlan(subject, startKey, dpw)
    const target = getSubjectTodayTarget(subject, plan, progressMap, todayKey)
    return { subject, plan, target }
  })
}

// ---- persisted plan settings (plan start date + weekly pace) ----
function defaultStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null
  } catch {
    return null
  }
}

export function loadPlanSettings(storage = defaultStorage()) {
  const fallback = { startKey: getTodayKey(), daysPerWeek: DEFAULT_DAYS_PER_WEEK }
  if (!storage) return fallback
  try {
    const raw = storage.getItem(PLAN_STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return {
      startKey: isValidKey(parsed?.startKey) ? parsed.startKey : fallback.startKey,
      daysPerWeek: parsed?.daysPerWeek ? clampDaysPerWeek(parsed.daysPerWeek) : fallback.daysPerWeek,
    }
  } catch {
    return fallback
  }
}

export function savePlanSettings(settings, storage = defaultStorage()) {
  if (!storage) return
  try {
    storage.setItem(
      PLAN_STORAGE_KEY,
      JSON.stringify({
        startKey: isValidKey(settings?.startKey) ? settings.startKey : getTodayKey(),
        daysPerWeek: clampDaysPerWeek(settings?.daysPerWeek),
      })
    )
  } catch {
    // storage full/blocked — plan still works in-memory
  }
}
