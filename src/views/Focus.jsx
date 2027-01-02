import { useEffect, useMemo, useRef, useState } from 'react'
import { Coffee, Hourglass, Pause, Play, Square } from 'lucide-react'
import { SUBJECT_NAMES } from '../data/curriculum'
import { bn } from '../core/util'
import { useApp } from '../core/store'
import { Btn, Empty, Pill, Stat } from '../ui/kit'

const MODES = [
  { value: 25, label: 'পোমোডোরো ২৫', kind: 'focus' },
  { value: 50, label: 'ডিপ ৫০', kind: 'focus' },
  { value: 90, label: 'ম্যারাথন ৯০', kind: 'focus' },
  { value: 5, label: 'ব্রেক ৫', kind: 'break' },
]

export default function Focus() {
  const { state, commands } = useApp()
  const [minutes, setMinutes] = useState(25)
  const [left, setLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [subject, setSubject] = useState('')
  const doneRef = useRef(false)

  useEffect(() => {
    if (!running) {
      setLeft(minutes * 60)
      doneRef.current = false
    }
  }, [minutes, running])

  useEffect(() => {
    if (!running) return undefined
    const iv = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          clearInterval(iv)
          setRunning(false)
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(iv)
  }, [running])

  // log exactly once when a focus session completes
  useEffect(() => {
    if (left === 0 && running === false && !doneRef.current) {
      doneRef.current = true
      const mode = MODES.find((m) => m.value === minutes)
      if (mode?.kind === 'focus') {
        commands.logFocus({ subject, minutes, kind: 'focus' })
      }
    }
  }, [left, running, minutes, subject, commands])

  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')

  const stats = useMemo(() => {
    const total = state.focus.reduce((acc, x) => acc + (Number(x.minutes) || 0), 0)
    const sessions = state.focus.length
    const bySub = {}
    state.focus.forEach((x) => {
      const k = x.subject || 'অন্যান্য'
      bySub[k] = (bySub[k] || 0) + (Number(x.minutes) || 0)
    })
    const top = Object.entries(bySub).sort((a, b) => b[1] - a[1]).slice(0, 5)
    return { total, sessions, top }
  }, [state.focus])

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">ডিপ ওয়ার্ক</p>
        <h1 className="mt-0.5 text-[22px] font-extrabold leading-tight">ফোকাস টাইমার</h1>
        <p className="mt-1 text-[13px] text-[color:var(--muted)]">নো ফোন, শুধু পড়া — সম্পূর্ণ সেশন শেষ হলে স্ট্রিকে যোগ হবে।</p>
      </div>

      <section className="card p-6 text-center sm:p-10">
        <div className="mb-8 flex flex-wrap justify-center gap-2">
          {MODES.map((m) => (
            <button
              key={m.value}
              onClick={() => setMinutes(m.value)}
              disabled={running}
              className={`seg-btn ${minutes === m.value ? 'seg-btn-on' : ''}`}
            >
              {m.kind === 'break' ? <Coffee className="mr-1 inline h-3 w-3" /> : null}
              {m.label}
            </button>
          ))}
        </div>

        <p className={`num text-[72px] font-extrabold leading-none tracking-tight sm:text-[96px] ${left === 0 ? 'text-[color:var(--ok)]' : ''}`}>
          {bn(mm)}:{bn(ss)}
        </p>
        <p className="eyebrow mt-3">
          {left === 0 ? 'সেশন শেষ 🎉' : running ? 'ফোকাস চলছে…' : 'প্রস্তুত?'}
        </p>

        <div className="mx-auto mt-6 max-w-xs">
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            disabled={running}
            className="input"
          >
            <option value="">কোন বিষয়? (ঐচ্ছিক)</option>
            {SUBJECT_NAMES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="mt-7 flex justify-center gap-3">
          {!running && left > 0 && (
            <Btn onClick={() => { doneRef.current = false; setRunning(true) }}>
              <Play className="h-4 w-4" /> শুরু
            </Btn>
          )}
          {running && (
            <Btn tone="ghost" onClick={() => setRunning(false)}>
              <Pause className="h-4 w-4" /> থামাও
            </Btn>
          )}
          {(running || left === 0) && (
            <Btn tone="danger" onClick={() => { setRunning(false); setLeft(minutes * 60); doneRef.current = false }}>
              <Square className="h-4 w-4" /> রিসেট
            </Btn>
          )}
        </div>
        <p className="mt-5 text-[11px] text-[color:var(--muted)]">
          ট্যাব সুইচ করলে টাইমার থেমে যায় না, কিন্তু শৃঙ্খলা নিজের হাতে।
        </p>
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="মোট ফোকাস" value={`${bn(stats.total)}`} note="মিনিট" />
        <Stat label="সেশন" value={`${bn(stats.sessions)}`} note="সম্পন্ন হয়েছে" />
        <Stat label="গড় সেশন" value={`${bn(stats.sessions ? Math.round(stats.total / stats.sessions) : 0)}`} note="মিনিট" />
        <Stat label="দীর্ঘতম" value={`${bn(stats.top[0]?.[1] ?? 0)}`} note={stats.top[0]?.[0] ?? '—'} />
      </div>

      <section className="card p-5">
        <h2 className="mb-3 text-[15px] font-extrabold">বিষয়ভিত্তিক ফোকাস</h2>
        {stats.top.length === 0 ? (
          <Empty icon={Hourglass} title="এখনো কোনো সেশন শেষ হয়নি" hint="উপরে টাইমার চালু করো — ২৫ মিনিটেই প্রথম সেশন।" />
        ) : (
          <div className="space-y-2">
            {stats.top.map(([sub, min]) => (
              <div key={sub} className="row-item flex items-center justify-between gap-3 px-3.5 py-2.5">
                <Pill tone="accent" className="max-w-[60%] truncate">{sub}</Pill>
                <span className="num text-sm font-extrabold">{bn(min)} মিনিট</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
