import { useEffect, useMemo, useState } from 'react'
import { AlarmClock, BookOpenCheck, DoorOpen, Flame, PenLine, Sparkles } from 'lucide-react'
import { EXAM_TARGET, ROUTINE_TITLES, RULES, SUBJECTS, TOTAL_CHAPTERS } from '../data/curriculum'
import { addDaysKey, bn, disciplineScore, levelFor, todayKey } from '../core/util'
import { useApp } from '../core/store'
import { Bar, Btn, PageHeader, Pill, Ring, Stat } from '../ui/kit'
import Confetti from '../ui/Confetti'

const QUOTES = [
  'স্বপ্ন দেখা ফ্রি — কিন্তু সেটা সত্যি করার দাম প্রতিদিনের পরিশ্রম।',
  'আজ একটু কষ্ট, কাল সারা জীবনের গর্ব।',
  'মোবাইল তোমার হাতে, কিন্তু ফলাফল ভাগ্যে না — নিজের হাতে।',
  'প্রতিদিন ১% উন্নতি = এক বছরে ৩৭ গুণ ভালো তুমি।',
  'টপ র‍্যাঙ্ক কেউ উপহার দেয় না — প্রতিদিনের ডিসিপ্লিন অর্জন করে।',
  'ভালো ফল চাইলে ভালো অভ্যাস বাধ্যতামূলক।',
  'একটু আরাম, নাকি একটা সিট? — তুমি কী বেছে নিবে?',
  'পরীক্ষা হয় হলে, তৈরি হয় প্রতিদিন।',
  'নিজের সাথে তুলনা করো — গতকালের তুমি ছাড়া ভালো হতে হবে আজকের তুমি।',
  'রিলস ৩০ সেকেন্ডের; রেজাল্ট ২ বছরের — বেছে নাও কোনটা দেখবে।',
  'যেদিন মন বলে আজ পারবো না, সেদিন এক পাতা পড়ো — চেইন ভাঙো না।',
  'তোমার প্রতিযোগিতা বন্ধুর সাথে না, গতকালের নিজের সাথে।',
]

