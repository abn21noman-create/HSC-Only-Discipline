import { useState } from 'react'
import { CheckCircle2, Circle, Trash2, Radio, Plus } from 'lucide-react'
import { HSC_SUBJECTS } from '../../data/syllabus'
import { disciplineScore } from '../../lib/score'
import { useStore, useCommands } from '../../store/store'
import { Card, StatCard, Chip } from '../../components/ui'

function ProgressRing({ pct, size = 56 }) {
  const r = (size - 8) / 2
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="6" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#34d399"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.min(100, Math.max(0, pct)) / 100)}
        className="transition-all duration-500"
      />
    </svg>
  )
}

export default function Dashboard({ onNavigate, lang = 'bn' }) {
  const { state } = useStore()
  const commands = useCommands()
  const [title, setTitle] = useState('')

  const { tasks, commitment, streak, sessions, user } = state
  // HSC final exam target (approx board start — adjust when the routine publishes)
  const daysLeft = Math.max(0, Math.ceil((new Date('2028-06-18T00:00:00') - Date.now()) / 86400000))
  const firstName = String(user?.user_metadata?.full_name || user?.email || 'শিক্ষার্থী').split(/[\s@]/)[0]
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'শুভ সকাল' : hour < 17 ? 'শুভ বিকাল' : hour < 20 ? 'শুভ সন্ধ্যা' : 'শুভ রাত্রি'
  const completedTasks = tasks.filter((t) => t.completed).length
  const taskPct = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0
  const score = disciplineScore({
    taskPct,
    checkedRulesCount: commitment.checkedRules.length,
    pledgeSigned: commitment.pledgeSigned,
  })
  const totalFocusMinutes = sessions.reduce((acc, s) => acc + s.minutes, 0)
  const totalChapters = HSC_SUBJECTS.reduce((acc, s) => acc + s.chapters.length, 0)
  const activeToday = streak.lastDate === new Date().toLocaleDateString('en-CA')

  const handleAdd = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    commands.addTask({ title, subject: HSC_SUBJECTS[0].name })
    setTitle('')
  }

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0f296b] via-[#1346b8] to-[#1d63ed] p-6 sm:p-10 text-white shadow-lg shadow-blue-900/15">
        <div className="pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-blue-400/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur px-3.5 py-1 text-xs font-semibold text-white mb-4">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              HSC 2028 · Science
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              {lang === 'bn' ? `${greeting}, ${firstName}!` : `Welcome, ${firstName}!`}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-blue-100 max-w-xl">
              প্রতিদিনের শৃঙ্খলাই HSC 2028-এ সেরা ফলাফলের চাবিকাঠি।
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('tasks')}
                className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-50 transition shadow-sm"
              >
                আজকের প্ল্যান দেখুন
              </button>
              <button
                onClick={() => onNavigate('live')}
                className="inline-flex items-center gap-2 rounded-xl bg-white/15 border border-white/25 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/25 transition"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                লাইভ রুমে যোগ দিন
              </button>
            </div>
          </div>

          <div className="shrink-0 rounded-2xl border border-white/20 bg-white/10 backdrop-blur px-7 py-5 text-center">
            <p className="text-xs text-blue-100 mb-1">HSC 2028 ফাইনালে বাকি</p>
            <p className="text-4xl font-extrabold tracking-tight tabular-nums">{daysLeft} দিন</p>
            <div className="mt-3 flex items-center justify-center gap-3">
              <ProgressRing pct={taskPct} />
              <p className="text-xs text-blue-100 text-left leading-tight">
                আজকের পড়া
                <br />
                <strong className="text-white">
                  {completedTasks}/{tasks.length} সম্পন্ন
                </strong>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="স্টাডি স্ট্রিক">
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white">{streak.count} দিন</p>
          <p className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {activeToday ? '✓ আজ সক্রিয়' : 'আজ শুরু করুন'}
          </p>
        </StatCard>

        <StatCard label="আজকের টাস্ক">
          <div className="flex items-baseline gap-2">
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {completedTasks}/{tasks.length}
            </p>
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400">{taskPct}%</span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300"
              style={{ width: `${taskPct}%` }}
            />
          </div>
        </StatCard>

        <StatCard label="ডিসিপ্লিন স্কোর">
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white">{score}%</p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            মোট ফোকাস: {Math.floor(totalFocusMinutes / 60)}h {totalFocusMinutes % 60}m
          </p>
        </StatCard>

        <StatCard label="বিজ্ঞান বিষয়">
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white">{HSC_SUBJECTS.length}</p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {totalChapters}টি অধ্যায় · পূর্ণ সিলেবাস
          </p>
        </StatCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Today's plan */}
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">আজকের পড়ার পরিকল্পনা</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                প্রতিদিনের লক্ষ্য শেষ করে টিক চিহ্ন দিন
              </p>
            </div>
            <Chip>
              {completedTasks}/{tasks.length} সম্পন্ন হয়েছে
            </Chip>
          </div>

          <form onSubmit={handleAdd} className="flex gap-2 mb-4">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="নতুন টাস্ক যোগ করুন (যেমন: ভেক্টর সৃজনশীল)"
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition shadow-sm"
            >
              <Plus className="h-4 w-4" />
              যোগ করুন
            </button>
          </form>

          <div className="space-y-2">
            {tasks.length === 0 && (
              <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-6">
                আজকের জন্য এখনও কোনো টাস্ক নেই — উপরে লিখে যোগ করো বা ডেইলি রুটিন থেকে লোড করো।
              </p>
            )}
            {tasks.map((t) => (
              <div
                key={t.id}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                  t.completed
                    ? 'border-blue-200 dark:border-blue-500/30 bg-blue-50/50 dark:bg-blue-500/10'
                    : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/60 hover:border-blue-300 dark:hover:border-blue-500/50'
                }`}
              >
                <button
                  onClick={() => commands.toggleTask(t.id, !t.completed)}
                  className="flex items-center gap-3 text-left min-w-0 flex-1"
                >
                  {t.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0" />
                  ) : (
                    <Circle className="h-5 w-5 text-slate-300 dark:text-slate-600 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        t.completed
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {t.title}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500">{t.subject}</p>
                  </div>
                </button>
                <button
                  onClick={() => commands.deleteTask(t.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-500 transition"
                  aria-label="টাস্ক ডিলিট করুন"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>

        {/* Live room card */}
        <Card className="flex flex-col justify-between">
          <div>
            <Chip tone="green" className="mb-3">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Supabase Realtime সংযুক্ত
            </Chip>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">লাইভ এক্সাম রুম</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              একই কোড ব্যবহার করে একাধিক শিক্ষার্থী একসাথে রিয়েলটাইম পরীক্ষা দিতে পারবে। ৩২টি বিল্ট-ইন
              প্রশ্ন দিয়ে সাথে সাথেই শুরু করা যায়।
            </p>
          </div>

          <button
            onClick={() => onNavigate('live')}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-700 transition shadow-sm"
          >
            <Radio className="h-4 w-4" />
            লাইভ রুমে প্রবেশ করুন
          </button>
        </Card>
      </div>
    </div>
  )
}
