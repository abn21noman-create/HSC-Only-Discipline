import { useEffect, useMemo, useState } from 'react'
import { Crown, RefreshCcw, Trophy } from 'lucide-react'
import { RULES, TOTAL_CHAPTERS } from '../data/curriculum'
import { bn, disciplineScore, todayKey } from '../core/util'
import * as cloud from '../core/cloud'
import { useApp } from '../core/store'
import { Btn, Empty, PageHeader, Pill, Stat } from '../ui/kit'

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
  }, [state.me])

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="প্রতিযোগিতা"
        title="লিডারবোর্ড"
        sub="ডিসিপ্লিন স্কোর = কাজ ৪০% + নিয়ম ৪০% + প্রতিজ্ঞা ২০%"
        right={
          <Btn tone="ghost" size="sm" onClick={load}>
            <RefreshCcw className="h-3.5 w-3.5" /> রিফ্রেশ
          </Btn>
        }
      />

      {/* your score card */}
      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="eyebrow">তোমার স্কোর</p>
            <div className="mt-1 flex items-end gap-2">
              <p className="num grad-num text-[40px] font-extrabold leading-none tracking-tight">{bn(self.score)}</p>
              <span className="num pb-1 text-xs font-bold text-[color:var(--muted)]">/ ১০০</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Pill tone="amber">🔥 {bn(self.streak)} দিন</Pill>
            <Pill tone="accent">📚 {bn(self.chapters)}/{bn(TOTAL_CHAPTERS)} অধ্যায়</Pill>
            <Pill tone="green">⏱ {bn(self.focusMin)} মি ফোকাস</Pill>
            <Pill tone="slate">📋 {bn(state.pledge.rules.length)}/{bn(RULES.length)} নিয়ম</Pill>
          </div>
        </div>
        {!state.me && (
          <p className="mt-4 rounded-xl px-4 py-2.5 text-xs font-bold text-[color:var(--accent-strong)]" style={{ background: 'var(--accent-soft)' }}>
            💡 লগইন করলে তোমার স্কোর ক্লাউডে যাবে — সবার সাথে প্রতিযোগিতা করতে পারবে।
          </p>
        )}
      </section>

      {/* board */}
      <section className="card p-4 sm:p-5">
        {rows === null ? (
          <Empty title="তালিকা লোড হচ্ছে…" />
        ) : rows.length === 0 ? (
          <Empty
            icon={Trophy}
            title="এখনো কেউ নেই"
            hint="লগইন করে প্রথম হয়ে যাও — তোমার স্কোর ক্লাউডে যাওয়ার সাথে সাথে বোর্ডে উঠে আসবে।"
          />
        ) : (
          <div className="space-y-2">
            {rows.slice(0, 3).map((r, i) => (
              <div
                key={`${r.name}-${i}`}
                className="row-item flex items-center gap-3 px-4 py-3"
                style={i === 0 ? { borderColor: 'color-mix(in srgb, var(--warn) 40%, var(--border))', background: 'var(--warn-soft)' } : {}}
              >
                <span className="text-xl">{MEDALS[i]}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">
                    {r.name}
                    {r.self && <Pill tone="accent" className="ml-2">তুমি</Pill>}
                  </p>
                  <p className="num text-[11px] text-[color:var(--muted)]">
                    🔥 {bn(Number(r.streak) || 0)} দিন · ⏱ {bn(Number(r.focus_min) || 0)} মি · 📚 {bn(Number(r.chapters) || 0)} অধ্যায়
                  </p>
                </div>
                <span className="num text-lg font-extrabold text-[color:var(--accent-strong)]">{bn(Math.round(Number(r.score) || 0))}</span>
              </div>
            ))}
            {rows.slice(3).map((r, i) => (
              <div key={`${r.name}-${i + 3}`} className="row-item flex items-center gap-3 px-4 py-2.5">
                <span className="num w-6 text-center text-sm font-extrabold text-[color:var(--muted)]">{bn(i + 4)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[color:var(--text-2)]">
                    {r.name}
                    {r.self && <Pill tone="accent" className="ml-2">তুমি</Pill>}
                  </p>
                </div>
                <span className="num text-sm font-extrabold text-[color:var(--text-2)]">{bn(Math.round(Number(r.score) || 0))}</span>
              </div>
            ))}
          </div>
        )}
        <p className="mt-4 flex items-center gap-1.5 text-[11px] text-[color:var(--muted)]">
          <Crown className="h-3.5 w-3.5" /> স্কোর ০–১০০-এর মধ্যে ক্ল্যাম্প করা — কেউ ফাঁকি দিতে পারবে না।
        </p>
      </section>
    </div>
  )
}
