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
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 backdrop-blur-[2px] p-4" onClick={onClose}>
      <div
        className="card w-full max-w-sm p-6 rise"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-[16px] font-extrabold">
            {me ? 'তোমার অ্যাকাউন্ট' : mode === 'up' ? 'নতুন অ্যাকাউন্ট' : 'লগইন'}
          </h2>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-[color:var(--muted)] hover:bg-[color:var(--surface-2)]" aria-label="বন্ধ">
            <X className="h-4 w-4" />
          </button>
        </div>

        {me ? (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-full bg-[color:var(--accent)] text-white text-sm font-extrabold">
                {(me.user_metadata?.full_name || me.email || 'S')[0].toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold">
                  {me.user_metadata?.full_name || 'HSC 2028 শিক্ষার্থী'}
                </p>
                <p className="truncate text-xs text-[color:var(--muted)]">{me.email}</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[color:var(--muted)]">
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
                className="input"
              />
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ইমেইল"
              className="input"
            />
            {mode !== 'reset' && (
              <input
                type="password"
                required
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                placeholder="পাসওয়ার্ড"
                className="input"
              />
            )}
            {err && <p className="text-xs font-bold text-[color:var(--bad)]">{err}</p>}
            {ok && <p className="text-xs font-bold text-[color:var(--ok)]">{ok}</p>}
            <Btn className="w-full" disabled={busy}>
              {busy ? 'অপেক্ষা করো…' : mode === 'up' ? 'অ্যাকাউন্ট খোলো' : mode === 'reset' ? 'রিসেট মেইল পাঠাও' : 'লগইন'}
            </Btn>
            <div className="flex justify-between text-xs font-bold text-[color:var(--accent-strong)]">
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
