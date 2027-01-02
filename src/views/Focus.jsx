import { useEffect, useMemo, useRef, useState } from 'react'
import { Coffee, Pause, Play, Square } from 'lucide-react'
import { SUBJECT_NAMES } from '../data/curriculum'
import { useApp } from '../core/store'
import { Btn, Empty, Metric, Pill } from '../ui/kit'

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
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">ফোকাস টাইমার</h1>
        <p className="text-xs text-slate-500 dark:text-violet-200/60">নো ফোন, শুধু পড়া — সম্পূর্ণ সেশন শেষ হলে স্ট্রিকে যোগ হবে।</p>
      </div>

      <div className="glass rounded-3xl p-6 sm:p-10 text-center">
        <div className="flex flex-wrap justify-center gap-2 mb-6">
          {MODES.map((m) => (
            <button
              key={m.value}
              onClick={() => setMinutes(m.value)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                minutes === m.value
                  ? 'grad-brand text-white shadow'
                  : 'bg-slate-200/70 dark:bg-white/5 text-slate-600 dark:text-violet-100/60'
              }`}
            >
              {m.kind === 'break' ? <Coffee className="inline h-3.5 w-3.5 mr-1" /> : null}
              {m.label}
            </button>
          ))}
        </div>

        <p className={`text-7xl sm:text-8xl font-black tabular-nums tracking-tight ${left === 0 ? 'text-emerald-500' : 'text-slate-900 dark:text-white'}`}>
          {mm}:{ss}
        </p>
        <p className="mt-2 text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-violet-200/50">
          {left === 0 ? 'সেশন শেষ! 🎉' : running ? 'ফোকাস চলছে…' : 'প্রস্তুত?'}
        </p>

        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          disabled={running}
          className="mt-5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-400 disabled:opacity-50"
        >
          <option value="">কোন বিষয়? (ঐচ্ছিক)</option>
          {SUBJECT_NAMES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <div className="mt-6 flex justify-center gap-3">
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
        <p className="mt-4 text-[11px] text-slate-400 dark:text-violet-200/40">
          ট্যাব সুইচ করলে টাইমার থেমে যায় না, কিন্তু শৃঙ্খলা নিজের হাতে।
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Metric label="মোট ফোকাস" value={`${stats.total} মি`} note={`${stats.sessions}টা সেশন`} accent="violet" />
        <Metric label="গড় সেশন" value={`${stats.sessions ? Math.round(stats.total / stats.sessions) : 0} মি`} accent="fuchsia" />
      </div>

      <div className="glass rounded-3xl p-5">
        <h2 className="mb-3 text-sm font-black text-slate-900 dark:text-white">বিষয়ভিত্তিক ফোকাস</h2>
        {stats.top.length === 0 ? (
          <Empty>এখনো কোনো সেশন শেষ হয়নি — উপরে টাইমার চালু করো।</Empty>
        ) : (
          <div className="space-y-2">
            {stats.top.map(([sub, min]) => (
              <div key={sub} className="flex items-center justify-between gap-3">
                <Pill tone="violet" className="max-w-[60%] truncate">{sub}</Pill>
                <span className="text-sm font-black text-slate-700 dark:text-violet-100">{min} মিনিট</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
