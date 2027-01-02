import { lazy, Suspense, useEffect, useState } from 'react'
import {
  LayoutGrid,
  Calendar,
  BookOpen,
  Radio,
  Timer,
  ShieldCheck,
  Trophy,
  Clock,
  FileQuestion,
  Menu,
  X,
  Sun,
  Moon,
  Globe,
  CloudOff,
  MoreHorizontal,
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import { useStore, useCommands } from './store/store'
import { Card } from './components/ui'
import AuthModal from './components/AuthModal'
import Dashboard from './features/dashboard/Dashboard'
import Routine from './features/routine/Routine'
import Tasks from './features/tasks/Tasks'
import Syllabus from './features/syllabus/Syllabus'
import Commitment from './features/commitment/Commitment'
import Leaderboard from './features/leaderboard/Leaderboard'

// Heavy views load on demand (smaller first paint) but stay mounted after load
const ExamRoom = lazy(() => import('./features/exam/ExamRoom'))
const QuestionBank = lazy(() => import('./features/questions/QuestionBank'))
const FocusTimer = lazy(() => import('./features/focus/FocusTimer'))

// Bottom tab bar (mobile): the four most-used destinations + the "more" drawer
const BOTTOM_ITEMS = [
  { id: 'dashboard', icon: LayoutGrid, label: 'হোম' },
  { id: 'tasks', icon: Calendar, label: 'পড়া' },
  { id: 'focus', icon: Timer, label: 'ফোকাস' },
  { id: 'live', icon: Radio, label: 'লাইভ', live: true },
]

const NAV_ITEMS = [
  { id: 'dashboard', label: 'ড্যাশবোর্ড', en: 'Dashboard', icon: LayoutGrid },
  { id: 'routine', label: 'ডেইলি রুটিন', en: 'Daily Routine', icon: Clock },
  { id: 'tasks', label: 'আজকের পড়া', en: "Today's Study", icon: Calendar },
  { id: 'syllabus', label: 'বিষয় ও অধ্যায়', en: 'Subjects & Chapters', icon: BookOpen },
  { id: 'live', label: 'লাইভ এক্সাম রুম', en: 'Live Exam Room', icon: Radio, live: true },
  { id: 'questions', label: 'প্রশ্নব্যাংক', en: 'Question Bank', icon: FileQuestion },
  { id: 'focus', label: 'ফোকাস টাইমার', en: 'Focus Timer', icon: Timer },
  { id: 'commitment', label: 'কমিটমেন্ট মোড', en: 'Commitment Mode', icon: ShieldCheck },
  { id: 'leaderboard', label: 'লিডারবোর্ড', en: 'Leaderboard', icon: Trophy },
]

export default function App() {
  const { state } = useStore()
  const commands = useCommands()
  const [activeTab, setActiveTab] = useState('dashboard')
  const [lang, setLang] = useState('bn')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('hsc2028_theme') === 'dark'
    } catch {
      return false
    }
  })

  // Theme (inline <head> script already applied it pre-paint; this keeps it in sync)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    try {
      localStorage.setItem('hsc2028_theme', darkMode ? 'dark' : 'light')
    } catch {
      // ignore
    }
  }, [darkMode])

  // Close mobile menu on Escape
  useEffect(() => {
    if (!mobileMenuOpen) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mobileMenuOpen])

  // Scroll to top when switching sections (mobile UX)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [activeTab])

  // Supabase auth session → store
  useEffect(() => {
    if (!supabase) return undefined
    supabase.auth
      .getSession()
      .then(({ data }) => commands.setUser(data?.session?.user ?? null))
      .catch(() => commands.setUser(null))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      commands.setUser(session?.user ?? null)
    })
    return () => {
      try {
        listener?.subscription?.unsubscribe()
      } catch {
        // ignore
      }
    }
  }, [commands])

  const switchTab = (id) => {
    setActiveTab(id)
    setMobileMenuOpen(false)
  }

  const user = state.user

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex transition-colors duration-200">
      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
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
              <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                HSC ডিসিপ্লিন
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">শুধুমাত্র বিজ্ঞান · ২০২৮</p>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="মেনু বন্ধ করুন"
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
                  <Icon
                    className={`h-4 w-4 ${
                      active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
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
              <span
                className={`h-2 w-2 rounded-full ${isSupabaseConfigured ? 'bg-emerald-500' : 'bg-blue-500'}`}
              />
              {isSupabaseConfigured ? 'Supabase সংযুক্ত' : 'Local Mode চালু'}
            </div>
            HSC 2028 Science Group
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 flex items-center justify-between transition-colors">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="মেনু খুলুন"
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
              aria-label="অ্যাকাউন্ট"
            >
              {user ? (user.user_metadata?.full_name || user.email || 'S')[0].toUpperCase() : 'S'}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto pb-28 lg:pb-8">
          {/* Guest-mode warning: local-only data can be lost — sign in to protect it */}
          {!user && isSupabaseConfigured && (
            <div className="page-enter mb-4 sm:mb-6 flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-amber-300/70 dark:border-amber-400/30 bg-amber-50 dark:bg-amber-400/10 p-4">
              <CloudOff className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <p className="flex-1 text-sm leading-relaxed text-amber-800 dark:text-amber-200">
                তোমার সব ডাটা এখন শুধু এই ব্রাউজারে সেভ হচ্ছে — ব্রাউজারের ডাটা মুছে গেলে সব হারিয়ে যাবে।{' '}
                <span className="font-semibold">
                  অ্যাকাউন্ট খুললে সব ডাটা (টাস্ক, সিলেবাস, ফোকাস, প্রশ্নব্যাংক, এক্সাম) তোমার অ্যাকাউন্টে সেভ হবে
                </span>{' '}
                — যেকোনো ডিভাইস থেকে লগইন করলেই সব ফিরে পাবে।
              </p>
              <button
                onClick={() => setAuthModalOpen(true)}
                className="shrink-0 rounded-xl bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 text-sm font-semibold shadow-sm transition"
              >
                লগইন / সাইন-আপ
              </button>
            </div>
          )}
          {/* Conditional (light) views */}
          {activeTab === 'dashboard' && (
            <div className="page-enter">
              <Dashboard onNavigate={switchTab} lang={lang} />
            </div>
          )}
          {activeTab === 'routine' && (
            <div className="page-enter">
              <Routine onCopied={() => switchTab('tasks')} />
            </div>
          )}
          {activeTab === 'tasks' && (
            <div className="page-enter">
              <Tasks />
            </div>
          )}
          {activeTab === 'syllabus' && (
            <div className="page-enter">
              <Syllabus />
            </div>
          )}
          {activeTab === 'commitment' && (
            <div className="page-enter">
              <Commitment />
            </div>
          )}
          {activeTab === 'leaderboard' && (
            <div className="page-enter">
              <Leaderboard />
            </div>
          )}

          {/* Persistent views (stay mounted so running exams/timers survive navigation) */}
          <Suspense
            fallback={
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-sm text-slate-400">
                লোড হচ্ছে…
              </div>
            }
          >
            <div className="page-enter" style={activeTab === 'live' ? undefined : { display: 'none' }}>
              <ExamRoom />
            </div>
            <div className="page-enter" style={activeTab === 'questions' ? undefined : { display: 'none' }}>
              <QuestionBank />
            </div>
            <div className="page-enter" style={activeTab === 'focus' ? undefined : { display: 'none' }}>
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
                <FocusTimer />
              </div>
            </div>
          </Suspense>
        </main>

        {/* Mobile bottom tab bar — native-app feel */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 pb-[env(safe-area-inset-bottom)]">
          <div className="grid grid-cols-5 max-w-6xl mx-auto">
            {BOTTOM_ITEMS.map((item) => {
              const Icon = item.icon
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => switchTab(item.id)}
                  className={`relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition ${
                    active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                  {item.live && (
                    <span className="absolute top-2 right-1/2 translate-x-4 h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  )}
                </button>
              )
            })}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400"
            >
              <MoreHorizontal className="h-5 w-5" />
              আরও
            </button>
          </div>
        </nav>
      </div>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} user={user} />
    </div>
  )
}
