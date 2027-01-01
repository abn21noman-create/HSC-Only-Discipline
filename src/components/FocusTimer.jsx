import { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, Flame, CheckCircle2, Timer } from 'lucide-react'
import { HSC_SUBJECTS } from '../data/syllabus'
import { dateKeyOf, todayKey } from '../lib/date'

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
  // Deadline-based countdown: immune to setInterval drift and background-tab
  // throttling (a throttled mobile tab no longer stretches the session).
  const deadlineRef = useRef(null)
  const secondsLeftRef = useRef(secondsLeft)
  // Keep refs for values used inside the completion effect to avoid stale closures
  const isBreakRef = useRef(isBreak)
  const activeModeRef = useRef(activeMode)
  const selectedSubjectRef = useRef(selectedSubject)
  const onAddSessionRef = useRef(onAddSession)

  useEffect(() => { isBreakRef.current = isBreak }, [isBreak])
  useEffect(() => { activeModeRef.current = activeMode }, [activeMode])
  useEffect(() => { selectedSubjectRef.current = selectedSubject }, [selectedSubject])
  useEffect(() => { onAddSessionRef.current = onAddSession }, [onAddSession])
  useEffect(() => { secondsLeftRef.current = secondsLeft })

  // Reset the countdown whenever the mode or focus/break phase changes
  useEffect(() => {
    setRunning(false)
    setSecondsLeft((isBreak ? activeMode.breakMin : activeMode.focusMin) * 60)
  }, [modeId, isBreak, activeMode.breakMin, activeMode.focusMin])

  useEffect(() => {
    if (!running) return
    // Compute remaining time from a fixed deadline instead of decrementing a
    // counter — paused/throttled tabs and interval drift cannot stretch it.
    deadlineRef.current = Date.now() + secondsLeftRef.current * 1000
    intervalRef.current = setInterval(() => {
      const remain = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000))
      setSecondsLeft(remain)
    }, 500)
    return () => clearInterval(intervalRef.current)
  }, [running])

  // Completion: fires exactly once when the countdown reaches 0 while running
  useEffect(() => {
    if (!running || secondsLeft > 0) return
    setRunning(false)
    if (!isBreakRef.current) {
      const mode = activeModeRef.current
      onAddSessionRef.current?.({
        id: `s-${Date.now()}`,
        subject: selectedSubjectRef.current,
        minutes: mode.focusMin,
        mode: mode.label,
        completedAt: new Date().toISOString(),
      })
    }
    // Automatically switch to the other phase (focus → break, break → focus)
    setIsBreak((b) => !b)
  }, [running, secondsLeft])

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const secs = String(secondsLeft % 60).padStart(2, '0')
  const progress = Math.min(100, Math.max(0, ((totalSeconds - secondsLeft) / totalSeconds) * 100))

  const radius = 108
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (progress / 100) * circumference

  // "আজকের সেশন লগ" — শুধু আজকের (local date) সেশন দেখাও।
  // completedAt is a UTC ISO string, so parse it and compare LOCAL dates
  // (string-slicing the ISO value would misclassify late-night sessions).
  const todaySessions = sessions.filter(
    (s) => dateKeyOf(s.completedAt) === todayKey()
  )
  const todayMinutes = todaySessions.reduce((acc, s) => acc + s.minutes, 0)

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/70 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl font-bold font-bn text-slate-900 dark:text-white flex items-center gap-2">
              <Timer className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              ফোকাস টাইমার (Distraction-Free)
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 font-bn">
              পড়ার সময় ফোন দূরে রাখো, শুধু টাইমার শেষ হওয়া পর্যন্ত ফোকাস করো।
            </p>
          </div>
          <div className="flex rounded-xl bg-white dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setIsBreak(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                !isBreak
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Focus
            </button>
            <button
              onClick={() => setIsBreak(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                isBreak
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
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
                  ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col items-center justify-center py-4">
          <div className="relative h-52 w-52 sm:h-64 sm:w-64 flex items-center justify-center">
            <svg className="h-52 w-52 sm:h-64 sm:w-64 -rotate-90" viewBox="0 0 240 240">
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeWidth="12"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke={isBreak ? '#10b981' : '#2563eb'}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1">
                {isBreak ? 'Short Break' : 'Deep Study'}
              </span>
              <span className="text-4xl sm:text-5xl font-extrabold tabular-nums tracking-tight text-slate-900 dark:text-white">
                {mins}:{secs}
              </span>
              <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold font-bn mt-2 max-w-[160px] truncate">
                {selectedSubject}
              </span>
            </div>
          </div>

          <div className="mt-6 w-full max-w-xs">
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1.5 font-bn">কোন সাবজেক্ট পড়ছো?</label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none font-bn"
            >
              {HSC_SUBJECTS.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div className="mt-6 flex flex-wrap justify-center items-center gap-3">
            <button
              onClick={() => setRunning((r) => !r)}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 transition shadow-sm"
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? 'Pause' : 'Start Focus'}
            </button>
            <button
              onClick={() => {
                setRunning(false)
                setSecondsLeft(totalSeconds)
              }}
              className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950 px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition"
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
              className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition"
            >
              <CheckCircle2 className="h-4 w-4" />
              Log +{activeMode.focusMin}m
            </button>
          </div>
        </div>
      </div>

      <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/70 p-6 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold font-bn text-slate-900 dark:text-white flex items-center gap-2">
            <Flame className="h-4 w-4 text-amber-500" />
            আজকের সেশন লগ
          </h3>
          <span className="rounded-full bg-blue-50 border border-blue-200 dark:bg-blue-500/15 dark:border-blue-500/30 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300">
            মোট {Math.floor(todayMinutes / 60)}h {todayMinutes % 60}m
          </span>
        </div>

        <div className="space-y-2.5 overflow-y-auto max-h-[380px] pr-1">
          {todaySessions.length === 0 ? (
            <p className="text-sm text-slate-500 font-bn text-center py-10">
              এখনও কোনো ফোকাস সেশন লগ করা হয়নি। আজকের প্রথম ২৫ মিনিট শুরু করো!
            </p>
          ) : (
            todaySessions
              .slice()
              .reverse()
              .map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/70 px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold font-bn text-slate-900 dark:text-slate-100">{s.subject}</p>
                    <p className="text-xs text-slate-500">{s.mode}</p>
                  </div>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">+{s.minutes} min</span>
                </div>
              ))
          )}
        </div>
      </div>
    </div>
  )
}
