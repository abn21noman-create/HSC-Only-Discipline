import { useMemo, useState } from 'react'
import { Check, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { ROUTINE_TITLES, SUBJECT_NAMES } from '../data/curriculum'
import { todayKey } from '../core/util'
import { useApp } from '../core/store'
import { Btn, Empty, Pill, Seg } from '../ui/kit'

const MIN_OPTIONS = [15, 25, 45, 60, 90]

function TaskRow({ t, commands }) {
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3 ${
        t.done
          ? 'border-emerald-200/60 bg-emerald-50/60 dark:border-emerald-400/20 dark:bg-emerald-400/5'
          : 'border-slate-200 dark:border-white/10'
      }`}
    >
      <button
        onClick={() => commands.toggleStudy(t.id, !t.done)}
        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition ${
          t.done
            ? 'border-emerald-500 bg-emerald-500 text-white'
            : 'border-slate-300 text-transparent hover:border-violet-400 dark:border-white/20'
        }`}
        aria-label={t.done ? 'আনডু' : 'সম্পন্ন করো'}
      >
        <Check className="h-4 w-4" />
      </button>
      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-sm font-bold ${
            t.done ? 'line-through text-slate-400 dark:text-violet-200/40' : 'text-slate-900 dark:text-white'
          }`}
        >
          {t.title}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {t.subject && <Pill tone="violet">{t.subject}</Pill>}
          <Pill tone="slate">{t.minutes} মিনিট</Pill>
          {t.late && <Pill tone="rose">দেরি</Pill>}
          {ROUTINE_TITLES.has(t.title) && <Pill tone="amber">রুটিন</Pill>}
        </div>
      </div>
      <button
        onClick={() => commands.removeStudy(t.id)}
        className="p-1.5 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-500/10 dark:text-violet-200/30"
        aria-label="মুছে ফেলো"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  )
}

export default function Study() {
  const { state, commands } = useApp()
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [minutes, setMinutes] = useState(45)
  const [tab, setTab] = useState('pending')
  const today = todayKey()

  const todays = useMemo(() => state.study.filter((t) => t.day === today), [state.study, today])
  const pending = todays.filter((t) => !t.done)
  const done = todays.filter((t) => t.done)
  const routineLoaded = todays.some((t) => ROUTINE_TITLES.has(t.title))
  const oldPending = state.study.filter((t) => t.day < today && !t.done)
  const list = tab === 'pending' ? pending : done

  const add = (e) => {
    e.preventDefault()
    commands.addStudy({ title, subject, minutes })
    setTitle('')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">আজকের পড়া</h1>
          <p className="text-xs text-slate-500 dark:text-violet-200/60">
            {pending.length} কাজ বাকি · {done.length} শেষ
          </p>
        </div>
        <Btn onClick={() => commands.loadRoutine()} disabled={routineLoaded}>
          <RotateCcw className="h-4 w-4" /> {routineLoaded ? 'রুটিন লোড হয়েছে' : 'আজকের রুটিন লোড'}
        </Btn>
      </div>

      <form onSubmit={add} className="glass rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="যেমন: সমাধান — অধ্যায় ৩ প্রশ্ন ৪"
            className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-400"
          />
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-400"
          >
            <option value="">বিষয়…</option>
            {SUBJECT_NAMES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-400"
          >
            {MIN_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m} মিনিট
              </option>
            ))}
          </select>
          <Btn>
            <Plus className="h-4 w-4" /> যোগ করো
          </Btn>
        </div>
      </form>

      {oldPending.length > 0 && (
        <div className="glass rounded-3xl p-4 sm:p-5">
          <p className="text-sm font-black text-rose-500">⚠️ আগের দিনের {oldPending.length}টা কাজ পড়ে আছে</p>
          <div className="mt-3 space-y-2">
            {oldPending.slice(0, 3).map((t) => (
              <TaskRow key={t.id} t={t} commands={commands} />
            ))}
          </div>
          {oldPending.length > 3 && <p className="mt-2 text-xs text-slate-400">…আরও {oldPending.length - 3}টা</p>}
        </div>
      )}

      <div className="glass rounded-3xl p-4 sm:p-5">
        {todays.length === 0 ? (
          <Empty>আজকের তালিকা খালি — রুটিন লোড করো বা উপরে কাজ লিখে যোগ করো।</Empty>
        ) : (
          <>
            <div className="mb-3">
              <Seg
                value={tab}
                onChange={setTab}
                options={[
                  { value: 'pending', label: `বাকি ${pending.length}` },
                  { value: 'done', label: `শেষ ${done.length}` },
                ]}
              />
            </div>
            <div className="space-y-2">
              {list.length === 0 && (
                <Empty>{tab === 'pending' ? 'বাকির তালিকা ফাঁকা — সব শেষ! 🎉' : 'এখনো কিছু শেষ হয়নি।'}</Empty>
              )}
              {list.map((t) => (
                <TaskRow key={t.id} t={t} commands={commands} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
