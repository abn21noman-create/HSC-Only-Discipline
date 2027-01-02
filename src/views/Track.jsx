import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { SUBJECTS, TOTAL_CHAPTERS } from '../data/curriculum'
import { useApp } from '../core/store'
import { Bar, Empty, Seg } from '../ui/kit'

const STATUSES = [
  { value: 'not_started', label: 'শুরু হয়নি' },
  { value: 'in_progress', label: 'চলছে' },
  { value: 'completed', label: 'শেষ ✅' },
  { value: 'revision', label: 'রিভিশন 🔁' },
]
const TONE = {
  in_progress: 'bg-amber-400',
  completed: 'bg-emerald-500',
  revision: 'bg-fuchsia-500',
}

export default function Track() {
  const { state, commands } = useApp()
  const [openId, setOpenId] = useState(SUBJECTS[0]?.id)

  const stats = useMemo(() => {
    const perSubject = SUBJECTS.map((s) => {
      const done = s.chapters.filter((c) => {
        const st = state.track[c.id]
        return st === 'completed' || st === 'revision'
      }).length
      const live = s.chapters.filter((c) => state.track[c.id] === 'in_progress').length
      return { ...s, done, live, pct: Math.round((done / s.chapters.length) * 100) }
    })
    const totalDone = perSubject.reduce((acc, s) => acc + s.done, 0)
    return { perSubject, totalDone }
  }, [state.track])

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">সিলেবাস ট্র্যাকার</h1>
        <p className="text-xs text-slate-500 dark:text-violet-200/60">
          ৯ বিষয় · ৭০ অধ্যায় — {stats.totalDone}টা শেষ, {Math.round((stats.totalDone / TOTAL_CHAPTERS) * 100)}% সম্পন্ন
        </p>
      </div>

      <div className="glass rounded-3xl p-5">
        <div className="mb-2 flex justify-between text-sm font-bold text-slate-700 dark:text-violet-100">
          <span>মোট অগ্রগতি</span>
          <span>{Math.round((stats.totalDone / TOTAL_CHAPTERS) * 100)}%</span>
        </div>
        <Bar pct={(stats.totalDone / TOTAL_CHAPTERS) * 100} tone="grad-brand" />
      </div>

      <div className="space-y-3">
        {stats.perSubject.map((s) => {
          const open = openId === s.id
          return (
            <div key={s.id} className="glass rounded-3xl overflow-hidden">
              <button
                onClick={() => setOpenId(open ? null : s.id)}
                className="flex w-full items-center gap-3 p-4 sm:p-5 text-left"
              >
                {open ? (
                  <ChevronDown className="h-5 w-5 shrink-0 text-violet-500" />
                ) : (
                  <ChevronRight className="h-5 w-5 shrink-0 text-violet-500" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-black text-slate-900 dark:text-white">{s.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-violet-200/60">
                    {s.done}/{s.chapters.length} শেষ
                    {s.live > 0 && ` · ${s.live}টা চলছে`}
                  </p>
                </div>
                <span className="text-sm font-black text-violet-600 dark:text-violet-300">{s.pct}%</span>
              </button>
              {open && (
                <div className="px-4 pb-4 sm:px-5 sm:pb-5 space-y-2">
                  <div className="mb-3">
                    <Bar pct={s.pct} tone="grad-brand" />
                  </div>
                  {s.chapters.length === 0 && <Empty>এই বইয়ের অধ্যায় শীঘ্রই আসছে।</Empty>}
                  {s.chapters.map((c) => {
                    const st = state.track[c.id] || 'not_started'
                    return (
                      <div
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-white/10 px-3.5 py-2.5"
                      >
                        <p className="text-sm font-bold text-slate-800 dark:text-violet-100 min-w-0">
                          <span className="text-slate-400 dark:text-violet-200/40 mr-1.5">{c.no}.</span>
                          {c.title}
                        </p>
                        <Seg
                          size="sm"
                          value={st}
                          onChange={(v) => commands.setTrack(c.id, v)}
                          options={STATUSES}
                        />
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
