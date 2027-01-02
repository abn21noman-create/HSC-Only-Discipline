import { useCallback, useEffect, useMemo, useState } from 'react'
import { Trophy, RotateCw } from 'lucide-react'
import { HSC_SUBJECTS } from '../../data/syllabus'
import { disciplineScore } from '../../lib/score'
import * as sync from '../../lib/sync'
import { useStore } from '../../store/store'
import { Card, EmptyState } from '../../components/ui'

const fmtHours = (min) => `${(min / 60).toFixed(1)}h`

export default function Leaderboard() {
  const { state } = useStore()
  const { tasks, commitment, streak, sessions, syllabusProgress, user } = state
  const examHistory = state.bank.examHistory

  // ---- Own metrics (same formula everywhere) ----
  const completedTasks = tasks.filter((t) => t.completed).length
  const taskPct = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0
  const score = disciplineScore({
    taskPct,
    checkedRulesCount: commitment.checkedRules.length,
    pledgeSigned: commitment.pledgeSigned,
  })
  const totalFocusMinutes = sessions.reduce((acc, s) => acc + s.minutes, 0)
  const chaptersCompleted = useMemo(
    () =>
      Object.values(syllabusProgress || {}).filter((st) => st === 'completed' || st === 'revision')
        .length,
    [syllabusProgress]
  )
  const totalChapters = HSC_SUBJECTS.reduce((acc, s) => acc + s.chapters.length, 0)

  // ---- Cloud (multi-user) leaderboard ----
  const [entries, setEntries] = useState(null) // null = still loading
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)
  const refresh = useCallback(() => setReloadTick((n) => n + 1), [])

  useEffect(() => {
    if (!user) {
      setEntries(null)
      setFailed(false)
      return undefined
    }
    let active = true
    setLoading(true)
    // Slight delay so the debounced metric push (store) lands first on
    // metric-triggered reloads — the row we fetch includes the latest score
    const fetchTimer = setTimeout(() => {
      sync.fetchLeaderboard(user).then((list) => {
        if (!active) return
        if (list) {
          setEntries(list)
          setFailed(false)
        } else {
          setFailed(true)
        }
        setLoading(false)
      })
    }, 400)
    const poll = setInterval(refresh, 60000)
    return () => {
      active = false
      clearTimeout(fetchTimer)
      clearInterval(poll)
    }
  }, [user, reloadTick, refresh])

  // Own metrics changed → refetch so my row shows the fresh numbers
  useEffect(() => {
    if (user) refresh()
  }, [user, score, streak.count, totalFocusMinutes, chaptersCompleted, refresh])

  const rankColumns = (extraHeader) => (
    <thead className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
      <tr>
        <th className="py-3 px-3">Rank</th>
        <th className="py-3 px-3">শিক্ষার্থী</th>
        {extraHeader}
        <th className="py-3 px-3 text-right">স্ট্রিক</th>
        <th className="py-3 px-3 text-right">মোট ঘণ্টা</th>
        <th className="py-3 px-3 text-right">স্কোর</th>
      </tr>
    </thead>
  )

  const localRow = (
    <tr className="bg-blue-50/70 dark:bg-blue-500/15">
      <td className="py-3 px-3 font-bold text-blue-700 dark:text-blue-300">You</td>
      <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">তুমি (HSC 2028)</td>
      <td className="py-3 px-3 text-right text-emerald-600 dark:text-emerald-400 font-semibold">
        {streak.count}d
      </td>
      <td className="py-3 px-3 text-right text-slate-600 dark:text-slate-300">
        {fmtHours(totalFocusMinutes)}
      </td>
      <td className="py-3 px-3 text-right font-extrabold text-blue-700 dark:text-blue-300">{score}%</td>
    </tr>
  )

  const cloudTable = () => {
    if (loading && entries === null) {
      return (
        <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
          লিডারবোর্ড লোড হচ্ছে…
        </p>
      )
    }
    if (failed) {
      return (
        <table className="w-full text-left text-sm">
          {rankColumns()}
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{localRow}</tbody>
        </table>
      )
    }
    if (!entries || entries.length === 0) {
      return (
        <EmptyState>
          লিডারবোর্ডে এখনও কেউ নেই — বন্ধুদের অ্যাকাউন্ট খুলতে বলো, সবার ডিসিপ্লিন স্কোর এখানে র‍্যাংক
          হবে। তুমি এখনই তালিকায় আছো — প্রথম হয়ে যাও! 🏆
        </EmptyState>
      )
    }
    const myRank = entries.findIndex((e) => e.userId === user.id)
    return (
      <table className="w-full text-left text-sm">
        {rankColumns(<th className="py-3 px-3 text-right">অধ্যায়</th>)}
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {entries.map((e, idx) => {
            const isMe = e.userId === user.id
            return (
              <tr
                key={e.userId}
                className={isMe ? 'bg-blue-50/70 dark:bg-blue-500/15' : undefined}
              >
                <td className="py-3 px-3 font-bold text-slate-500 dark:text-slate-400">
                  {idx === 0 ? '🏆' : `#${idx + 1}`}
                  {isMe && <span className="ml-1 text-blue-600 dark:text-blue-400">(তুমি)</span>}
                </td>
                <td
                  className={`py-3 px-3 font-semibold ${
                    isMe
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {e.displayName}
                </td>
                <td className="py-3 px-3 text-right text-slate-600 dark:text-slate-300">
                  {e.chaptersCompleted}/{totalChapters}
                </td>
                <td className="py-3 px-3 text-right text-emerald-600 dark:text-emerald-400 font-semibold">
                  {e.streakDays}d
                </td>
                <td className="py-3 px-3 text-right text-slate-600 dark:text-slate-300">
                  {fmtHours(e.focusMinutes)}
                </td>
                <td
                  className={`py-3 px-3 text-right font-extrabold ${
                    isMe ? 'text-blue-700 dark:text-blue-300' : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {e.disciplineScore}%
                </td>
              </tr>
            )
          })}
        </tbody>
        {myRank >= 0 && (
          <tfoot>
            <tr className="text-xs text-slate-500 dark:text-slate-400">
              <td colSpan={6} className="py-2.5 px-3">
                তোমার অবস্থান: <strong className="text-blue-600 dark:text-blue-400">#{myRank + 1}</strong> /{' '}
                {entries.length} জন
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    )
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
            <Trophy className="h-5 w-5 text-amber-500" />
            HSC 2028 ডিসিপ্লিন লিডারবোর্ড
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            তোমার বর্তমান স্কোর: <strong className="text-blue-600 dark:text-blue-400">{score}%</strong>
            {user && !failed && entries && entries.length > 0 && (
              <span className="hidden sm:inline"> · {entries.length} জন শিক্ষার্থী তালিকায়</span>
            )}
          </p>
        </div>
        {user && (
          <button
            onClick={refresh}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
            title="রিফ্রেশ করুন"
            aria-label="লিডারবোর্ড রিফ্রেশ"
          >
            <RotateCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            রিফ্রেশ
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        {user ? (
          cloudTable()
        ) : (
          <table className="w-full text-left text-sm">
            {rankColumns()}
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{localRow}</tbody>
          </table>
        )}
      </div>

      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-3">
        {user ? (
          failed ? (
            'ক্লাউড লিডারবোর্ড লোড করা যায়নি — লোকাল ডাটা দেখানো হচ্ছে।'
          ) : (
            'লিডারবোর্ড ৬০ সেকেন্ড পর পর অটো-আপডেট হয় · শুধু লগইন-করা শিক্ষার্থীরা দেখতে পায়।'
          )
        ) : (
          <>
            {HSC_SUBJECTS.length}টি বিষয় · {totalChapters}টি অধ্যায় ট্র্যাক করা হচ্ছে। লগইন করলে সব
            শিক্ষার্থীর সাথে র‍্যাংক দেখা যাবে।
          </>
        )}
      </p>

      {examHistory.length > 0 && (
        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">সাম্প্রতিক লাইভ এক্সাম</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {examHistory.slice(0, 2).map((h) => (
              <div
                key={h.roomCode}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4"
              >
                <p className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-2">
                  রুম {h.roomCode} · {h.subject}
                </p>
                {h.leaderboard.slice(0, 3).map((row, idx) => (
                  <div key={row.id} className="flex items-center justify-between text-xs py-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      #{idx + 1} {row.name}
                    </span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {row.score}/{row.total} · {row.timeSec}s
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}
