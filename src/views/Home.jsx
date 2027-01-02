import { useMemo } from 'react'
import { AlarmClock, BookOpenCheck, DoorOpen, Flame, PenLine, ShieldCheck } from 'lucide-react'
import { EXAM_TARGET, ROUTINE_TITLES, RULES, SUBJECTS, TOTAL_CHAPTERS } from '../data/curriculum'
import { bn, disciplineScore, todayKey } from '../core/util'
import { useApp } from '../core/store'
import { Bar, Btn, PageHeader, Pill, Ring, Stat } from '../ui/kit'

export default function Home({ go }) {
  const { state, commands } = useApp()
  const today = todayKey()

  const metrics = useMemo(() => {
    const s = state
    const todays = s.study.filter((t) => t.day === today)
    const done = todays.filter((t) => t.done).length
    const taskPct = todays.length ? Math.round((done / todays.length) * 100) : 0
    const chapters = Object.values(s.track || {}).filter(
      (st) => st === 'completed' || st === 'revision'
    ).length
    const score = disciplineScore({
      taskPct,
      rulesDone: s.pledge.rules.length,
      signed: s.pledge.signed,
    })
    return {
      todays,
      done,
      taskPct,
      chapters,
      score,
      focusMin: s.focus.reduce((acc, x) => acc + (Number(x.minutes) || 0), 0),
      daysLeft: Math.max(0, Math.ceil((new Date(`${EXAM_TARGET}T00:00:00`) - new Date(`${today}T00:00:00`)) / 86400000)),
    }
  }, [state, today])

  const routineDone = state.study.filter((t) => ROUTINE_TITLES.has(t.title) && t.day === today && t.done).length
  const routineTotal = ROUTINE_TITLES.size
  const firstName = state.me?.user_metadata?.full_name?.split(' ')[0]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="HSC 2028 · বিজ্ঞান বিভাগ"
        title={firstName ? `স্বাগতম, ${firstName}` : 'শুধু শৃঙ্খলা, প্রতিদিন'}
        sub={`পরীক্ষার আর মাত্র ${bn(metrics.daysLeft)} দিন — আজকের কাজটাই সব।`}
        right={
          <div className="flex gap-2">
            <Pill tone="amber"><Flame className="h-3 w-3" /> {bn(state.fire.count)} দিনের স্ট্রিক</Pill>
          </div>
        }
      />

      {/* primary metric + supporting */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="card card-hover p-4 md:row-span-1">
          <p className="eyebrow">ডিসিপ্লিন স্কোর</p>
          <div className="mt-1 flex items-end gap-2">
            <p className="num grad-num text-[40px] font-extrabold leading-none tracking-tight">{bn(metrics.score)}</p>
            <span className="num pb-1 text-xs font-bold text-[color:var(--muted)]">/ ১০০</span>
          </div>
          <div className="mt-3"><Bar pct={metrics.score} /></div>
          <p className="mt-2 text-[11px] text-[color:var(--muted)]">
            {metrics.score >= 80 ? 'চমৎকার — ধরে রাখো' : metrics.score >= 50 ? 'ভালো যাচ্ছে, আর একটু' : 'আজ আরও চেষ্টা করো'}
          </p>
        </div>
        <Stat label="আজকের কাজ" value={`${bn(metrics.done)}/${bn(metrics.todays.length)}`} note={metrics.todays.length ? `${bn(metrics.taskPct)}% সম্পন্ন` : 'কাজ যোগ করো'} />
        <Stat label="ফোকাস সময়" value={`${bn(metrics.focusMin)}`} note="মিনিট (সব সেশন)" />
        <Stat label="অধ্যায় শেষ" value={`${bn(metrics.chapters)}/${bn(TOTAL_CHAPTERS)}`} note={`${bn(SUBJECTS.length)} বিষয় · ${bn(ROUTINE_TITLES.size)} রুটিন ব্লক`} />
      </div>

      {/* today — the doing panel */}
      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative grid place-items-center">
              <Ring pct={metrics.taskPct} size={76} />
              <div className="absolute text-center">
                <p className="num text-lg font-extrabold leading-none">{bn(metrics.taskPct)}%</p>
                <p className="text-[9px] font-bold text-[color:var(--muted)]">সম্পন্ন</p>
              </div>
            </div>
            <div>
              <p className="eyebrow">আজকের ড্রিল</p>
              <p className="mt-0.5 text-[15px] font-extrabold">
                {metrics.todays.length
                  ? `${bn(metrics.done)} / ${bn(metrics.todays.length)}টা কাজ শেষ · ${bn(routineDone)}/${bn(routineTotal)} রুটিন`
                  : 'আজকের তালিকা খালি'}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Btn tone="primary" size="sm" onClick={() => go('study')}>কাজ দেখো</Btn>
                <Btn tone="ghost" size="sm" onClick={() => go('focus')}><AlarmClock className="h-3.5 w-3.5" /> ফোকাস</Btn>
                <Btn tone="ghost" size="sm" onClick={() => go('bank')}><PenLine className="h-3.5 w-3.5" /> মক টেস্ট</Btn>
                <Btn tone="ghost" size="sm" onClick={() => go('pledge')}><ShieldCheck className="h-3.5 w-3.5" /> শপথ</Btn>
              </div>
            </div>
          </div>
          <Btn onClick={() => commands.loadRoutine()}>📅 আজকের রুটিন লোড</Btn>
        </div>
      </section>

      {/* jump links — quiet rows */}
      <div className="grid gap-3 sm:grid-cols-3">
        <button onClick={() => go('track')} className="card card-hover p-4 text-left">
          <BookOpenCheck className="h-[18px] w-[18px] text-[color:var(--accent)]" />
          <p className="mt-2 text-sm font-extrabold">সিলেবাস ট্র্যাকার</p>
          <p className="mt-0.5 text-xs text-[color:var(--muted)]">৯ বিষয় · ৭০ অধ্যায়</p>
          <div className="mt-3"><Bar pct={Math.round((metrics.chapters / TOTAL_CHAPTERS) * 100)} /></div>
        </button>
        <button onClick={() => go('rank')} className="card card-hover p-4 text-left">
          <Flame className="h-[18px] w-[18px] text-[color:var(--warn)]" />
          <p className="mt-2 text-sm font-extrabold">লিডারবোর্ড</p>
          <p className="mt-0.5 text-xs text-[color:var(--muted)]">শৃঙ্খলা স্কোরে তোমার অবস্থান</p>
        </button>
        <button onClick={() => go('hall')} className="card card-hover p-4 text-left">
          <DoorOpen className="h-[18px] w-[18px] text-[color:var(--accent)]" />
          <p className="mt-2 text-sm font-extrabold">পরীক্ষা হল</p>
          <p className="mt-0.5 text-xs text-[color:var(--muted)]">বন্ধুদের সাথে লাইভ পরীক্ষা</p>
        </button>
      </div>
    </div>
  )
}
