import { useState } from 'react'
import {
  BookOpen,
  CheckCircle2,
  Clock,
  RefreshCw,
  Circle,
  Target,
  CalendarDays,
  AlertTriangle,
  TrendingUp,
  Rocket,
} from 'lucide-react'
import { HSC_SUBJECTS } from '../data/syllabus'
import { getTodayKey } from '../lib/dateUtils'
import {
  PHASE1_END_KEY,
  READY_BY_KEY,
  buildSubjectPlan,
  chapterClasses,
  dailyQuota,
  isFridayKey,
  daysBetween,
  formatDateBn,
  getCurrentPhase,
  getSubjectTodayTarget,
  isChapterDone,
  loadPlanSettings,
  savePlanSettings,
} from '../lib/studyPlan'

const STATUS_META = {
  not_started: {
    label: 'শুরু হয়নি',
    badge: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    icon: Circle,
  },
  in_progress: {
    label: 'চলমান',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    icon: Clock,
  },
  completed: {
    label: 'সম্পন্ন',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    icon: CheckCircle2,
  },
  revision: {
    label: 'রিভিশন',
    badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
    icon: RefreshCw,
  },
}

const ORDER = ['not_started', 'in_progress', 'completed', 'revision']

const PACE_META = {
  behind: {
    label: (t) => `${t.daysBehind} দিন পিছিয়ে`,
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/40',
    icon: AlertTriangle,
  },
  'on-track': {
    label: () => 'ঠিকঠাক চলছে',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    icon: TrendingUp,
  },
  ahead: {
    label: () => 'প্ল্যানের আগে এগিয়ে',
    badge: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
    icon: Rocket,
  },
  finished: {
    label: () => 'সিলেবাস শেষ',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    icon: CheckCircle2,
  },
  upcoming: {
    label: () => 'প্ল্যান শুরু হয়নি',
    badge: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    icon: CalendarDays,
  },
}

const PHASE_LABELS = {
  1: 'পর্যায় ১ — প্রথম পড়া + Math Solving',
  2: 'পর্যায় ২ — Revision (Analysis Roadmap) + বোর্ড প্রশ্ন',
  3: 'পর্যায় ৩ — Exam Batch: মডেল টেস্ট ও ফাইনাল প্রস্তুতি',
}

