import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { SUBJECTS, TOTAL_CHAPTERS } from '../data/curriculum'
import { bn } from '../core/util'
import { useApp } from '../core/store'
import { Bar, PageHeader, Seg } from '../ui/kit'

const STATUSES = [
  { value: 'not_started', label: 'শুরু হয়নি' },
  { value: 'in_progress', label: 'চলছে' },
  { value: 'completed', label: 'শেষ ✅' },
  { value: 'revision', label: 'রিভিশন 🔁' },
]
const TONE = {
  in_progress: 'var(--warn)',
  completed: 'var(--ok)',
  revision: 'var(--accent)',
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

  const totalPct = Math.round((stats.totalDone / TOTAL_CHAPTERS) * 100)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="সিলেবাস"
        title="সিলেবাস ট্র্যাকার"
        sub={`${bn(SUBJECTS.length)} বিষয় · ${bn(TOTAL_CHAPTERS)} অধ্যায় — ${bn(stats.totalDone)}টা শেষ`}
        right={<span className="num text-2xl font-extrabold text-[color:var(--accent-strong)]">{bn(totalPct)}%</span>}
      />

      <section className="card p-5">
        <div className="mb-2 flex justify-between text-xs font-bold text-[color:var(--text-2)]">
          <span>মোট অগ্রগতি</span>
          <span className="num">{bn(stats.totalDone)}/{bn(TOTAL_CHAPTERS)} অধ্যায়</span>
        </div>
        <Bar pct={totalPct} />
      </section>

      <div className="space-y-3">
        {stats.perSubject.map((s) => {
          const open = openId === s.id
          return (
            <div key={s.id} className="card overflow-hidden">
              <button onClick={() => setOpenId(open ? null : s.id)} className="flex w-full items-center gap-3 p-4 text-left">
                {open ? (
                  <ChevronDown className="h-4 w-4 shrink-0 text-[color:var(--accent)]" />
                ) : (
                  <ChevronRight className="h-4 w-4 shrink-0 text-[color:var(--muted)]" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">{s.name}</p>
                  <p className="num mt-0.5 text-xs text-[color:var(--muted)]">
                    {bn(s.done)}/{bn(s.chapters.length)} শেষ{s.live > 0 ? ` · ${bn(s.live)}টা চলছে` : ''}
                  </p>
                </div>
                <span className="num text-sm font-extrabold text-[color:var(--text-2)]">{bn(s.pct)}%</span>
              </button>
              {open && (
                <div className="px-4 pb-4">
                  <div className="mb-3"><Bar pct={s.pct} tone="var(--accent)" /></div>
                  <div className="space-y-2">
                    {s.chapters.map((c) => {
                      const st = state.track[c.id] || 'not_started'
                      return (
                        <div key={c.id} className="row-item flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                          <p className="min-w-0 text-sm font-bold text-[color:var(--text-2)]">
                            <span className="num mr-1.5 text-[color:var(--muted)]">{bn(c.no)}.</span>
                            {c.title}
                          </p>
                          <Seg size="sm" value={st} onChange={(v) => commands.setTrack(c.id, v)} options={STATUSES} />
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
