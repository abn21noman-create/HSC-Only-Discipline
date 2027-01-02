import { useState } from 'react'
import { CheckCircle2, Circle, Trash2, Plus } from 'lucide-react'
import { HSC_SUBJECTS } from '../../data/syllabus'
import { useStore, useCommands } from '../../store/store'
import { Card, Chip } from '../../components/ui'

export default function Tasks() {
  const { state } = useStore()
  const commands = useCommands()
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState(HSC_SUBJECTS[0].name)

  const { tasks } = state
  const completedTasks = tasks.filter((t) => t.completed).length
  const taskPct = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0

  const handleAdd = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    commands.addTask({ title, subject })
    setTitle('')
  }

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">আজকের পড়া</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            শুধু আজকের পড়া ও আগের দিনের মিস হওয়া বাকি টপিকগুলো এখানে থাকবে।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              await commands.loadRoutine()
            }}
            className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-sm"
          >
            + ফাইনাল রুটিন লোড করুন (৬.৫ ঘণ্টা)
          </button>
          <Chip>
            {completedTasks}/{tasks.length} ({taskPct}%)
          </Chip>
        </div>
      </div>

      <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-12">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="নতুন টাস্ক লেখো (যেমন: ভেক্টর ২৫টি MCQ সলভ)..."
          className="sm:col-span-6 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
        />
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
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
        {tasks.length === 0 && (
          <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
            আজকের জন্য কোনো টাস্ক নেই — উপরে যোগ করো বা রুটিন লোড করো।
          </p>
        )}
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
              onClick={() => commands.toggleTask(t.id, !t.completed)}
              className="flex items-center gap-3 text-left flex-1 min-w-0"
            >
              {t.completed ? (
                <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0" />
              ) : (
                <Circle className="h-5 w-5 text-slate-300 dark:text-slate-600 shrink-0" />
              )}
              <div className="min-w-0">
                <p
                  className={`text-sm font-semibold truncate ${
                    t.completed
                      ? 'line-through text-slate-400 dark:text-slate-500'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {t.title}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.subject}</p>
                  {t.missed && !t.completed && (
                    <span className="rounded-full bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/40 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                      মিস হওয়া / বাকি
                    </span>
                  )}
                </div>
              </div>
            </button>
            <button
              onClick={() => commands.deleteTask(t.id)}
              className="p-2 text-slate-400 hover:text-rose-500 transition"
              aria-label="টাস্ক ডিলিট করুন"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </Card>
  )
}
