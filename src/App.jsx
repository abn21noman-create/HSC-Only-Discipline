import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
  Globe,
  Menu,
  X,
  Sun,
  Moon,
  Clock,
  FileQuestion,
} from 'lucide-react'
import {
  DEFAULT_DISCIPLINE_RULES,
  DEFAULT_TASKS,
  FINAL_DAILY_ROUTINE,
  HSC_SUBJECTS,
} from './data/syllabus'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import { diffDays, todayKey } from './lib/date'
import {
  fetchCloudSnapshot,
  syncAddTask,
  syncChapterStatus,
  syncCommitment,
  syncDeleteTask,
  syncFocusSession,
  syncToggleTask,
} from './lib/cloudSync'
import FocusTimer from './components/FocusTimer'
import SyllabusTracker from './components/SyllabusTracker'
import CommitmentMode from './components/CommitmentMode'
import LiveExamRoom from './components/LiveExamRoom'
import AuthModal from './components/AuthModal'
import DailyRoutine from './components/DailyRoutine'
import QuestionBank from './components/QuestionBank'

const STORAGE_KEY = 'hsc2028_only_discipline_v1'
const getTodayKey = todayKey

// Keep only today's tasks + still-pending carry-overs, and recompute the
// "missed" flag against the given day. Used for both localStorage loads and
// cloud hydration so the two behave identically.
function normalizeTasks(rawTasks, today) {
  const list = Array.isArray(rawTasks) ? rawTasks : DEFAULT_TASKS
  return list
    .filter(Boolean) // corrupted entries (null/undefined) must not crash the UI
    .filter((t) => !t.completed || !t.taskDate || t.taskDate === today)
    .map((t) => {
      if (!t.taskDate) return { ...t, taskDate: today, missed: Boolean(t.missed) }
      if (t.taskDate < today && !t.completed) return { ...t, missed: true }
      return t
    })
}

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

