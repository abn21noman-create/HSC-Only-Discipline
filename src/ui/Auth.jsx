import { useState } from 'react'
import { X } from 'lucide-react'
import { db, cloudOn } from '../core/supabase'
import { useApp } from '../core/store'
import { Btn } from './kit'

function authError(e) {
  const code = e?.code || e?.message || ''
  if (String(code).includes('invalid_credentials') || String(code).includes('Invalid login'))
    return 'ইমেইল বা পাসওয়ার্ড ভুল।'
  if (String(code).includes('already registered') || String(code).includes('already'))
    return 'এই ইমেইলে অ্যাকাউন্ট আছে — লগইন করো।'
  if (String(code).includes('Password') && String(code).toLowerCase().includes('short'))
    return 'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।'
  if (String(code).includes('rate limit') || String(code).includes('Rate'))
    return 'অনেকবার চেষ্টা হয়েছে — একটু পরে আবার করো।'
  return 'সমস্যা হয়েছে — আবার চেষ্টা করো।'
}

export default function Auth({ open, onClose }) {
  const { state, commands } = useApp()
  const me = state.me
  const [mode, setMode] = useState('in')
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState(false)

  if (!open) return null

  const submit = async (e) => {
    e.preventDefault()
    if (!db || !cloudOn) {
      setErr('ক্লাউড কনফিগার নেই — ডাটা এখন শুধু এই ব্রাউজারে।')
      return
    }
    setErr('')
    setOk('')
    setBusy(true)
    try {
      if (mode === 'up') {
        const { error } = await db.auth.signUp({
          email: email.trim(),
          password: pass,
          options: { data: { full_name: name.trim() || 'HSC 2028 শিক্ষার্থী' } },
        })
        if (error) setErr(authError(error))
        else setOk('অ্যাকাউন্ট তৈরি! এখন লগইন করো।')
      } else if (mode === 'reset') {
        const { error } = await db.auth.resetPasswordForEmail(email.trim())
        if (error) setErr(authError(error))
        else setOk('পাসওয়ার্ড রিসেট মেইল পাঠানো হয়েছে — ইনবক্স দেখো।')
      } else {
        const { error } = await db.auth.signInWithPassword({ email: email.trim(), password: pass })
        if (error) setErr(authError(error))
        else {
          onClose()
          setPass('')
        }
      }
    } finally {
      setBusy(false)
    }
  }

  const logout = async () => {
    if (db) await db.auth.signOut()
    commands.setMe(null)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-slate-900/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="glass rounded-3xl w-full max-w-sm p-6 rise"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            {me ? 'তোমার অ্যাকাউন্ট' : mode === 'up' ? 'নতুন অ্যাকাউন্ট' : 'লগইন'}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="বন্ধ">
            <X className="h-5 w-5" />
          </button>
        </div>

        {me ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full grad-brand text-white grid place-items-center font-black">
                {(me.user_metadata?.full_name || me.email || 'S')[0].toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-slate-900 dark:text-white truncate">
                  {me.user_metadata?.full_name || 'HSC 2028 শিক্ষার্থী'}
                </p>
                <p className="text-xs text-slate-500 dark:text-violet-200/60 truncate">{me.email}</p>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-violet-200/60">
              তোমার সব ডাটা এই অ্যাকাউন্টে সেভ থাকে — যেকোনো ডিভাইস থেকে লগইন করলেই ফিরে পাবে।
            </p>
            <Btn tone="danger" className="w-full" onClick={logout}>
              লগআউট
            </Btn>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            {mode === 'up' && (
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="তোমার নাম"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-400"
              />
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ইমেইল"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-400"
            />
            {mode !== 'reset' && (
              <input
                type="password"
                required
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                placeholder="পাসওয়ার্ড"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-400"
              />
            )}
            {err && <p className="text-xs font-semibold text-rose-500">{err}</p>}
            {ok && <p className="text-xs font-semibold text-emerald-500">{ok}</p>}
            <Btn className="w-full" disabled={busy}>
              {busy ? 'অপেক্ষা করো…' : mode === 'up' ? 'অ্যাকাউন্ট খোলো' : mode === 'reset' ? 'রিসেট মেইল পাঠাও' : 'লগইন'}
            </Btn>
            <div className="flex justify-between text-xs font-semibold text-violet-600 dark:text-violet-300">
              <button type="button" onClick={() => setMode(mode === 'up' ? 'in' : 'up')}>
                {mode === 'up' ? 'অ্যাকাউন্ট আছে? লগইন' : 'নতুন? অ্যাকাউন্ট খোলো'}
              </button>
              {mode !== 'reset' && (
                <button type="button" onClick={() => setMode('reset')}>
                  পাসওয়ার্ড ভুলে গেছ?
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