// smooth count-up for the hero number
function useCountUp(target, dur = 900) {
  const [v, setV] = useState(0)
  useEffect(() => {
    let raf
    const t0 = performance.now()
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur)
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, dur])
  return v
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
  const firstName = state.me?.user_metadata?.full_name?.split(' ')[0]
  const animatedScore = useCountUp(metrics.score)

  // ---- premium: XP + level (computed from real activity) ----
  const xp = useMemo(() => {
    const tasksDone = state.study.filter((t) => t.done).length
    const sessionXp = state.focus.reduce((a, x) => a + 25 + Math.round((Number(x.minutes) || 0) / 4), 0)
    const chapterXp = Object.values(state.track || {}).reduce(
      (a, st) => a + (st === 'completed' ? 30 : st === 'revision' ? 20 : 0),
      0
    )
    const mockXp = state.locker.mockRuns.reduce((a, r) => a + 40 + (Number(r.scorePct) || 0), 0)
    return tasksDone * 10 + sessionXp + chapterXp + mockXp + state.pledge.rules.length * 5 + (state.pledge.signed ? 50 : 0)
  }, [state])
  const level = levelFor(xp)

  // ---- premium: badges (all computed, locked ones dimmed) ----
  const badges = useMemo(() => {
    const perfect = state.locker.mockRuns.some((r) => r.scorePct === 100)
    return [
      ['🔥', 'সপ্তাহ যোদ্ধা', state.fire.count >= 7, '৭ দিন টানা স্ট্রিক'],
      ['🚀', 'মাস ধারা', state.fire.count >= 30, '৩০ দিন টানা'],
      ['📚', 'অধ্যায় শিকারী', metrics.chapters >= 10, '১০ অধ্যায় শেষ'],
      ['🏆', 'অর্ধসিলেবাস', metrics.chapters >= 35, '৩৫ অধ্যায় শেষ'],
      ['⏱', 'ফোকাস ঘণ্টা', metrics.focusMin >= 300, '৩০০ মিনিট ফোকাস'],
      ['🧠', 'মক মাস্টার', state.locker.mockRuns.length >= 5, '৫টা মক টেস্ট'],
      ['🎯', 'পারফেকশনিস্ট', perfect, 'কোনো মকে ১০০% স্কোর'],
      ['✍️', 'অঙ্গীকারী', state.pledge.signed, 'প্রতিজ্ঞা সই'],
      ['📏', 'নিয়মের পাহারাদার', state.pledge.rules.length === RULES.length, '৫টা নিয়ম মানা'],
      ['⚡', 'পারফেক্ট ডে', metrics.todays.length >= 3 && metrics.done === metrics.todays.length, 'আজকের সব কাজ শেষ'],
    ]
  }, [state, metrics])

  // ---- premium: last 7 days activity ----
  const week = useMemo(() => {
    const days = []
    let maxFocus = 0
    for (let i = 6; i >= 0; i--) {
      const d = addDaysKey(today, -i)
      const dayTasks = state.study.filter((t) => t.day === d)
      const focusMin = state.focus
        .filter((x) => (x.at || '').slice(0, 10) === d)
        .reduce((a, x) => a + (Number(x.minutes) || 0), 0)
      maxFocus = Math.max(maxFocus, focusMin)
      days.push({
        label: new Date(`${d}T00:00:00`).toLocaleDateString('bn-BD', { weekday: 'short' }),
        pct: dayTasks.length ? Math.round((dayTasks.filter((t) => t.done).length / dayTasks.length) * 100) : null,
        focusMin,
      })
    }
    return { days, maxFocus }
  }, [state.study, state.focus, today])

  const quote = QUOTES[Math.floor(Date.now() / 86400000) % QUOTES.length]

  // ---- premium: confetti when the day is perfect (once per day) ----
  const [confetti, setConfetti] = useState(false)
  const perfectDay = metrics.todays.length >= 3 && metrics.done === metrics.todays.length
  useEffect(() => {
    if (!perfectDay) return undefined
    try {
      if (localStorage.getItem('hsc2028_confetti_day') === today) return undefined
    } catch { /* private mode */ }
    setConfetti(true)
    try {
      localStorage.setItem('hsc2028_confetti_day', today)
    } catch { /* ignore */ }
    const t = setTimeout(() => setConfetti(false), 2800)
    return () => clearTimeout(t)
  }, [perfectDay, today])

  return (
    <div className="space-y-6">
      <Confetti show={confetti} />

      <PageHeader
        eyebrow="HSC 2028 · বিজ্ঞান বিভাগ"
        title={firstName ? `স্বাগতম, ${firstName}` : 'শুধু শৃঙ্খলা, প্রতিদিন'}
        sub={`পরীক্ষার আর মাত্র ${bn(metrics.daysLeft)} দিন — আজকের কাজটাই সব।`}
        right={
          <div className="flex gap-2">
            <Pill tone="amber"><Flame className="h-3 w-3" /> {bn(state.fire.count)} দিনের স্ট্রিক</Pill>
            <Pill tone="accent">{level.emoji} লেভেল {bn(level.index + 1)}</Pill>
          </div>
        }
      />

      {/* primary metric + supporting */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="card card-hover p-4">
          <p className="eyebrow">ডিসিপ্লিন স্কোর</p>
          <div className="mt-1 flex items-end gap-2">
            <p className="num grad-num text-[40px] font-extrabold leading-none tracking-tight">{bn(animatedScore)}</p>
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

      {/* premium: level + XP */}
      <section className="card p-5" style={{ borderColor: 'color-mix(in srgb, var(--accent) 30%, var(--border))' }}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="icon-badge !h-12 !w-12 !text-2xl">{level.emoji}</span>
            <div>
              <p className="eyebrow flex items-center gap-1.5">
                <Sparkles className="h-3 w-3" style={{ color: 'var(--accent)' }} /> লেভেল {bn(level.index + 1)} — {level.title}
              </p>
              <p className="num mt-0.5 text-2xl font-extrabold tracking-tight">{bn(xp)} XP</p>
            </div>
          </div>
          <p className="num text-right text-xs text-[color:var(--muted)]">
            {level.next !== null ? (
              <>পরের লেভেলে আর<br /><b className="text-sm text-[color:var(--accent-strong)]">{bn(level.next - xp)} XP</b></>
            ) : (
              <>সর্বোচ্চ লেভেল 🏆</>
            )}
          </p>
        </div>
        <div className="mt-3"><Bar pct={level.pct} /></div>
      </section>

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

      {/* premium: daily motivation */}
      <section className="card p-4">
        <p className="text-sm font-semibold italic leading-relaxed text-[color:var(--text-2)]">
          <span className="mr-1.5 text-lg" style={{ color: 'var(--accent)' }}>“</span>
          {quote}
          <span className="ml-0.5 text-lg" style={{ color: 'var(--accent)' }}>”</span>
        </p>
      </section>

      {/* jump links */}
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

      {/* premium: 7-day activity */}
      <section className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[15px] font-extrabold">গত ৭ দিনের ধারা</h2>
          <Pill tone="slate">বার = ফোকাস মিনিট</Pill>
        </div>
        <div className="flex items-end justify-between gap-2 sm:gap-3">
          {week.days.map((d) => {
            const h = week.maxFocus > 0 ? Math.max(4, Math.round((d.focusMin / week.maxFocus) * 84)) : 4
            return (
              <div key={d.label + d.pct} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="num text-[10px] font-bold" style={{ color: d.pct === 100 ? 'var(--ok)' : 'var(--muted)' }}>
                  {d.pct === null ? '—' : `${bn(d.pct)}%`}
                </span>
                <div className="flex h-[84px] w-full max-w-[38px] items-end rounded-lg bg-[color:var(--surface-2)]">
                  <div
                    className="w-full rounded-lg transition-all duration-700"
                    style={{
                      height: `${h}%`,
                      background: d.focusMin > 0 ? 'linear-gradient(180deg, var(--accent), color-mix(in srgb, var(--accent) 45%, transparent))' : 'transparent',
                      border: d.focusMin > 0 ? 'none' : '1px dashed var(--border)',
                    }}
                  />
                </div>
                <span className="text-[10px] font-bold text-[color:var(--muted)]">{d.label}</span>
              </div>
            )
          })}
        </div>
        <p className="mt-3 text-[11px] text-[color:var(--muted)]">উপরের সংখ্যা = সেদিনের টাস্ক %, নিচের বার = সেদিনের ফোকাস মিনিট</p>
      </section>

      {/* premium: badges */}
      <section className="card p-5">
        <h2 className="text-[15px] font-extrabold">অ্যাচিভমেন্ট</h2>
        <p className="mt-0.5 text-xs text-[color:var(--muted)]">বাস্তব অগ্রগতি থেকে খোলা হয় — {bn(badges.filter((b) => b[2]).length)}/{bn(badges.length)} খোলা</p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {badges.map(([emoji, name, on, hint]) => (
            <div
              key={name}
              title={hint}
              className="rounded-xl border p-3 text-center transition"
              style={{
                borderColor: on ? 'color-mix(in srgb, var(--accent) 35%, var(--border))' : 'var(--border)',
                background: on ? 'var(--accent-soft)' : 'var(--surface-2)',
                opacity: on ? 1 : 0.45,
              }}
            >
              <p className="text-xl" style={on ? {} : { filter: 'grayscale(1)' }}>{on ? emoji : '🔒'}</p>
              <p className="mt-1 text-[11px] font-extrabold leading-tight">{name}</p>
              <p className="mt-0.5 text-[10px] text-[color:var(--muted)]">{hint}</p>
            </div>
          ))}
        </div>
      </section>

      <p className="pt-1 text-center text-[11px] text-[color:var(--muted)]">
        Made with 💜 for HSC 2028 · Discipline OS
      </p>
    </div>
  )
}
