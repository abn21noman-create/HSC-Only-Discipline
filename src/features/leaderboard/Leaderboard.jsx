import { Trophy } from 'lucide-react'
import { HSC_SUBJECTS } from '../../data/syllabus'
import { disciplineScore } from '../../lib/score'
import { loadJSON } from '../../lib/storage'
import { useStore } from '../../store/store'
import { Card } from '../../components/ui'

export default function Leaderboard() {
  const { state } = useStore()
  const { tasks, commitment, streak, sessions } = state

  const completedTasks = tasks.filter((t) => t.completed).length
  const taskPct = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0
  const score = disciplineScore({
    taskPct,
    checkedRulesCount: commitment.checkedRules.length,
    pledgeSigned: commitment.pledgeSigned,
  })
  const totalFocusMinutes = sessions.reduce((acc, s) => acc + s.minutes, 0)
  const totalChapters = HSC_SUBJECTS.reduce((acc, s) => acc + s.chapters.length, 0)

  const examHistory = loadJSON('hsc2028_live_exam_history', [])

  return (
    <Card>
      <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
        <Trophy className="h-5 w-5 text-amber-500" />
        HSC 2028 ডিসিপ্লিন লিডারবোর্ড
      </h2>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
        তোমার বর্তমান স্কোর: <strong className="text-blue-600 dark:text-blue-400">{score}%</strong>
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
            <tr>
              <th className="py-3 px-3">Rank</th>
              <th className="py-3 px-3">শিক্ষার্থী</th>
              <th className="py-3 px-3">গ্রুপ</th>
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
              <td className="py-3 px-3 text-right text-emerald-600 dark:text-emerald-400 font-semibold">
                {streak.count}d
              </td>
              <td className="py-3 px-3 text-right text-slate-600 dark:text-slate-300">
                {(totalFocusMinutes / 60).toFixed(1)}h
              </td>
              <td className="py-3 px-3 text-right font-extrabold text-blue-700 dark:text-blue-300">
                {score * 10}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-3">
        {HSC_SUBJECTS.length}টি বিষয় ·{' '}
        {HSC_SUBJECTS.reduce((acc, s) => acc + s.chapters.length, 0)}টি অধ্যায় ট্র্যাক করা হচ্ছে।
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
