import { useMemo } from 'react'
import { AlarmClock, BookOpenCheck, Flame, ListChecks, PenLine, ShieldCheck } from 'lucide-react'
import { EXAM_TARGET, ROUTINE_TITLES, RULES, SUBJECTS, TOTAL_CHAPTERS } from '../data/curriculum'
import { disciplineScore, todayKey } from '../core/util'
import { useApp } from '../core/store'
import { Bar, Btn, Metric, Pill, Ring } from '../ui/kit'

function DayRing({ done, total }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="relative grid place-items-center">
      <Ring pct={pct} size={88} stroke={9} />
      <div className="absolute text-center">
        <p className="text-xl font-black text-slate-900 dark:text-white">{pct}%</p>
        <p className="text-[10px] font-bold text-slate-500 dark:text-violet-200/60">আজকের</p>
      </div>
    </div>
  )
}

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

  return (
    <div className="space-y-5">
      {/* hero */}
      <section className="glass rounded-3xl p-6 sm:p-8 grad-brand text-white relative overflow-hidden">
        <div className="relative z-10">
          <p className="text-xs font-bold uppercase tracking-widest text-white/80">HSC 2028 · শুধু শৃঙ্খলা</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-black leading-tight">
            {state.me?.user_metadata?.full_name
              ? `স্বাগতম, ${state.me.user_metadata.full_name}!`
              : 'পরীক্ষা কাছে — শৃঙ্খলাই এখন সব'}{' '}
            🔥
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">
              ⏳ পরীক্ষার আর মাত্র <b>{metrics.daysLeft}</b> দিন
            </span>
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">
              🔥 স্ট্রিক <b>{state.fire.count}</b> দিন
            </span>
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">
              📚 {metrics.chapters}/{TOTAL_CHAPTERS} অধ্যায় শেষ
            </span>
          </div>
        </div>
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-14 right-24 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
      </section>

      {/* metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Metric label="ডিসিপ্লিন স্কোর" value={`${metrics.score}`} note={metrics.score >= 80 ? 'চমৎকার! ধরে রাখো' : 'আজ আরও একটু চেষ্টা'} accent="violet" />
        <Metric label="আজকের কাজ" value={`${metrics.done}/${metrics.todays.length}`} note={metrics.todays.length ? `${metrics.taskPct}% সম্পন্ন` : 'কাজ যোগ করো'} accent="fuchsia" />
        <Metric label="ফোকাস সময়" value={`${metrics.focusMin} মি`} note="সব সেশন মিলিয়ে" accent="amber" />
        <Metric label="প্রতিজ্ঞা" value={state.pledge.signed ? 'শপথ ✅' : 'বাকি'} note={`নিয়ম ${state.pledge.rules.length}/${RULES.length}`} accent="emerald" />
      </div>

      {/* today card */}
      <section className="glass rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <DayRing done={metrics.done} total={metrics.todays.length} />
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">আজকের ড্রিল</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-violet-200/60">
                {metrics.todays.length
                  ? `${metrics.todays.length}টা কাজের মধ্যে ${metrics.done}টা শেষ। ${routineDone}/${routineTotal} রুটিন ধরা আছে।`
                  : 'আজকের তালিকা খালি — রুটিন লোড করো বা নিজে কাজ যোগ করো।'}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Btn tone="soft" onClick={() => go('study')}>
                  <ListChecks className="h-4 w-4" /> টাস্ক দেখো
                </Btn>
                <Btn tone="soft" onClick={() => go('focus')}>
                  <AlarmClock className="h-4 w-4" /> ফোকাস টাইমার
                </Btn>
                <Btn tone="soft" onClick={() => go('bank')}>
                  <PenLine className="h-4 w-4" /> মক টেস্ট
                </Btn>
                <Btn tone="soft" onClick={() => go('pledge')}>
                  <ShieldCheck className="h-4 w-4" /> প্রতিজ্ঞা
                </Btn>
              </div>
            </div>
          </div>
          <Btn onClick={() => commands.loadRoutine()}>📅 আজকের রুটিন লোড</Btn>
        </div>
      </section>

      {/* quick glance grid */}
      <div className="grid gap-4 sm:grid-cols-3">
        <button onClick={() => go('track')} className="glass rounded-3xl p-5 text-left hover:ring-2 hover:ring-violet-400/40 transition">
          <BookOpenCheck className="h-5 w-5 text-violet-500" />
          <p className="mt-2 font-black text-slate-900 dark:text-white">সিলেবাস ট্র্যাকার</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-violet-200/60">{SUBJECTS.length} বিষয় · {TOTAL_CHAPTERS} অধ্যায়</p>
          <div className="mt-3"><Bar pct={Math.round((metrics.chapters / TOTAL_CHAPTERS) * 100)} /></div>
        </button>
        <button onClick={() => go('rank')} className="glass rounded-3xl p-5 text-left hover:ring-2 hover:ring-violet-400/40 transition">
          <Flame className="h-5 w-5 text-amber-500" />
          <p className="mt-2 font-black text-slate-900 dark:text-white">লিডারবোর্ড</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-violet-200/60">শৃঙ্খলা স্কোরে তোমার অবস্থান</p>
          <div className="mt-3"><Pill tone="amber">🔥 স্ট্রিক {state.fire.count} দিন</Pill></div>
        </button>
        <button onClick={() => go('hall')} className="glass rounded-3xl p-5 text-left hover:ring-2 hover:ring-violet-400/40 transition">
          <PenLine className="h-5 w-5 text-fuchsia-500" />
          <p className="mt-2 font-black text-slate-900 dark:text-white">পরীক্ষা হল</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-violet-200/60">লাইভ পরীক্ষা দাও বা আয়োজন করো</p>
          <div className="mt-3"><Pill tone="violet">🚪 রুম কোড দিয়ে</Pill></div>
        </button>
      </div>
    </div>
  )
}
