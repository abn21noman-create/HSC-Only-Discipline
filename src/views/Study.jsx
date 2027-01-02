import { useMemo, useState } from 'react'
import { CalendarClock, Check, Plus, Trash2 } from 'lucide-react'
import { ROUTINE_TITLES, SUBJECT_NAMES } from '../data/curriculum'
import { bn, todayKey } from '../core/util'
import { useApp } from '../core/store'
import { Btn, Empty, PageHeader, Pill, Seg } from '../ui/kit'

const MIN_OPTIONS = [15, 25, 45, 60, 90]

function TaskRow({ t, commands }) {
  return (
    <div className={`row-item flex items-center gap-3 px-3.5 py-3 ${t.done ? 'opacity-70' : ''}`}
      style={t.done ? { background: 'var(--surface-2)' } : undefined}
    >
      <button
        onClick={() => commands.toggleStudy(t.id, !t.done)}
        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition ${
          t.done
            ? 'border-[color:var(--ok)] bg-[color:var(--ok)] text-white'
            : 'border-[color:var(--border-strong)] text-transparent hover:border-[color:var(--accent)]'
        }`}
        aria-label={t.done ? 'আনডু' : 'সম্পন্ন করো'}
      >
        <Check className="h-4 w-4" />
      </button>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-bold ${t.done ? 'line-through text-[color:var(--muted)]' : 'text-[color:var(--text)]'}`}>
          {t.title}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {t.subject && <Pill tone="accent">{t.subject}</Pill>}
          <Pill tone="slate"><span className="num">{bn(t.minutes)}</span> মিনিট</Pill>
          {t.late && <Pill tone="rose">দেরি</Pill>}
          {ROUTINE_TITLES.has(t.title) && <Pill tone="amber">রুটিন</Pill>}
        </div>
      </div>
      <button
        onClick={() => commands.removeStudy(t.id)}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[color:var(--muted)] transition hover:bg-[color:var(--bad-soft)] hover:text-[color:var(--bad)]"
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
    <div className="space-y-6">
      <PageHeader
        eyebrow="আজকের প্ল্যান"
        title="আজকের পড়া"
        sub={`${bn(pending.length)} কাজ বাকি · ${bn(done.length)} শেষ`}
        right={
          <Btn tone={routineLoaded ? 'ghost' : 'primary'} size="sm" onClick={() => commands.loadRoutine()} disabled={routineLoaded}>
            <CalendarClock className="h-3.5 w-3.5" /> {routineLoaded ? 'রুটিন লোড হয়েছে' : 'রুটিন লোড'}
          </Btn>
        }
      />

      <form onSubmit={add} className="card p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="যেমন: সমাধান — অধ্যায় ৩ প্রশ্ন ৪"
            className="input flex-1"
          />
          <select value={subject} onChange={(e) => setSubject(e.target.value)} className="input sm:w-44">
            <option value="">বিষয়…</option>
            {SUBJECT_NAMES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="input sm:w-32">
            {MIN_OPTIONS.map((m) => (
              <option key={m} value={m}>{bn(m)} মিনিট</option>
            ))}
          </select>
          <Btn type="submit"><Plus className="h-4 w-4" /> যোগ</Btn>
        </div>
      </form>

      {oldPending.length > 0 && (
        <div className="card p-4" style={{ borderColor: 'color-mix(in srgb, var(--bad) 35%, var(--border))' }}>
          <p className="text-sm font-extrabold text-[color:var(--bad)]">⚠️ আগের দিনের {bn(oldPending.length)}টা কাজ পড়ে আছে</p>
          <div className="mt-3 space-y-2">
            {oldPending.slice(0, 3).map((t) => (
              <TaskRow key={t.id} t={t} commands={commands} />
            ))}
          </div>
          {oldPending.length > 3 && <p className="mt-2 text-xs text-[color:var(--muted)]">…আরও {bn(oldPending.length - 3)}টা</p>}
        </div>
      )}

      <section className="card p-4">
        {todays.length === 0 ? (
          <Empty
            icon={CalendarClock}
            title="আজকের তালিকা খালি"
            hint="উপরের রুটিন লোড বাটনে এক ক্লিকে আজকের ৮টা ব্লক চলে আসবে, অথবা নিজে কাজ লিখে যোগ করো।"
          />
        ) : (
          <>
            <div className="mb-3">
              <Seg
                value={tab}
                onChange={setTab}
                options={[
                  { value: 'pending', label: `বাকি ${bn(pending.length)}` },
                  { value: 'done', label: `শেষ ${bn(done.length)}` },
                ]}
              />
            </div>
            <div className="space-y-2">
              {list.length === 0 && (
                <Empty title={tab === 'pending' ? 'বাকির তালিকা ফাঁকা — সব শেষ!' : 'এখনো কিছু শেষ হয়নি।'} />
              )}
              {list.map((t) => (
                <TaskRow key={t.id} t={t} commands={commands} />
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
