import { useEffect, useMemo, useState } from 'react'
import { Crown, Medal, RefreshCcw } from 'lucide-react'
import { RULES, TOTAL_CHAPTERS } from '../data/curriculum'
import { disciplineScore, todayKey } from '../core/util'
import * as cloud from '../core/cloud'
import { useApp } from '../core/store'
import { Btn, Empty, Pill } from '../ui/kit'

const MEDALS = ['🥇', '🥈', '🥉']

export default function Rank() {
  const { state } = useApp()
  const [rows, setRows] = useState(null)

  const self = useMemo(() => {
    const s = state
    const today = todayKey()
    const todays = s.study.filter((t) => t.day === today)
    const taskPct = todays.length ? Math.round((todays.filter((t) => t.done).length / todays.length) * 100) : 0
    return {
      name: s.me?.user_metadata?.full_name || (s.me?.email ? s.me.email.split('@')[0] : '') || 'তুমি',
      score: disciplineScore({ taskPct, rulesDone: s.pledge.rules.length, signed: s.pledge.signed }),
      streak: s.fire.count,
      focusMin: s.focus.reduce((a, x) => a + (Number(x.minutes) || 0), 0),
      chapters: Object.values(s.track || {}).filter((st) => st === 'completed' || st === 'revision').length,
    }
  }, [state])

  const selfRow = useMemo(
    () => ({ name: 'তুমি (এই ডিভাইস)', score: self.score, streak: self.streak, self: true }),
    [self.score, self.streak]
  )

  const load = async () => {
    const board = await cloud.pullBoard()
    const list = Array.isArray(board?.rows) ? board.rows.filter((r) => r && typeof r.name === 'string') : []
    const withSelf = [...list]
    if (!withSelf.some((r) => r.self)) withSelf.push(selfRow)
    withSelf.sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0))
    setRows(withSelf.slice(0, 100))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.me, selfRow])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">লিডারবোর্ড</h1>
          <p className="text-xs text-slate-500 dark:text-violet-200/60">
            ডিসিপ্লিন স্কোর = কাজ ৪০% + নিয়ম ৪০% + প্রতিজ্ঞা ২০%
          </p>
        </div>
        <Btn tone="ghost" onClick={load}>
          <RefreshCcw className="h-4 w-4" /> রিফ্রেশ
        </Btn>
      </div>

      <div className="glass rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-violet-200/50">তোমার স্কোর</p>
            <p className="text-4xl font-black text-violet-600 dark:text-violet-300">{self.score}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Pill tone="amber">🔥 স্ট্রিক {self.streak}</Pill>
            <Pill tone="violet">📚 {self.chapters}/{TOTAL_CHAPTERS} অধ্যায়</Pill>
            <Pill tone="green">⏱ {self.focusMin} মি ফোকাস</Pill>
            <Pill tone="slate">📋 নিয়ম {state.pledge.rules.length}/{RULES.length}</Pill>
          </div>
        </div>
        {!state.me && (
          <p className="mt-3 rounded-2xl bg-violet-100/70 dark:bg-violet-400/10 px-4 py-2.5 text-xs font-semibold text-violet-700 dark:text-violet-300">
            💡 লগইন করলে তোমার স্কোর ক্লাউডে যাবে — সবার সাথে প্রতিযোগিতা করতে পারবে।
          </p>
        )}
      </div>

      <div className="glass rounded-3xl p-4 sm:p-5">
        {rows === null ? (
          <Empty>তালিকা লোড হচ্ছে…</Empty>
        ) : rows.length === 0 ? (
          <Empty>এখনো কেউ নেই — লগইন করে প্রথম হয়ে যাও! 🏆</Empty>
        ) : (
          <div className="space-y-2">
            {rows.slice(0, 3).map((r, i) => (
              <div
                key={`${r.name}-${i}`}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
                  i === 0
                    ? 'border-amber-300 bg-amber-50/70 dark:border-amber-400/30 dark:bg-amber-400/10'
                    : 'border-violet-200 bg-violet-50/50 dark:border-violet-400/20 dark:bg-violet-400/5'
                }`}
              >
                <span className="text-2xl">{MEDALS[i]}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-black text-slate-900 dark:text-white">
                    {r.name}
                    {r.self && <Pill tone="violet" className="ml-2">তুমি</Pill>}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-violet-200/60">
                    🔥 {Number(r.streak) || 0} দিন · ⏱ {Number(r.focus_min) || 0} মি · 📚 {Number(r.chapters) || 0} অধ্যায়
                  </p>
                </div>
                <span className="text-lg font-black text-violet-600 dark:text-violet-300">{Math.round(Number(r.score) || 0)}</span>
              </div>
            ))}
            {rows.slice(3).map((r, i) => (
              <div
                key={`${r.name}-${i + 3}`}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-white/10 px-4 py-2.5"
              >
                <span className="w-6 text-center text-sm font-black text-slate-400">{i + 4}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-800 dark:text-violet-100">
                    {r.name}
                    {r.self && <Pill tone="violet" className="ml-2">তুমি</Pill>}
                  </p>
                </div>
                <span className="text-sm font-black text-slate-600 dark:text-violet-200">{Math.round(Number(r.score) || 0)}</span>
              </div>
            ))}
          </div>
        )}
        <p className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-violet-200/40">
          <Crown className="h-3.5 w-3.5" /> স্কোর ০–১০০-এর মধ্যে ক্ল্যাম্প করা — কেউ ফাঁকি দিতে পারবে না।
          <Medal className="h-3.5 w-3.5" />
        </p>
      </div>
    </div>
  )
}