export default function App() {
  const saved = useMemo(() => loadState(), [])
  const [activeTab, setActiveTab] = useState('dashboard')
  const [lang, setLang] = useState('bn')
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

  // Close mobile menu on Escape key
  useEffect(() => {
    if (!mobileMenuOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mobileMenuOpen])

  // Return to the top of the page when switching sections (mobile UX)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [activeTab])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession()
      .then(({ data }) => setUser(data?.session?.user ?? null))
      .catch(() => setUser(null))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => {
      try {
        listener?.subscription?.unsubscribe()
      } catch {
        // ignore cleanup errors
      }
    }
  }, [])

  // Live hydrate from Supabase when user logs in.
  // MERGE strategy: the cloud is the source of truth for existing rows, but
  // any local-only work (created offline / before login) is kept and pushed
  // up — so signing in never wipes offline progress.
  useEffect(() => {
    if (!user) return
    let active = true
    fetchCloudSnapshot(user)
      .then(async (snap) => {
        if (!active || !snap) return
        const today = getTodayKey()

        // --- Tasks: union by title+date (routine copies deduped) ---
        if (Array.isArray(snap.tasks)) {
          if (snap.tasks.length > 0) {
            const routineTitles = new Set(FINAL_DAILY_ROUTINE.map((i) => i.title))
            const seenRoutine = new Set()
            const cloudTasks = normalizeTasks(snap.tasks, today).filter((t) => {
              if (!routineTitles.has(t.title)) return true
              const key = `${t.title}|${t.taskDate}`
              if (seenRoutine.has(key)) return false // legacy duplicates from old routine loader
              seenRoutine.add(key)
              return true
            })
            const cloudKeys = new Set(cloudTasks.map((t) => `${t.title}|${t.completed}|${t.taskDate}`))
            const localOnly = tasksRef.current.filter(
              (t) =>
                t &&
                (!t.completed || t.taskDate === today) &&
                !cloudKeys.has(`${t.title}|${t.completed}|${t.taskDate}`)
            )
            const syncedLocal = await Promise.all(
              localOnly.map(async (t) => {
                const row = await syncAddTask(user, t)
                return row?.id ? { ...t, id: row.id } : t
              })
            )
            if (!active) return
            // Functional update: tasks added while syncing (await window)
            // are read from the latest state and kept, never overwritten.
            setTasks((prev) => {
              const keyOf = (t) => `${t.title}|${t.completed}|${t.taskDate}`
              const keys = new Set(cloudTasks.map(keyOf))
              const extra = prev.filter(
                (t) => t && (!t.completed || t.taskDate === today) && !keys.has(keyOf(t))
              )
              return [...extra, ...cloudTasks]
            })
          } else {
            // Empty cloud (fresh account): push local tasks up so nothing is lost.
            const localOnly = tasksRef.current.filter(
              (t) => t && (!t.completed || t.taskDate === today)
            )
            const syncedLocal = await Promise.all(
              localOnly.map(async (t) => {
                const row = await syncAddTask(user, t)
                return row?.id ? { ...t, id: row.id } : t
              })
            )
            if (!active) return
            if (syncedLocal.length > 0) {
              setTasks((prev) => {
                const keyOf = (t) => `${t.title}|${t.completed}|${t.taskDate}`
                const keys = new Set(syncedLocal.map(keyOf))
                const extra = prev.filter(
                  (t) => t && (!t.completed || t.taskDate === today) && !keys.has(keyOf(t))
                )
                return [...extra, ...syncedLocal]
              })
            }
          }
        }

        // --- Syllabus progress: most advanced status wins, then push back ---
        const RANK = { not_started: 0, in_progress: 1, completed: 2, revision: 3 }
        const localProgress = syllabusProgressRef.current || {}
        if (snap.syllabusProgress && Object.keys(snap.syllabusProgress).length > 0) {
          const merged = { ...localProgress }
          Object.entries(snap.syllabusProgress).forEach(([chapterId, status]) => {
            if ((RANK[status] ?? 0) > (RANK[merged[chapterId]] ?? -1)) {
              merged[chapterId] = status
            }
          })
          setSyllabusProgress(merged)
          Object.entries(localProgress).forEach(([chapterId, status]) => {
            if ((RANK[status] ?? 0) > (RANK[snap.syllabusProgress[chapterId]] ?? -1)) {
              syncChapterStatus(user, chapterId, status)
            }
          })
        } else if (Object.keys(localProgress).length > 0) {
          // Cloud empty: push all local progress up.
          Object.entries(localProgress).forEach(([chapterId, status]) => {
            if (status && status !== 'not_started') {
              syncChapterStatus(user, chapterId, status)
            }
          })
        }

        // --- Focus sessions: union; local-only ones get pushed up ---
        if (Array.isArray(snap.sessions) && snap.sessions.length > 0) {
          const keyOf = (s) => `${s.subject}|${s.minutes}|${s.completedAt}`
          const cloudKeys = new Set(snap.sessions.map(keyOf))
          const localExtra = (sessionsRef.current || []).filter((s) => !cloudKeys.has(keyOf(s)))
          localExtra.forEach((s) => syncFocusSession(user, s))
          if (localExtra.length > 0) {
            setSessions((prev) => {
              const prevKeys = new Set(prev.map(keyOf))
              return [...prev, ...snap.sessions.filter((s) => !prevKeys.has(keyOf(s)))]
            })
          }
        }

        // --- Commitment: union rules, OR the pledge, keep local reflection ---
        if (snap.commitment) {
          const mergedPledge = pledgeSignedRef.current || Boolean(snap.commitment.pledgeSigned)
          const mergedRules = Array.from(
            new Set([...(checkedRulesRef.current || []), ...(snap.commitment.checkedRules || [])])
          )
          const mergedReflection = (reflectionRef.current || '').trim()
            ? reflectionRef.current
            : snap.commitment.reflection || ''
          setPledgeSigned(mergedPledge)
          setCheckedRules(mergedRules)
          setReflection(mergedReflection)
          syncCommitment(user, {
            pledgeSigned: mergedPledge,
            checkedRules: mergedRules,
            reflection: mergedReflection,
          })
        }
      })
      .catch(() => {
        // silently ignore sync errors
      })
    return () => {
      active = false
    }
  }, [user])

  const [tasks, setTasks] = useState(() => normalizeTasks(saved?.tasks, getTodayKey()))
  const [syllabusProgress, setSyllabusProgress] = useState(
    saved?.syllabusProgress && typeof saved.syllabusProgress === 'object' ? saved.syllabusProgress : {}
  )
  const [sessions, setSessions] = useState(() =>
    Array.isArray(saved?.sessions) ? saved.sessions : []
  )
  const [checkedRules, setCheckedRules] = useState(() =>
    Array.isArray(saved?.checkedRules) ? saved.checkedRules : []
  )
  const [pledgeSigned, setPledgeSigned] = useState(saved?.pledgeSigned ?? false)
  const [reflection, setReflection] = useState(saved?.reflection ?? '')
  const pledgeSignedRef = useRef(pledgeSigned)
  const reflectionRef = useRef(reflection)
  const checkedRulesRef = useRef(checkedRules)
  const reflectionSyncTimerRef = useRef(null)
  // Latest-value refs used by the cloud-merge hydration effect
  const tasksRef = useRef(tasks)
  const sessionsRef = useRef(sessions)
  const syllabusProgressRef = useRef(syllabusProgress)
  useEffect(() => { pledgeSignedRef.current = pledgeSigned }, [pledgeSigned])
  useEffect(() => { reflectionRef.current = reflection }, [reflection])
  useEffect(() => { checkedRulesRef.current = checkedRules }, [checkedRules])
  useEffect(() => { tasksRef.current = tasks })
  useEffect(() => { sessionsRef.current = sessions })
  useEffect(() => { syllabusProgressRef.current = syllabusProgress })
  // Clear any pending debounced reflection sync on unmount
  useEffect(() => () => clearTimeout(reflectionSyncTimerRef.current), [])
  const [streak, setStreak] = useState(() => {
    try {
      const raw = localStorage.getItem('hsc2028_streak_info')
      return raw ? JSON.parse(raw) : { count: saved?.streak ?? 0, lastDate: null }
    } catch {
      return { count: saved?.streak ?? 0, lastDate: null }
    }
  })

  // Streak logic: run once on mount to check/correct streak based on last active date
  // Uses functional update to avoid stale state; only runs on mount intentionally
  useEffect(() => {
    const today = getTodayKey()
    setStreak((prev) => {
      if (prev.lastDate === today) return prev // Already active today
      if (!prev.lastDate) return { count: 1, lastDate: today } // First time user
      const gap = diffDays(prev.lastDate, today)
      if (gap === 1) return { count: prev.count + 1, lastDate: today }
      if (gap > 1) return { count: 1, lastDate: today }
      return prev
    })
  }, [])

  // Save streak to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('hsc2028_streak_info', JSON.stringify(streak))
    } catch {
      // ignore
    }
  }, [streak])

  const markActiveToday = useCallback(() => {
    const today = getTodayKey()
    setStreak((prev) => {
      if (prev.lastDate === today) return prev
      if (prev.lastDate) {
        const gap = diffDays(prev.lastDate, today)
        if (gap === 1) {
          return { count: prev.count + 1, lastDate: today }
        } else if (gap > 1) {
          return { count: 1, lastDate: today }
        }
      }
      return { count: 1, lastDate: today }
    })
  }, [])

  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskSubject, setNewTaskSubject] = useState(HSC_SUBJECTS[0].name)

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
          streak: streak.count,
        })
      )
    } catch {
      // ignore storage errors
    }
  }, [tasks, syllabusProgress, sessions, checkedRules, pledgeSigned, reflection, streak.count])

  const totalChapters = useMemo(
    () => HSC_SUBJECTS.reduce((acc, s) => acc + s.chapters.length, 0),
    []
  )
  const completedTasks = tasks.filter((t) => t.completed).length
  const taskPct = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0
  const totalFocusMinutes = sessions.reduce((acc, s) => acc + s.minutes, 0)
  const disciplineScore = Math.min(
    100,
    Math.round(
      taskPct * 0.4 +
        (checkedRules.length / Math.max(1, DEFAULT_DISCIPLINE_RULES.length)) * 40 +
        (pledgeSigned ? 20 : 0)
    )
  )

  const handleAddTask = async (e) => {
    e.preventDefault()
    if (!newTaskTitle.trim()) return
    const tempId = `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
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

  const handleAddSession = useCallback(
    (s) => {
      setSessions((prev) => [
        ...prev,
        { ...s, id: `${s.id || `s-${Date.now()}`}-${Math.random().toString(36).slice(2, 7)}` },
      ])
      syncFocusSession(user, s)
      markActiveToday()
    },
    [user, markActiveToday]
  )

  const toggleTask = (id) => {
    const target = tasks.find((t) => t.id === id)
    const nextCompleted = target ? !target.completed : false
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: nextCompleted } : t)))
    if (nextCompleted) markActiveToday()
    syncToggleTask(user, id, nextCompleted)
  }

  const deleteTask = (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id))
    syncDeleteTask(user, id)
  }

  const updateChapterStatus = (chapterId, status) => {
    setSyllabusProgress((prev) => ({ ...prev, [chapterId]: status }))
    if (status === 'completed' || status === 'revision') markActiveToday()
    syncChapterStatus(user, chapterId, status)
  }

  const toggleRule = useCallback(
    (ruleId) => {
      const next = checkedRules.includes(ruleId)
        ? checkedRules.filter((id) => id !== ruleId)
        : [...checkedRules, ruleId]
      setCheckedRules(next)
      markActiveToday()
      // Read latest pledgeSigned/reflection via refs so this is always current
      syncCommitment(user, {
        pledgeSigned: pledgeSignedRef.current,
        checkedRules: next,
        reflection: reflectionRef.current,
      })
    },
    [checkedRules, user, markActiveToday]
  )

  // Load the fixed daily routine into "Today's Study".
  // Keeps every still-pending task (today's manual tasks + missed carry-overs)
  // and drops old routine copies so repeated loads never duplicate them.
  const routineLoadingRef = useRef(false)
  const loadRoutineIntoToday = useCallback(async () => {
    if (routineLoadingRef.current) return // guard against double-click
    routineLoadingRef.current = true
    try {
      const today = getTodayKey()
      const routineTitles = new Set(FINAL_DAILY_ROUTINE.map((item) => item.title))
      const routineTasks = FINAL_DAILY_ROUTINE.map((item, idx) => ({
        id: `r-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        title: item.title,
        subject: item.subject,
        durationMin: item.durationMin,
        completed: false,
        taskDate: today,
        missed: false,
      }))
      // Sync first so later toggles/deletes get a real cloud id back.
      const syncedTasks = await Promise.all(
        routineTasks.map(async (rt) => {
          const savedRow = await syncAddTask(user, rt)
          return savedRow?.id ? { ...rt, id: savedRow.id } : rt
        })
      )
      // Functional update: any task the user added while the sync was in
      // flight is read from the LATEST state, so nothing gets lost.
      setTasks((prev) => {
        const carry = prev.filter((t) => t && !t.completed && !routineTitles.has(t.title))
        return [...carry, ...syncedTasks]
      })
    } finally {
      routineLoadingRef.current = false
    }
  }, [tasks, user])

  const switchTab = (id) => {
    setActiveTab(id)
    setMobileMenuOpen(false)
  }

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
            className="lg:hidden rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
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
                  {lang === 'bn' ? item.label : item.en}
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
              className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden sm:inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-500/30 px-3.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
              HSC 2028 · Science
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setDarkMode((d) => !d)}
              className="inline-flex items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2 text-slate-700 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
              title={darkMode ? 'Light Mode' : 'Dark Mode'}
              aria-label={darkMode ? 'লাইট মোড' : 'ডার্ক মোড'}
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setLang((l) => (l === 'bn' ? 'en' : 'bn'))}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
            >
              <Globe className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
              {lang === 'bn' ? 'EN' : 'বাং'}
            </button>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="h-9 w-9 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shadow-sm hover:bg-blue-700 transition"
              title={user ? user.email : 'লগইন / সাইন আপ'}
            >
              {user
                ? (user.user_metadata?.full_name || user.email || 'S')[0].toUpperCase()
                : 'S'}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <div className="page-enter space-y-6">
              {/* Hero Banner */}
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
                      {lang === 'bn'
                        ? 'স্বাগতম, বিজ্ঞান বিভাগের শিক্ষার্থী'
                        : 'Welcome, Science Student'}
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
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">স্টাডি স্ট্রিক</p>
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-white">{streak.count} দিন</p>
                  <p className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {streak.lastDate === getTodayKey() ? '✓ আজ সক্রিয়' : 'আজ শুরু করুন'}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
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

                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">বিজ্ঞান বিষয়</p>
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-white">{HSC_SUBJECTS.length}</p>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{totalChapters}টি অধ্যায় · পূর্ণ সিলেবাস</p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">লাইভ রুম</p>
                  <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-2 mt-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    প্রস্তুত
                  </p>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">রিয়েলটাইম মাল্টি-ইউজার</p>
                </div>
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

                  <form onSubmit={handleAddTask} className="flex gap-2 mb-4">
                    <input
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder="নতুন টাস্ক যোগ করুন (যেমন: ভেক্টর সৃজনশীল)"
                      className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition shadow-sm"
                    >
                      যোগ করুন
                    </button>
                  </form>

                  <div className="space-y-2">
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
                          onClick={() => toggleTask(t.id)}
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
                                t.completed ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-800 dark:text-slate-100'
                              }`}
                            >
                              {t.title}
                            </p>
                            <p className="text-[11px] text-slate-400 dark:text-slate-500">{t.subject}</p>
                          </div>
                        </button>
                        <button
                          onClick={() => deleteTask(t.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 transition"
                          title="Delete"
                          aria-label="টাস্ক ডিলিট করুন"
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
                      Supabase Realtime সংযুক্ত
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
                loadRoutineIntoToday()
                setActiveTab('tasks')
              }}
            />
          )}

          {activeTab === 'tasks' && (
            <div className="page-enter rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-5">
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
                    onClick={loadRoutineIntoToday}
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
                {tasks.map((t) => (
                  <div
                    key={t.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-4 transition ${
                      t.completed
                        ? 'border-blue-200 dark:border-blue-500/30 bg-blue-50/50 dark:bg-blue-500/10'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60'
                    }`}
                  >
                    <button
                      onClick={() => toggleTask(t.id)}
                      className="flex items-center gap-3 text-left flex-1 min-w-0"
                    >
                      {t.completed ? (
                        <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0" />
                      ) : (
                        <Circle className="h-5 w-5 text-slate-300 dark:text-slate-600 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className={`text-sm font-semibold truncate ${t.completed ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-900 dark:text-slate-100'}`}>
                          {t.title}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <p className="text-xs text-slate-500 dark:text-slate-400">{t.subject}</p>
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
                      aria-label="টাস্ক ডিলিট করুন"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stateful views stay mounted (hidden via CSS) so a running exam
              room, focus timer, or half-filled question form survives
              navigating between tabs. */}
          <div className="page-enter" style={activeTab === 'live' ? undefined : { display: 'none' }}>
            <LiveExamRoom />
          </div>

          <div className="page-enter" style={activeTab === 'questions' ? undefined : { display: 'none' }}>
            <QuestionBank />
          </div>

          {activeTab === 'syllabus' && (
            <div className="page-enter rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
              <SyllabusTracker
                progressMap={syllabusProgress}
                onUpdateStatus={updateChapterStatus}
              />
            </div>
          )}

          <div
            className="page-enter rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm"
            style={activeTab === 'focus' ? undefined : { display: 'none' }}
          >
            <FocusTimer
              sessions={sessions}
              onAddSession={handleAddSession}
            />
          </div>

          {activeTab === 'commitment' && (
            <div className="page-enter rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
              <CommitmentMode
                checkedRules={checkedRules}
                onToggleRule={toggleRule}
                pledgeSigned={pledgeSigned}
                onSignPledge={() => {
                  setPledgeSigned(true)
                  markActiveToday()
                  syncCommitment(user, { pledgeSigned: true, checkedRules, reflection })
                }}
                reflection={reflection}
                onChangeReflection={(val) => {
                  setReflection(val)
                  // Debounced cloud sync — avoid one Supabase write per keystroke
                  clearTimeout(reflectionSyncTimerRef.current)
                  reflectionSyncTimerRef.current = setTimeout(() => {
                    syncCommitment(user, {
                      pledgeSigned: pledgeSignedRef.current,
                      checkedRules: checkedRulesRef.current,
                      reflection: val,
                    })
                  }, 800)
                }}
              />
            </div>
          )}

          {activeTab === 'leaderboard' && (
            <div className="page-enter rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
                <Trophy className="h-5 w-5 text-amber-500" />
                HSC 2028 ডিসিপ্লিন লিডারবোর্ড
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
                তোমার বর্তমান স্কোর: <strong className="text-blue-600 dark:text-blue-400">{disciplineScore}%</strong>
              </p>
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
                    <tr className="bg-blue-50/70 dark:bg-blue-500/15">
                      <td className="py-3 px-3 font-bold text-blue-700 dark:text-blue-300">You</td>
                      <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">তুমি (HSC 2028)</td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300">Science Group</td>
                      <td className="py-3 px-3 text-right text-emerald-600 dark:text-emerald-400 font-semibold">{streak.count}d</td>
                      <td className="py-3 px-3 text-right text-slate-600 dark:text-slate-300">{(totalFocusMinutes / 60).toFixed(1)}h</td>
                      <td className="py-3 px-3 text-right font-extrabold text-blue-700 dark:text-blue-300">{disciplineScore * 10}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        user={user}
      />
    </div>
  )
}
