import { useEffect, useState } from 'react'
import {
  BookOpenCheck,
  DoorOpen,
  Flame,
  Home as HomeIcon,
  ListChecks,
  Menu,
  Moon,
  PenLine,
  ShieldCheck,
  Sun,
  Timer,
  UserRound,
} from 'lucide-react'
import { db } from './core/supabase'
import { useApp } from './core/store'
import AuthModal from './ui/Auth'
import { Sheet } from './ui/kit'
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

// bottom bar: the five "doing" surfaces; everything else lives in আরও (more)
const TABS = ['home', 'study', 'track', 'focus', 'bank']
const MORE = NAV.filter((n) => !TABS.includes(n.id))

// each surface gets its own accent — the page feels alive but stays consistent
const ACCENTS = {
  home: '#7c3aed', // violet
  study: '#0ea5e9', // sky
  track: '#10b981', // emerald
  focus: '#f97316', // orange
  bank: '#d946ef', // fuchsia
  hall: '#6366f1', // indigo
  pledge: '#14b8a6', // teal
  rank: '#f59e0b', // amber
}

export default function App() {
  const { state, commands } = useApp()
  const [tab, setTab] = useState('home')
  const [authOpen, setAuthOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)

  // theme — deep black is the default; light is one tap away
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('hsc2028_theme') !== 'light'
    } catch {
      return true
    }
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try {
      localStorage.setItem('hsc2028_theme', dark ? 'dark' : 'light')
    } catch { /* private mode */ }
  }, [dark])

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
  const moreActive = MORE.some((n) => n.id === tab)

  const go = (id) => {
    setTab(id)
    setMoreOpen(false)
  }

  return (
    <div className="min-h-screen pb-[68px] md:pb-8">
      {/* top bar */}
      <header
        className="sticky top-0 z-40 border-b border-[color:var(--border)]"
        style={{ background: 'color-mix(in srgb, var(--surface) 88%, transparent)', backdropFilter: 'blur(10px)' }}
      >
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4">
          <button onClick={() => go('home')} className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-[color:var(--accent)] text-white">
              <Flame className="h-4 w-4" />
            </span>
            <span className="text-left leading-none">
              <span className="block text-[15px] font-extrabold tracking-tight">Discipline OS</span>
              <span className="mt-0.5 hidden text-[10px] font-bold text-[color:var(--muted)] sm:block">HSC 2028 · শুধু শৃঙ্খলা</span>
            </span>
          </button>

          <nav className="hidden items-center gap-0.5 md:flex">
            {NAV.map((n) => (
              <button key={n.id} onClick={() => go(n.id)} className={`nav-link ${tab === n.id ? 'nav-link-on' : ''}`}>
                {n.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button onClick={() => setDark(!dark)} className="btn btn-sm btn-ghost !min-h-9 !px-2.5" aria-label="থিম বদলাও" title={dark ? 'লাইট মোড' : 'ডার্ক মোড'}>
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setAuthOpen(true)}
              className={me ? 'btn btn-sm btn-ghost' : 'btn btn-sm btn-primary'}
            >
            {me ? (
              <>
                <span className="grid h-5 w-5 place-items-center rounded-full bg-[color:var(--accent)] text-[10px] font-extrabold text-white">
                  {(me.user_metadata?.full_name || me.email || 'S')[0].toUpperCase()}
                </span>
                <span className="max-w-[96px] truncate">{me.user_metadata?.full_name || me.email}</span>
              </>
            ) : (
              <>
                <UserRound className="h-3.5 w-3.5" /> লগইন
              </>
            )}
          </button>
          </div>
        </div>
      </header>

      {/* view — accent vars scoped to the active screen */}
      <main
        className="mx-auto max-w-4xl px-4 py-6 rise"
        key={tab}
        style={{
          '--accent': ACCENTS[active.id] || '#7c3aed',
          '--accent-strong': `color-mix(in srgb, ${ACCENTS[active.id] || '#7c3aed'} 82%, black)`,
          '--accent-soft': `color-mix(in srgb, ${ACCENTS[active.id] || '#7c3aed'} 12%, transparent)`,
        }}
      >
        <View go={go} />
      </main>

      {/* mobile bottom tabs — 5 primary + আরও */}
      <nav className="tabbar fixed bottom-0 inset-x-0 z-40 md:hidden pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-md grid-cols-6">
          {TABS.map((id) => {
            const n = NAV.find((x) => x.id === id)
            const on = tab === id
            return (
              <button key={id} onClick={() => go(id)} className={`tab-item ${on ? 'tab-item-on' : ''}`}>
                <n.icon className="h-[22px] w-[22px]" />
                <span className="tab-label">{n.label}</span>
              </button>
            )
          })}
          <button onClick={() => setMoreOpen(true)} className={`tab-item ${moreActive ? 'tab-item-on' : ''}`}>
            <Menu className="h-[22px] w-[22px]" />
            <span className="tab-label">আরও</span>
          </button>
        </div>
      </nav>

      {/* আরও sheet */}
      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="আরও">
        <div className="space-y-1">
          {MORE.map((n) => (
            <button
              key={n.id}
              onClick={() => go(n.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold transition ${
                tab === n.id ? 'bg-[color:var(--accent-soft)] text-[color:var(--accent-strong)]' : 'text-[color:var(--text-2)] hover:bg-[color:var(--surface-2)]'
              }`}
            >
              <n.icon className="h-[18px] w-[18px]" />
              {n.label}
              {tab === n.id && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[color:var(--accent)]" />}
            </button>
          ))}
          <div className="hairline my-2" />
          <button
            onClick={() => {
              setMoreOpen(false)
              setAuthOpen(true)
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold text-[color:var(--text-2)] hover:bg-[color:var(--surface-2)]"
          >
            <UserRound className="h-[18px] w-[18px]" />
            {me ? me.user_metadata?.full_name || me.email : 'লগইন / অ্যাকাউন্ট'}
          </button>
        </div>
      </Sheet>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  )
}