export default function SyllabusTracker({ progressMap, onUpdateStatus }) {
  const [selectedSubjectId, setSelectedSubjectId] = useState(HSC_SUBJECTS[0].id)
  const [planSettings, setPlanSettings] = useState(() => loadPlanSettings())
  const todayKey = getTodayKey()

  const subject = HSC_SUBJECTS.find((s) => s.id === selectedSubjectId) || HSC_SUBJECTS[0]
  const subjectPlan = buildSubjectPlan(subject, planSettings.startKey, planSettings.daysPerWeek)
  const planBySubjectId = {}
  const todayBySubjectId = {}
  for (const sub of HSC_SUBJECTS) {
    const plan = buildSubjectPlan(sub, planSettings.startKey, planSettings.daysPerWeek)
    planBySubjectId[sub.id] = plan
    todayBySubjectId[sub.id] = getSubjectTodayTarget(sub, plan, progressMap, todayKey)
  }

  const getSubjectStats = (sub) => {
    const done = sub.chapters.filter((ch) => isChapterDone(progressMap, ch.id)).length
    return { done, total: sub.chapters.length, pct: Math.round((done / sub.chapters.length) * 100) }
  }

  const cycleStatus = (chapterId) => {
    const current = progressMap[chapterId] || 'not_started'
    const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length]
    onUpdateStatus(chapterId, next)
  }

  const updateSettings = (patch) => {
    const next = { ...planSettings, ...patch }
    setPlanSettings(next)
    savePlanSettings(next)
  }

  const stats = getSubjectStats(subject)
  const allChapters = HSC_SUBJECTS.reduce((acc, s) => acc + s.chapters.length, 0)
  const allDone = HSC_SUBJECTS.reduce((acc, s) => acc + getSubjectStats(s).done, 0)
  const phase = getCurrentPhase(todayKey)
  const daysToPhase1 = Math.max(0, daysBetween(todayKey, PHASE1_END_KEY))
  const daysToReady = Math.max(0, daysBetween(todayKey, READY_BY_KEY))
  const subjectPlanLate = subjectPlan.finishKey > PHASE1_END_KEY
  const isFriday = isFridayKey(todayKey)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-bn text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            HSC 2028 বিজ্ঞান বিভাগ সিলেবাস ট্র্যাকার
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 font-bn">
            যেকোনো অধ্যায়ে ক্লিক করে স্ট্যাটাস পরিবর্তন করো: শুরু হয়নি → চলমান → সম্পন্ন → রিভিশন।
          </p>
        </div>
      </div>

      {/* ---- HSC 2028 target plan ---- */}
      <section className="rounded-2xl border border-blue-200 bg-blue-50/70 dark:border-blue-900/60 dark:bg-blue-950/40 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-bold font-bn text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              HSC 2028 টার্গেট প্ল্যান
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-bn mt-1">
              {PHASE_LABELS[phase]} · লক্ষ্য: ৩১ ডিসে ২০২৭-এর মধ্যে পুরো সিলেবাসের প্রথম পড়া শেষ, এরপর রিভিশন ও বোর্ড প্রশ্ন। Hulkenstein Master Plan কাঠামো: Basic Classes → Math Solving → Revision → Exam Batch — প্রতিদিন ২টা বিষয়, শুক্রবার নোট রিভিশন + সাপ্তাহিক এক্সাম।
            </p>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-600 text-white">
            প্রথম পড়া শেষ হতে বাকি {daysToPhase1} দিন
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3 text-center">
          <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800 px-3 py-2.5">
            <p className="text-lg font-extrabold text-blue-700 dark:text-blue-300">{allDone}/{allChapters}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bn">অধ্যায় সম্পন্ন / রিভিশন</p>
          </div>
          <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800 px-3 py-2.5">
            <p className="text-lg font-extrabold text-blue-700 dark:text-blue-300">{daysToReady} দিন</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bn">পরীক্ষার জন্য তৈরি ({formatDateBn(READY_BY_KEY)})</p>
          </div>
          <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800 px-3 py-2.5">
            <p className="text-lg font-extrabold text-blue-700 dark:text-blue-300">{Math.round((allDone / allChapters) * 100)}%</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bn">সিলেবাস অগ্রগতি</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 font-bn flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            প্ল্যান শুরু
            <input
              type="date"
              value={planSettings.startKey}
              max={PHASE1_END_KEY}
              onChange={(e) => {
                if (e.target.value) updateSettings({ startKey: e.target.value })
              }}
              className="rounded-lg border border-blue-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:border-blue-500 focus:outline-none"
            />
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 font-bn flex items-center gap-2">
            গতি
            <select
              value={planSettings.daysPerWeek}
              onChange={(e) => updateSettings({ daysPerWeek: Number(e.target.value) })}
              className="rounded-lg border border-blue-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:border-blue-500 focus:outline-none"
              aria-label="সপ্তাহে প্রতিটা বিষয় কয় দিন পড়বে"
            >
              {[2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>সপ্তাহে {n} দিন / বিষয়</option>
              ))}
            </select>
          </label>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bn">
            ক্লাস সংখ্যা Hulkenstein Master Plan Routine (PDF) থেকে; ★ = বোর্ডে অধ্যায়ের গুরুত্ব (CQ/MCQ বিশ্লেষণ)।
          </p>
        </div>
      </section>

      {/* ---- today's targets ---- */}
      <section>
        <h3 className="font-bold font-bn text-slate-900 dark:text-white flex items-center gap-2 mb-3">
          <CalendarDays className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          আজকের প্ল্যান অনুযায়ী
        </h3>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {HSC_SUBJECTS.map((sub) => {
            const t = todayBySubjectId[sub.id]
            const pace = PACE_META[t.status] || PACE_META['on-track']
            const PaceIcon = pace.icon
            const active = sub.id === selectedSubjectId
            return (
              <button
                key={sub.id}
                onClick={() => setSelectedSubjectId(sub.id)}
                className={`text-left rounded-xl border p-3.5 transition ${
                  active
                    ? 'border-blue-600 bg-blue-50 shadow-sm dark:border-blue-500 dark:bg-blue-500/15'
                    : 'border-slate-200 bg-white hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                    {sub.code}
                  </span>
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold font-bn ${pace.badge}`}>
                    <PaceIcon className="h-3 w-3" />
                    {pace.label(t)}
                  </span>
                </div>
                <p className="mt-2 text-xs font-semibold font-bn text-slate-800 dark:text-slate-100">
                  {sub.name}
                </p>
                {t.status === 'finished' ? (
                  <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-bn">
                    সব অধ্যায় সম্পন্ন — এখন রিভিশন + বোর্ড প্রশ্নে মনোযোগ দাও।
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-bn">
                    অধ্যায় {t.current.chapter.no}: {t.current.chapter.title}
                    <span className="block mt-0.5 text-blue-700 dark:text-blue-300 font-semibold">
                      {isFriday
                        ? 'শুক্রবার: নোট রিভিশন + Suggestion-এর গুরুত্বপূর্ণ প্রশ্ন + সাপ্তাহিক এক্সাম'
                        : `আজকের কোটা: ~${dailyQuota(t.current.chapter)}টি ক্লাস/টপিক`}
                    </span>
                  </p>
                )}
              </button>
            )
          })}
        </div>
      </section>

      {/* ---- subject switcher ---- */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {HSC_SUBJECTS.map((sub) => {
          const st = getSubjectStats(sub)
          const active = sub.id === selectedSubjectId
          return (
            <button
              key={sub.id}
              onClick={() => setSelectedSubjectId(sub.id)}
              className={`text-left rounded-xl border p-3.5 transition ${
                active
                  ? 'border-blue-600 bg-blue-50 shadow-sm dark:border-blue-500 dark:bg-blue-500/15'
                  : 'border-slate-200 bg-slate-50/80 hover:border-blue-300 hover:bg-white dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
                  }`}
                >
                  {sub.code}
                </span>
                <span className={`text-xs font-bold ${active ? 'text-blue-700 dark:text-blue-300' : 'text-slate-600 dark:text-slate-300'}`}>
                  {st.pct}%
                </span>
              </div>
              <p className={`mt-2.5 text-xs font-semibold font-bn truncate ${active ? 'text-slate-900 dark:text-white' : 'text-slate-800 dark:text-slate-200'}`}>
                {sub.name}
              </p>
              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${sub.color} transition-all duration-300`}
                  style={{ width: `${st.pct}%` }}
                />
              </div>
            </button>
          )
        })}
      </div>

      {/* ---- selected subject chapters ---- */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-lg font-bold font-bn text-slate-900 dark:text-white">{subject.name}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{subject.enName}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bn mt-1">
              মোট {subjectPlan.totalClasses}টি ক্লাস ({subjectPlan.totalLectures} লেকচার + {subject.chapters.reduce((a, c) => a + (c.solving || 0), 0)} সলভিং) · {subjectPlan.totalDays} স্টাডি-দিন · প্ল্যান অনুযায়ী শেষ {formatDateBn(subjectPlan.finishKey)}
              {subjectPlanLate && (
                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/40 px-2 py-0.5 text-[10px] font-bold">
                  <AlertTriangle className="h-3 w-3" />
                  ২০২৭ শেষ হওয়ার আগেই শেষ হচ্ছে না — গতি বাড়াও বা শুরু তারিখ এগিয়ে নাও
                </span>
              )}
            </p>
          </div>
          <div className="text-right">
            <span className="text-2xl font-extrabold text-blue-600 dark:text-emerald-400">{stats.pct}%</span>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bn">
              {stats.done} / {stats.total} অধ্যায় সম্পন্ন
            </p>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {subject.chapters.map((ch, idx) => {
            const status = progressMap[ch.id] || 'not_started'
            const meta = STATUS_META[status] || STATUS_META.not_started
            const Icon = meta.icon
            const row = subjectPlan.rows[idx]
            const behindDays =
              !isChapterDone(progressMap, ch.id) && todayKey > row.planEndKey
                ? daysBetween(row.planEndKey, todayKey)
                : 0
            return (
              <button
                key={ch.id}
                onClick={() => cycleStatus(ch.id)}
                aria-label={`অধ্যায় ${ch.no}: ${ch.title} — ${meta.label}`}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left hover:border-blue-400 shadow-xs dark:border-slate-800 dark:bg-slate-950/70 dark:hover:border-blue-500/60 transition group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">অধ্যায় {ch.no}</span>
                    <p className="text-sm font-semibold font-bn text-slate-900 dark:text-slate-100 break-words group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">
                      {ch.title}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{ch.en}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bn mt-1.5 leading-relaxed">
                    <span className="text-amber-500" title="বোর্ডে অধ্যায়ের গুরুত্ব">{'★'.repeat(ch.priority || 1)}</span>{' '}
                    <Target className="inline h-3 w-3 mr-1 text-blue-600 dark:text-blue-400" />
                    লক্ষ্য: {ch.days} দিনে শেষ · {chapterClasses(ch)}টি ক্লাস ({ch.lectures} লেকচার{ch.solving ? ` + ${ch.solving} সলভিং` : ''}) · দিনে ~{dailyQuota(ch)}টি · শেষ {formatDateBn(row.planEndKey)}
                    {behindDays > 0 && (
                      <span className="ml-1.5 inline-flex items-center gap-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/40 px-1.5 py-px text-[10px] font-bold">
                        <AlertTriangle className="h-3 w-3" />
                        {behindDays} দিন পিছিয়ে
                      </span>
                    )}
                  </p>
                </div>
                <span className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold font-bn ${meta.badge}`}>
                  <Icon className="h-3.5 w-3.5" />
                  {meta.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
