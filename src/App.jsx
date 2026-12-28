import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  LayoutGrid,
  Calendar,
  BookOpen,
  Radio,
  Timer,
  ShieldCheck,
  Trophy,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Menu,
  X,
  Sun,
  Moon,
  Clock,
  FileQuestion,
  Target,
  AlertTriangle,
} from 'lucide-react'
import { FINAL_DAILY_ROUTINE, HSC_SUBJECTS } from './data/syllabus'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import { getTodayKey, computeStreak, getLast7DaysFocus } from './lib/dateUtils'
import {
  fetchCloudSnapshot,
  syncAddTask,
  syncChapterStatus,
  syncCommitment,
  syncDeleteTask,
  syncFocusSession,
  fetchLeaderboard,
  syncProfile,
  syncToggleTask,
} from './lib/cloudSync'
import FocusTimer from './components/FocusTimer'
import {
  PHASE1_END_KEY,
  dailyQuota,
  daysBetween,
  getTodayTargets,
  isFridayKey,
  loadPlanSettings,
} from './lib/studyPlan'
import SyllabusTracker from './components/SyllabusTracker'
import CommitmentMode from './components/CommitmentMode'
import DailyRoutine from './components/DailyRoutine'

// Heavy tabs/modal load on demand instead of bloating the first bundle.
const LiveExamRoom = lazy(() => import('./components/LiveExamRoom'))
const QuestionBank = lazy(() => import('./components/QuestionBank'))
const AuthModal = lazy(() => import('./components/AuthModal'))

const STORAGE_KEY = 'hsc2028_only_discipline_v1'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'ড্যাশবোর্ড', en: 'Dashboard', icon: LayoutGrid },
  { id: 'routine', label: 'ডেইলি রুটিন', en: 'Daily Routine', icon: Clock },
  { id: 'tasks', label: 'আজকের পড়া', en: "Today's Study", icon: Calendar },
  { id: 'syllabus', label: 'বিষয় ও অধ্যায়', en: 'Subjects & Chapters', icon: BookOpen },
  { id: 'live', label: 'লাইভ এক্সাম রুম', en: 'Live Exam Room', icon: Radio, live: true },
  { id: 'questions', label: 'প্রশ্নব্যাংক', en: 'Question Bank', icon: FileQuestion },
  { id: 'focus', label: 'ফোকাস টাইমার', en: 'Focus Timer', icon: Timer },
  { id: 'commitment', label: 'কমিটমেন্ট মোড', en: 'Commitment Mode', icon: ShieldCheck },
  { id: 'leaderboard', label: 'লিডারবোর্ড', en: 'Leaderboard', icon: Trophy },
]

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function normalizeTasks(taskList, today = getTodayKey()) {
  if (!Array.isArray(taskList)) return []
  return taskList
    .filter((t) => !t.completed || !t.taskDate || t.taskDate === today)
    .map((t) => {
      if (!t.taskDate) return { ...t, taskDate: today, missed: Boolean(t.missed) }
      if (t.taskDate < today && !t.completed) return { ...t, missed: true }
      return t
    })
}

// Tasks the user actually created on this device (vs. legacy built-in ids),
// so a cloud hydrate never silently wipes them out.
const isUserCreatedTaskId = (id) => /^t-\d+$/.test(String(id || '')) || String(id || '').startsWith('r-')

