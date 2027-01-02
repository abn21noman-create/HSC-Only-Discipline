import { useState } from 'react'
import { BookOpen, CheckCircle2, Clock, RefreshCw, Circle } from 'lucide-react'
import { HSC_SUBJECTS } from '../../data/syllabus'
import { useStore, useCommands } from '../../store/store'
import { Card } from '../../components/ui'

const STATUS_META = {
  not_started: {
    label: 'শুরু হয়নি',
    badge:
      'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    icon: Circle,
  },
  in_progress: {
    label: 'চলমান',
    badge:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    icon: Clock,
  },
  completed: {
    label: 'সম্পন্ন',
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    icon: CheckCircle2,
  },
  revision: {
    label: 'রিভিশন',
    badge:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
    icon: RefreshCw,
  },
}

const ORDER = ['not_started', 'in_progress', 'completed', 'revision']

export default function Syllabus() {
  const { state } = useStore()
  const commands = useCommands()
  const [selectedSubjectId, setSelectedSubjectId] = useState(HSC_SUBJECTS[0].id)
  const subject = HSC_SUBJECTS.find((s) => s.id === selectedSubjectId) || HSC_SUBJECTS[0]
  const progressMap = state.syllabusProgress

  const getSubjectStats = (sub) => {
    const done = sub.chapters.filter((ch) => {
      const st = progressMap[ch.id]
      return st === 'completed' || st === 'revision'
    }).length
    return { done, total: sub.chapters.length, pct: Math.round((done / sub.chapters.length) * 100) }
  }

  const cycleStatus = (chapterId) => {
    const current = progressMap[chapterId] || 'not_started'
    const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length]
    commands.setChapter(chapterId, next)
  }

  const stats = getSubjectStats(subject)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          HSC 2028 বিজ্ঞান বিভাগ সিলেবাস ট্র্যাকার
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          যেকোনো অধ্যায়ে ক্লিক করে স্ট্যাটাস পরিবর্তন করো: শুরু হয়নি → চলমান → সম্পন্ন → রিভিশন।
        </p>
      </div>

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
                <span
                  className={`text-xs font-bold ${active ? 'text-blue-700 dark:text-blue-300' : 'text-slate-600 dark:text-slate-300'}`}
                >
                  {st.pct}%
                </span>
              </div>
              <p
                className={`mt-2.5 text-xs font-semibold truncate ${
                  active ? 'text-slate-900 dark:text-white' : 'text-slate-800 dark:text-slate-200'
                }`}
              >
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

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{subject.name}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{subject.enName}</p>
          </div>
          <div className="text-right">
            <span className="text-2xl font-extrabold text-blue-600 dark:text-emerald-400">{stats.pct}%</span>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {stats.done} / {stats.total} অধ্যায় সম্পন্ন
            </p>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {subject.chapters.map((ch) => {
            const status = progressMap[ch.id] || 'not_started'
            const meta = STATUS_META[status]
            const Icon = meta.icon
            return (
              <button
                key={ch.id}
                onClick={() => cycleStatus(ch.id)}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left hover:border-blue-400 shadow-xs dark:border-slate-800 dark:bg-slate-950/70 dark:hover:border-blue-500/60 transition group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
                      অধ্যায় {ch.no}
                    </span>
                    <p className="text-sm font-semibold truncate text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">
                      {ch.title}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{ch.en}</p>
                </div>
                <span
                  className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${meta.badge}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {meta.label}
                </span>
              </button>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
