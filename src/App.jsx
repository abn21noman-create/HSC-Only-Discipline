import { useEffect, useState } from 'react'
import {
  BookOpenCheck,
  DoorOpen,
  Flame,
  Home as HomeIcon,
  ListChecks,
  PenLine,
  ShieldCheck,
  Timer,
  UserRound,
} from 'lucide-react'
import { db } from './core/supabase'
import { useApp } from './core/store'
import AuthModal from './ui/Auth'
import Home from './views/Home'
import Study from './views/Study'
import Track from './views/Track'
import Focus from './views/Focus'
import Bank from './views/Bank'
import Hall from './views/Hall'
import Pledge from './views/Pledge'
import Rank from './views/Rank'

const NAV = [
  { id: 'home', label: 'হোম', icon: HomeIcon, view: Home },
  { id: 'study', label: 'পড়া', icon: ListChecks, view: Study },
  { id: 'track', label: 'ট্র্যাক', icon: BookOpenCheck, view: Track },
  { id: 'focus', label: 'ফোকাস', icon: Timer, view: Focus },
  { id: 'bank', label: 'মক', icon: PenLine, view: Bank },
  { id: 'hall', label: 'হল', icon: DoorOpen, view: Hall },
  { id: 'pledge', label: 'শপথ', icon: ShieldCheck, view: Pledge },
  { id: 'rank', label: 'র‍্যাংক', icon: Flame, view: Rank },
]

export default function App() {
  const { state, commands } = useApp()
  const [tab, setTab] = useState('home')
  const [authOpen, setAuthOpen] = useState(false)

  // session wiring: existing sessions restore silently; sign-out clears `me`
  useEffect(() => {
    if (!db) return undefined
    db.auth.getSession().then(({ data }) => {
      if (data.session?.user) commands.setMe(data.session.user)
    })
    const { data: sub } = db.auth.onAuthStateChange((_evt, session) => {
      commands.setMe(session?.user ?? null)
    })
    return () => sub.subscription.unsubscribe()
  }, [commands])

  const active = NAV.find((n) => n.id === tab) || NAV[0]
  const View = active.view
  const me = state.me

  return (
    <div className="min-h-screen mesh text-slate-900 dark:text-white pb-24 md:pb-8">
      {/* top bar */}
      <header className="sticky top-0 z-40 border-b border-white/30 dark:border-white/10 bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl">
        <div className="mx-auto max-w-3xl px-4 h-14 flex items-center justify-between gap-3">
          <button onClick={() => setTab('home')} className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl grad-brand text-white shadow-md shadow-violet-500/30">
              <Flame className="h-4 w-4" />
            </span>
            <span className="text-left leading-none">
              <span className="block text-sm font-black grad-text">Discipline OS</span>
              <span className="hidden sm:block text-[10px] font-bold text-slate-400 dark:text-violet-200/50">HSC 2028 · শুধু শৃঙ্খলা</span>
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((n) => (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  tab === n.id
                    ? 'grad-brand text-white shadow shadow-violet-500/30'
                    : 'text-slate-500 dark:text-violet-100/60 hover:bg-violet-100/60 dark:hover:bg-white/10'
                }`}
              >
                {n.label}
              </button>
            ))}
          </nav>

          <button
            onClick={() => setAuthOpen(true)}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
              me
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300'
                : 'grad-brand text-white shadow-md shadow-violet-500/25'
            }`}
          >
            {me ? (
              <>
                <span className="grid h-5 w-5 place-items-center rounded-full grad-brand text-[10px] text-white">
                  {(me.user_metadata?.full_name || me.email || 'S')[0].toUpperCase()}
                </span>
                <span className="max-w-24 truncate">{me.user_metadata?.full_name || me.email}</span>
              </>
            ) : (
              <>
                <UserRound className="h-4 w-4" /> লগইন
              </>
            )}
          </button>
        </div>
      </header>

      {/* view */}
      <main className="mx-auto max-w-3xl px-4 py-5 rise" key={tab}>
        <View go={setTab} />
      </main>

      {/* mobile bottom tabs */}
      <nav className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t border-white/40 dark:border-white/10 bg-white/85 dark:bg-slate-950/85 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-8">
          {NAV.map((n) => {
            const on = tab === n.id
            return (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                className={`flex flex-col items-center gap-0.5 py-2 transition ${on ? 'text-violet-600 dark:text-violet-300' : 'text-slate-400 dark:text-violet-200/40'}`}
              >
                <n.icon className={`h-5 w-5 ${on ? 'scale-110' : ''} transition-transform`} />
                <span className="text-[9px] font-bold leading-none">{n.label}</span>
                <span className={`h-0.5 w-4 rounded-full ${on ? 'grad-brand' : 'bg-transparent'}`} />
              </button>
            )
          })}
        </div>
      </nav>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  )
}
