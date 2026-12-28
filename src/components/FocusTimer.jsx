import { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, Flame, CheckCircle2, Timer } from 'lucide-react'
import { HSC_SUBJECTS } from '../data/syllabus'

const MODES = [
  { id: 'pomodoro', label: 'Pomodoro (25/5)', focusMin: 25, breakMin: 5 },
  { id: 'deep', label: 'Deep Focus (50/10)', focusMin: 50, breakMin: 10 },
  { id: 'marathon', label: 'HSC Marathon (90/20)', focusMin: 90, breakMin: 20 },
]

export default function FocusTimer({ sessions, onAddSession }) {
  const [modeId, setModeId] = useState('pomodoro')
  const [isBreak, setIsBreak] = useState(false)
  const [selectedSubject, setSelectedSubject] = useState(HSC_SUBJECTS[0].name)
  const activeMode = MODES.find((m) => m.id === modeId) || MODES[0]
  const totalSeconds = (isBreak ? activeMode.breakMin : activeMode.focusMin) * 60

  const [secondsLeft, setSecondsLeft] = useState(totalSeconds)
  const [running, setRunning] = useState(false)
  const intervalRef = useRef(null)

  useEffect(() => {
    setRunning(false)
    setSecondsLeft((isBreak ? activeMode.breakMin : activeMode.focusMin) * 60)
  }, [modeId, isBreak, activeMode.breakMin, activeMode.focusMin])

  useEffect(() => {
    if (!running) return
    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current)
          setRunning(false)
          if (!isBreak) {
            onAddSession({
              id: `s-${Date.now()}`,
              subject: selectedSubject,
              minutes: activeMode.focusMin,
              mode: activeMode.label,
              completedAt: new Date().toISOString(),
            })
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(intervalRef.current)
  }, [running, isBreak, activeMode, selectedSubject, onAddSession])

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const secs = String(secondsLeft % 60).padStart(2, '0')
  const progress = Math.min(100, Math.max(0, ((totalSeconds - secondsLeft) / totalSeconds) * 100))

  const radius = 108
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (progress / 100) * circumference

  const todayMinutes = sessions.reduce((acc, s) => acc + s.minutes, 0)

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl font-bold font-bn text-white flex items-center gap-2">
              <Timer className="h-5 w-5 text-emerald-400" />
              ফোকাস টাইমার (Distraction-Free)
            </h2>
            <p className="text-sm text-slate-400 font-bn">পড়ার সময় ফোন দূরে রাখো, শুধু টাইমার শেষ হওয়া পর্যন্ত ফোকাস করো।</p>
          </div>
          <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              onClick={() => setIsBreak(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                !isBreak ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Focus
            </button>
            <button
              onClick={() => setIsBreak(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                isBreak ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Break
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setModeId(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                modeId === m.id
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col items-center justify-center py-4">
          <div className="relative h-64 w-64 flex items-center justify-center">
            <svg className="h-64 w-64 -rotate-90" viewBox="0 0 240 240">
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="rgba(51, 65, 85, 0.45)"
                strokeWidth="12"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke={isBreak ? '#38bdf8' : '#10b981'}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xs uppercase tracking-widest text-slate-400 mb-1">
                {isBreak ? 'Short Break' : 'Deep Study'}
              </span>
              <span className="text-5xl font-extrabold tabular-nums tracking-tight text-white">
                {mins}:{secs}
              </span>
              <span className="text-xs text-emerald-400 font-bn mt-2 max-w-[160px] truncate">
                {selectedSubject}
              </span>
            </div>
          </div>

          <div className="mt-6 w-full max-w-xs">
            <label className="block text-xs text-slate-400 mb-1.5 font-bn">কোন সাবজেক্ট পড়ছো?</label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none font-bn"
            >
              {HSC_SUBJECTS.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <button
              onClick={() => setRunning((r) => !r)}
              className="flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition shadow-lg shadow-emerald-500/20"
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? 'Pause' : 'Start Focus'}
            </button>
            <button
              onClick={() => {
                setRunning(false)
                setSecondsLeft(totalSeconds)
              }}
              className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm font-semibold text-slate-300 hover:text-white hover:border-slate-500 transition"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
            <button
              onClick={() => {
                onAddSession({
                  id: `s-${Date.now()}`,
                  subject: selectedSubject,
                  minutes: activeMode.focusMin,
                  mode: 'Manual Log',
                  completedAt: new Date().toISOString(),
                })
              }}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              <CheckCircle2 className="h-4 w-4" />
              Log +{activeMode.focusMin}m
            </button>
          </div>
        </div>
      </div>

      <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 backdrop-blur flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold font-bn text-white flex items-center gap-2">
            <Flame className="h-4 w-4 text-amber-400" />
            আজকের সেশন লগ
          </h3>
          <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
            মোট {Math.floor(todayMinutes / 60)}h {todayMinutes % 60}m
          </span>
        </div>

        <div className="space-y-2.5 overflow-y-auto max-h-[380px] pr-1">
          {sessions.length === 0 ? (
            <p className="text-sm text-slate-500 font-bn text-center py-10">
              এখনও কোনো ফোকাস সেশন লগ করা হয়নি। আজকের প্রথম ২৫ মিনিট শুরু করো!
            </p>
          ) : (
            sessions
              .slice()
              .reverse()
              .map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold font-bn text-slate-100">{s.subject}</p>
                    <p className="text-xs text-slate-500">{s.mode}</p>
                  </div>
                  <span className="text-sm font-bold text-emerald-400">+{s.minutes} min</span>
                </div>
              ))
          )}
        </div>
      </div>
    </div>
  )
}