export default function App() {
  const saved = useMemo(() => loadState(), [])
  const [activeTab, setActiveTab] = useState('dashboard')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [user, setUser] = useState(null)
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('hsc2028_theme') === 'dark'
    } catch {
      return false
    }
  })

  useEffect(() => {
    const root = document.documentElement
    if (darkMode) root.classList.add('dark')
    else root.classList.remove('dark')
    try {
      localStorage.setItem('hsc2028_theme', darkMode ? 'dark' : 'light')
    } catch {
      // ignore storage errors
    }
  }, [darkMode])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setUser(data?.session?.user ?? null)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => listener?.subscription?.unsubscribe()
  }, [])

  // Live hydrate from Supabase when user logs in
  useEffect(() => {
    if (!user) return
    syncProfile(user)
    let active = true
    fetchCloudSnapshot(user).then((snap) => {
      if (!active || !snap) return
      if (snap.tasks && snap.tasks.length > 0) {
        const cloudTasks = normalizeTasks(snap.tasks)
        // Merge (don't replace) so tasks created locally before login survive.
        setTasks((prev) => {
          const cloudIds = new Set(cloudTasks.map((t) => t.id))
          const localOnly = prev.filter((t) => !cloudIds.has(t.id) && isUserCreatedTaskId(t.id))
          return normalizeTasks([...cloudTasks, ...localOnly])
        })
      }
      if (snap.syllabusProgress && Object.keys(snap.syllabusProgress).length > 0) {
        setSyllabusProgress(snap.syllabusProgress)
      }
      if (snap.sessions && snap.sessions.length > 0) {
        setSessions((prev) => {
          const cloudIds = new Set(snap.sessions.map((sess) => sess.id))
          const localOnly = prev.filter((sess) => sess.id !== 'seed-1' && !cloudIds.has(sess.id))
          return [...snap.sessions, ...localOnly].sort(
            (a, b) => new Date(a.completedAt || 0) - new Date(b.completedAt || 0)
          )
        })
      }
      if (snap.commitment) {
        setPledgeSigned(snap.commitment.pledgeSigned)
        setCheckedRules(snap.commitment.checkedRules)
        setReflection(snap.commitment.reflection)
      }
    })
    return () => {
      active = false
    }
  }, [user])

  const [tasks, setTasks] = useState(() =>
    normalizeTasks(
      (saved?.tasks ?? []).filter((t) => !['t1', 't2', 't3', 't4'].includes(t.id))
    )
  )
  const [syllabusProgress, setSyllabusProgress] = useState(
    saved?.syllabusProgress ?? {}
  )
  const [sessions, setSessions] = useState(() =>
    (saved?.sessions ?? []).filter((sess) => sess.id !== 'seed-1')
  )
  const savedIsToday = saved?.commitmentDate === getTodayKey()
  const commitmentStale = Boolean(saved?.commitmentDate) && !savedIsToday
  const [checkedRules, setCheckedRules] = useState(() =>
    commitmentStale ? [] : (saved?.checkedRules ?? [])
  )
  const [pledgeSigned, setPledgeSigned] = useState(() =>
    commitmentStale ? false : (saved?.pledgeSigned ?? false)
  )
  const [reflection, setReflection] = useState(() =>
    commitmentStale ? '' : (saved?.reflection ?? '')
  )

  // Real streak derived from session dates (it used to be a constant 0 that
  // was never updated).
  const streak = useMemo(() => computeStreak(sessions), [sessions])

  // Latest commitment values for the debounced cloud sync (see below).
  const pledgeRef = useRef(pledgeSigned)
  const rulesRef = useRef(checkedRules)
  const reflectionRef = useRef(reflection)
  const commitmentTimerRef = useRef(null)
  useEffect(() => {
    pledgeRef.current = pledgeSigned
    rulesRef.current = checkedRules
    reflectionRef.current = reflection
  }, [pledgeSigned, checkedRules, reflection])
  useEffect(
    () => () => {
      if (commitmentTimerRef.current) clearTimeout(commitmentTimerRef.current)
    },
    []
  )

  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskSubject, setNewTaskSubject] = useState(HSC_SUBJECTS[0].name)
  const [leaderboardRows, setLeaderboardRows] = useState(null)

  // Real leaderboard from Supabase (empty until someone signs up).
  useEffect(() => {
    if (activeTab !== 'leaderboard') return
    let active = true
    fetchLeaderboard().then((rows) => {
      if (active && rows) setLeaderboardRows(rows)
    })
    return () => {
      active = false
    }
  }, [activeTab])

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          tasks,
          syllabusProgress,
          sessions,
          checkedRules,
          pledgeSigned,
          reflection,
          commitmentDate: getTodayKey(),
          streak,
        })
      )
    } catch {
      // ignore storage errors
    }
  }, [tasks, syllabusProgress, sessions, checkedRules, pledgeSigned, reflection, streak])

  const totalChapters = useMemo(
    () => HSC_SUBJECTS.reduce((acc, s) => acc + s.chapters.length, 0),
    []
  )
  const completedTasks = tasks.filter((t) => t.completed).length
  const taskPct = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0
  const totalFocusMinutes = sessions.reduce((acc, s) => acc + s.minutes, 0)
  const disciplineScore = Math.min(
    100,
    Math.round((taskPct * 0.4) + (checkedRules.length / 5) * 40 + (pledgeSigned ? 20 : 0))
  )

  const handleAddTask = async (e) => {
    e.preventDefault()
    if (!newTaskTitle.trim()) return
    const tempId = `t-${Date.now()}`
    const newTask = {
      id: tempId,
      title: newTaskTitle.trim(),
      subject: newTaskSubject,
      durationMin: 45,
      completed: false,
      taskDate: getTodayKey(),
      missed: false,
    }
    setTasks((prev) => [newTask, ...prev])
    setNewTaskTitle('')
    const savedRow = await syncAddTask(user, newTask)
    if (savedRow?.id) {
      setTasks((prev) => prev.map((t) => (t.id === tempId ? { ...t, id: savedRow.id } : t)))
    }
  }

  // Append today's final routine without dropping existing tasks and
  // without duplicating items already in today's list. Server-returned ids
  // replace the temp ids so later toggle/delete sync to the right rows.
  const loadRoutineTasks = async () => {
    const today = getTodayKey()
    const existingTitles = new Set(
      tasks.filter((t) => !t.taskDate || t.taskDate === today).map((t) => t.title)
    )
    const newRoutineTasks = FINAL_DAILY_ROUTINE.filter(
      (item) => !existingTitles.has(item.title)
    ).map((item, idx) => ({
      id: `r-${Date.now()}-${idx}`,
      title: item.title,
      subject: item.subject,
      durationMin: item.durationMin,
      completed: false,
      taskDate: today,
      missed: false,
    }))
    if (newRoutineTasks.length === 0) return

    setTasks((prev) => [...prev, ...newRoutineTasks])

    const idMap = {}
    await Promise.all(
      newRoutineTasks.map(async (rt) => {
        const row = await syncAddTask(user, rt)
        if (row?.id) idMap[rt.id] = row.id
      })
    )
    if (Object.keys(idMap).length > 0) {
      setTasks((prev) => prev.map((t) => (idMap[t.id] ? { ...t, id: idMap[t.id] } : t)))
    }
  }

  const toggleTask = (id) => {
    const target = tasks.find((t) => t.id === id)
    if (!target) return
    const nextCompleted = !target.completed
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: nextCompleted } : t)))
    syncToggleTask(user, id, nextCompleted)
  }

  const deleteTask = (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id))
    syncDeleteTask(user, id)
  }

  const updateChapterStatus = (chapterId, status) => {
    setSyllabusProgress((prev) => ({ ...prev, [chapterId]: status }))
    syncChapterStatus(user, chapterId, status)
  }

  const toggleRule = (ruleId) => {
    const next = checkedRules.includes(ruleId)
      ? checkedRules.filter((id) => id !== ruleId)
      : [...checkedRules, ruleId]
    setCheckedRules(next)
    syncCommitment(user, { pledgeSigned, checkedRules: next, reflection })
  }

  // Reflection typing used to upsert to Supabase on every keystroke (slow,
  // and responses could land out of order). Debounce it, syncing the
  // latest committed rule/pledge values via refs.
  const scheduleCommitmentSync = () => {
    if (commitmentTimerRef.current) clearTimeout(commitmentTimerRef.current)
    commitmentTimerRef.current = setTimeout(() => {
      syncCommitment(user, {
        pledgeSigned: pledgeRef.current,
        checkedRules: rulesRef.current,
        reflection: reflectionRef.current,
      })
    }, 800)
  }

  const scoreFromAggregates = (r) =>
    Math.round(
      (r.tasks_total > 0 ? (r.tasks_done / r.tasks_total) * 400 : 0) +
        Math.min((r.total_minutes || 0) / (20 * 60), 1) * 400 +
        Math.min((r.session_days || 0) / 14, 1) * 200
    )

  const isRealLeaderboard = Boolean(leaderboardRows?.length)
  const displayedLeaderboard = isRealLeaderboard
    ? leaderboardRows
        .map((r) => ({
          key: r.user_id,
          name: r.full_name,
          college: r.institution || '—',
          streak: r.streak_days,
          hours: (r.total_minutes / 60).toFixed(1),
          score: scoreFromAggregates(r),
          isYou: user?.id === r.user_id,
        }))
        .sort((a, b) => b.score - a.score)
    : user
      ? [
          {
            key: 'you',
            name: user.user_metadata?.full_name || 'তুমি (HSC 2028)',
            college: user.user_metadata?.institution || 'Science Group',
            streak,
            hours: (totalFocusMinutes / 60).toFixed(1),
            score: disciplineScore * 10,
          },
        ]
      : []

  const last7Days = getLast7DaysFocus(sessions)
  const last7Total = last7Days.reduce((acc, d) => acc + d.minutes, 0)

  // Today's chapter targets from the HSC 2028 study plan (behind subjects first).
  const todayKeyNow = getTodayKey()
  const daysToPhase1End = Math.max(0, daysBetween(todayKeyNow, PHASE1_END_KEY))
  const planTargets = getTodayTargets(HSC_SUBJECTS, loadPlanSettings(), syllabusProgress, todayKeyNow)
  const todayTargets = [
    ...planTargets.filter((x) => x.target.status === 'behind'),
    ...planTargets.filter((x) => x.target.status === 'on-track' || x.target.status === 'ahead'),
  ].slice(0, 4)
  const last7Max = Math.max(0, ...last7Days.map((d) => d.minutes))

  const tabFallback = (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
      লোড হচ্ছে…
    </div>
  )

  const switchTab = (id) => {
    setActiveTab(id)
    setMobileMenuOpen(false)
  }

  const userInitial =
    ((user?.user_metadata?.full_name || user?.email || 'S').trim()[0] || 'S').toUpperCase()

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex transition-colors duration-200">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-700 text-white flex items-center justify-center font-extrabold text-sm shadow-sm">
              H28
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight">HSC ডিসিপ্লিন</h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">শুধুমাত্র বিজ্ঞান · ২০২৮</p>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            aria-label="সাইডবার বন্ধ করুন"
            className="lg:hidden rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => switchTab(item.id)}
                className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100 font-medium'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`} />
                  {item.label}
                </span>
                {item.live && <span className="h-2 w-2 rounded-full bg-emerald-500" />}
              </button>
            )
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 mb-0.5">
              <span className={`h-2 w-2 rounded-full ${isSupabaseConfigured ? 'bg-emerald-500' : 'bg-blue-500'}`} />
              {isSupabaseConfigured ? 'Supabase সংযুক্ত' : 'Local Mode চালু'}
            </div>
            HSC 2028 Science Group
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 flex items-center justify-between transition-colors">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="সাইডবার খুলুন"
              className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-500/30 px-3.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
              HSC 2028 · Science
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? 'Light mode চালু করুন' : 'Dark mode চালু করুন'}
              className="inline-flex items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2 text-slate-700 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
              title={darkMode ? 'Light Mode' : 'Dark Mode'}
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setAuthModalOpen(true)}
              aria-label="লগইন / অ্যাকাউন্ট"
              className="h-9 w-9 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shadow-sm hover:bg-blue-700 transition"
              title={user ? user.email : 'লগইন / সাইন আপ'}
            >
              {userInitial}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Hero Banner */}
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0f296b] via-[#1346b8] to-[#1d63ed] p-6 sm:p-10 text-white shadow-lg shadow-blue-900/15">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                  <div>
                    <span className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur px-3.5 py-1 text-xs font-semibold text-white mb-4">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      HSC 2028 · Science
                    </span>
                    <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                      স্বাগতম, বিজ্ঞান বিভাগের শিক্ষার্থী
                    </h2>
                    <p className="mt-2.5 text-sm sm:text-base text-blue-100 max-w-xl">
                      প্রতিদিনের শৃঙ্খলাই HSC 2028-এ সেরা ফলাফলের চাবিকাঠি।
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <button
                        onClick={() => setActiveTab('tasks')}
                        className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-50 transition shadow-sm"
                      >
                        আজকের প্ল্যান দেখুন
                      </button>
                      <button
                        onClick={() => setActiveTab('live')}
                        className="inline-flex items-center gap-2 rounded-xl bg-white/15 border border-white/25 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/25 transition"
                      >
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        লাইভ রুমে যোগ দিন
                      </button>
                    </div>
                  </div>

                  <div className="shrink-0 rounded-2xl border border-white/20 bg-white/10 backdrop-blur px-7 py-5 text-center">
                    <p className="text-xs text-blue-100 mb-1">টার্গেট</p>
                    <p className="text-3xl font-extrabold tracking-tight">HSC 2028</p>
                    <p className="text-xs text-blue-100 mt-1">পূর্ণ সিলেবাস · ১৩০০ নম্বর</p>
                  </div>
                </div>
              </div>

              {/* 4 Stat Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">স্টাডি স্ট্রিক</p>
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-white">{streak} দিন</p>
                  <p className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">{streak > 0 ? 'ধারাবাহিকতা ধরে রাখো!' : 'আজ শুরু করুন'}</p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">আজকের টাস্ক</p>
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
                </div>

                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">বিজ্ঞান বিষয়</p>
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-white">{HSC_SUBJECTS.length}</p>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{totalChapters}টি অধ্যায় · পূর্ণ সিলেবাস</p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">লাইভ রুম</p>
                  <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-2 mt-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    প্রস্তুত
                  </p>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {isSupabaseConfigured ? 'রিয়েলটাইম মাল্টি-ইউজার' : 'লোকাল প্র্যাকটিস মোড'}
                  </p>
                </div>
              </div>

              {/* Today's study-plan targets */}
              <div className="rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/40 p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Target className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      আজকের টার্গেট প্ল্যান
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isFridayKey(todayKeyNow)
                        ? 'শুক্রবার — নোট রিভিশন + Suggestion-এর গুরুত্বপূর্ণ প্রশ্ন + সাপ্তাহিক এক্সামের দিন'
                        : 'অধ্যায় অনুযায়ী আজকের লক্ষ্য — পিছিয়ে থাকলে আগে সেগুলো ধরো'}
                    </p>
                  </div>
                  <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">
                    প্রথম পড়া শেষ হতে {daysToPhase1End} দিন
                  </span>
                </div>
                {todayTargets.length === 0 ? (
                  <p className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">
                    সব সিলেবাস শেষ! এখন রিভিশন + বোর্ড প্রশ্নে মনোযোগ দাও।
                  </p>
                ) : (
                  <div className="space-y-2">
                    {todayTargets.map(({ subject, target }) => (
                      <div
                        key={subject.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-words">
                            {subject.name} — অধ্যায় {target.current.chapter.no}: {target.current.chapter.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            আজকের কোটা: ~{dailyQuota(target.current.chapter)}টি ক্লাস/টপিক
                          </p>
                        </div>
                        {target.status === 'behind' ? (
                          <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/40 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {target.daysBehind} দিন পিছিয়ে
                          </span>
                        ) : (
                          <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {target.status === 'ahead' ? 'এগিয়ে আছো' : 'ঠিকঠাক'}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                <button
                  onClick={() => setActiveTab('syllabus')}
                  className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 transition shadow-sm"
                >
                  সিলেবাস ও পুরো টার্গেট প্ল্যান দেখুন
                </button>
              </div>

              {/* Last 7 days focus chart */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">গত ৭ দিনের ফোকাস</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">প্রতিদিনের মোট স্টাডি মিনিট</p>
                  </div>
                  <span className="rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-500/30 px-3 py-1 text-xs font-bold text-blue-700 dark:text-blue-300">
                    মোট {Math.floor(last7Total / 60)}h {last7Total % 60}m
                  </span>
                </div>
                {last7Total === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-400 dark:text-slate-500">
                    এখনো কোনো ফোকাস সেশন লগ হয়নি — ফোকাস টাইমার থেকে প্রথম সেশন শুরু করো!
                  </p>
                ) : (
                  <div className="flex h-44 items-end gap-2 sm:gap-3">
                    {last7Days.map((d) => {
                      const pct = last7Max > 0 ? Math.max(6, Math.round((d.minutes / last7Max) * 100)) : 0
                      return (
                        <div key={d.key} className="flex flex-1 flex-col items-center gap-1.5">
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{d.minutes}m</span>
                          <div className="flex h-28 w-full items-end">
                            <div
                              className={`w-full rounded-t-lg transition-all duration-300 ${
                                d.key === getTodayKey()
                                  ? 'bg-blue-600'
                                  : 'bg-blue-300 dark:bg-blue-500/60'
                              }`}
                              style={{ height: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{d.weekdayLabel}</span>
                          <span className="text-[10px] leading-none text-slate-400 dark:text-slate-500">{d.dateLabel}</span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Lower 2-column grid */}
              <div className="grid gap-6 lg:grid-cols-3">
                {/* Today's Study Plan */}
                <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white">আজকের পড়ার পরিকল্পনা</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">প্রতিদিনের লক্ষ্য শেষ করে টিক চিহ্ন দিন</p>
                    </div>
                    <span className="rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-500/30 px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
                      {completedTasks}/{tasks.length} সম্পন্ন হয়েছে
                    </span>
                  </div>

                  <form onSubmit={handleAddTask} className="flex flex-wrap gap-2 mb-4">
                    <input
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder="নতুন টাস্ক যোগ করুন (যেমন: ভেক্টর সৃজনশীল)"
                      className="flex-1 min-w-[180px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                    />
                    <select
                      value={newTaskSubject}
                      onChange={(e) => setNewTaskSubject(e.target.value)}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                      title="বিষয় নির্বাচন করুন"
                    >
                      {HSC_SUBJECTS.map((sub) => (
                        <option key={sub.id} value={sub.name}>
                          {sub.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="shrink-0 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition shadow-sm"
                    >
                      যোগ করুন
                    </button>
                  </form>

                  <div className="space-y-2">
                    {tasks.length === 0 && (
                      <p className="py-6 text-center text-sm text-slate-400 dark:text-slate-400">
                        এখনো কোনো task নেই — ডেইলি রুটিন থেকে লোড করুন অথবা নতুন task যোগ করুন।
                      </p>
                    )}
                    {tasks.map((t) => (
                      <div
                        key={t.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                          t.completed
                            ? 'border-blue-200 dark:border-blue-500/30 bg-blue-50/50 dark:bg-blue-500/10'
                            : 'border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-slate-800/60 hover:border-blue-300 dark:hover:border-blue-500/50'
                        }`}
                      >
                        <button
                          onClick={() => toggleTask(t.id)}
                          className="flex items-center gap-3 text-left min-w-0 flex-1"
                        >
                          {t.completed ? (
                            <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0" />
                          ) : (
                            <Circle className="h-5 w-5 text-slate-300 dark:text-slate-400 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p
                              className={`text-[15px] font-bold leading-snug break-words ${
                                t.completed ? 'line-through text-slate-400 dark:text-slate-400' : 'text-slate-800 dark:text-white'
                              }`}
                            >
                              {t.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-300">{t.subject}</p>
                          </div>
                        </button>
                        <button
                          onClick={() => deleteTask(t.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 transition"
                          title="Delete"
                          aria-label="টাস্ক মুছুন"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Exam Room Card */}
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 mb-3">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      {isSupabaseConfigured ? 'Supabase Realtime সংযুক্ত' : 'লোকাল প্র্যাকটিস মোড'}
                    </span>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">লাইভ এক্সাম রুম</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                      একই কোড ব্যবহার করে একাধিক শিক্ষার্থী একসাথে রিয়েলটাইম পরীক্ষা দিতে পারবে।
                    </p>
                  </div>

                  <button
                    onClick={() => setActiveTab('live')}
                    className="mt-6 w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-700 transition shadow-sm"
                  >
                    লাইভ রুমে প্রবেশ করুন
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'routine' && (
            <DailyRoutine
              onCopyToToday={() => {
                loadRoutineTasks()
                setActiveTab('tasks')
              }}
            />
          )}

          {activeTab === 'tasks' && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">আজকের পড়া</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    শুধু আজকের পড়া ও আগের দিনের মিস হওয়া বাকি টপিকগুলো এখানে থাকবে।
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('routine')}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                  >
                    ডেইলি রুটিন দেখুন
                  </button>
                  <button
                    type="button"
                    onClick={() => loadRoutineTasks()}
                    className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-sm"
                  >
                    + ফাইনাল রুটিন লোড করুন (৬.৫ ঘণ্টা)
                  </button>
                  <span className="rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-500/30 px-3 py-1 text-xs font-bold text-blue-700 dark:text-blue-300">
                    {completedTasks}/{tasks.length} ({taskPct}%)
                  </span>
                </div>
              </div>

              <form onSubmit={handleAddTask} className="grid gap-3 sm:grid-cols-12">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="নতুন টাস্ক লেখো (যেমন: ভেক্টর ২৫টি MCQ সলভ)..."
                  className="sm:col-span-6 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                />
                <select
                  value={newTaskSubject}
                  onChange={(e) => setNewTaskSubject(e.target.value)}
                  className="sm:col-span-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                >
                  {HSC_SUBJECTS.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="sm:col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 transition"
                >
                  <Plus className="h-4 w-4" />
                  যোগ করুন
                </button>
              </form>

              <div className="space-y-2.5">
                {tasks.length === 0 && (
                  <p className="py-8 text-center text-sm text-slate-400 dark:text-slate-400">
                    এখনো কোনো task নেই — ডেইলি রুটিন লোড করুন অথবা উপরে নতুন task যোগ করুন।
                  </p>
                )}
                {tasks.map((t) => (
                  <div
                    key={t.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-4 transition ${
                      t.completed
                        ? 'border-blue-200 dark:border-blue-500/30 bg-blue-50/50 dark:bg-blue-500/10'
                        : 'border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-800/60'
                    }`}
                  >
                    <button
                      onClick={() => toggleTask(t.id)}
                      className="flex items-center gap-3 text-left flex-1 min-w-0"
                    >
                      {t.completed ? (
                        <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0" />
                      ) : (
                        <Circle className="h-5 w-5 text-slate-300 dark:text-slate-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className={`text-[15px] font-bold leading-snug break-words ${t.completed ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-900 dark:text-slate-100'}`}>
                          {t.title}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <p className="text-xs font-medium text-slate-500 dark:text-slate-300">{t.subject}</p>
                          {t.missed && !t.completed && (
                            <span className="rounded-full bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/40 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                              মিস হওয়া / বাকি
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => deleteTask(t.id)}
                      className="p-2 text-slate-400 hover:text-rose-500 transition"
                      aria-label="টাস্ক মুছুন"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'live' && (
            <Suspense fallback={tabFallback}>
              <LiveExamRoom />
            </Suspense>
          )}

          {activeTab === 'questions' && (
            <Suspense fallback={tabFallback}>
              <QuestionBank />
            </Suspense>
          )}

          {activeTab === 'syllabus' && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
              <SyllabusTracker
                progressMap={syllabusProgress}
                onUpdateStatus={updateChapterStatus}
              />
            </div>
          )}

          {activeTab === 'focus' && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
              <FocusTimer
                sessions={sessions}
                onAddSession={(s) => {
                  setSessions((prev) => [...prev, s])
                  syncFocusSession(user, s)
                }}
              />
            </div>
          )}

          {activeTab === 'commitment' && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
              <CommitmentMode
                checkedRules={checkedRules}
                onToggleRule={toggleRule}
                pledgeSigned={pledgeSigned}
                onSignPledge={() => {
                  setPledgeSigned(true)
                  syncCommitment(user, { pledgeSigned: true, checkedRules, reflection })
                }}
                reflection={reflection}
                onChangeReflection={(val) => {
                  setReflection(val)
                  scheduleCommitmentSync()
                }}
              />
            </div>
          )}

          {activeTab === 'leaderboard' && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
                <Trophy className="h-5 w-5 text-amber-500" />
                HSC 2028 ডিসিপ্লিন লিডারবোর্ড
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">
                তোমার আজকের ডিসিপ্লিন স্কোর:{' '}
                <strong className="text-blue-600 dark:text-blue-400">{disciplineScore}%</strong>
              </p>
              {!isRealLeaderboard && (
                <p className="text-xs text-slate-400 dark:text-slate-400 mb-4">
                  এখনো কোনো profile নেই — signup/login করলেই তোমার নাম এখানে আসবে।
                </p>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-3 px-3">Rank</th>
                      <th className="py-3 px-3">শিক্ষার্থী</th>
                      <th className="py-3 px-3">কলেজ</th>
                      <th className="py-3 px-3 text-right">স্ট্রিক</th>
                      <th className="py-3 px-3 text-right">মোট ঘণ্টা</th>
                      <th className="py-3 px-3 text-right">স্কোর</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {displayedLeaderboard.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 px-3 text-center text-sm text-slate-400 dark:text-slate-400">
                          এখনো কোনো শিক্ষার্থী নেই — signup/login করলেই এখানে তোমার নাম আসবে।
                        </td>
                      </tr>
                    ) : (
                      displayedLeaderboard.map((row, idx) => (
                      <tr
                        key={row.key}
                        className={
                          row.isYou
                            ? 'bg-blue-50/70 dark:bg-blue-500/15'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 transition'
                        }
                      >
                        <td className="py-3 px-3 font-bold text-blue-700 dark:text-blue-400">#{idx + 1}</td>
                        <td className="py-3 px-3 font-semibold text-slate-900 dark:text-slate-100">
                          {row.name}
                          {row.isYou && (
                            <span className="ml-1.5 rounded-full bg-blue-100 dark:bg-blue-500/25 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300">
                              তুমি
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-500 dark:text-slate-400">{row.college}</td>
                        <td className="py-3 px-3 text-right text-emerald-600 dark:text-emerald-400 font-semibold">{row.streak}d</td>
                        <td className="py-3 px-3 text-right text-slate-600 dark:text-slate-300">{row.hours}h</td>
                        <td className="py-3 px-3 text-right font-extrabold text-blue-700 dark:text-blue-400">{row.score}</td>
                      </tr>
                    )))}
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {authModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={authModalOpen}
            onClose={() => setAuthModalOpen(false)}
            user={user}
          />
        </Suspense>
      )}
    </div>
  )
}
