import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Play, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import { QUIZ_BANK } from '../data/bank'
import { SUBJECT_NAMES } from '../data/curriculum'
import { grade, isValidMcq, pickQuestions } from '../core/quiz'
import { uid } from '../core/util'
import { useApp } from '../core/store'
import { Bar, Btn, Empty, Metric, Pill, Seg } from '../ui/kit'

const LETTERS = ['ক', 'খ', 'গ', 'ঘ']
const TONE_MAP = { violet: 'bg-violet-500', amber: 'bg-amber-400', rose: 'bg-rose-500', emerald: 'bg-emerald-500' }

function analyze(results) {
  const bySub = {}
  results.forEach((r) => {
    const k = r.subject || 'অন্যান্য'
    bySub[k] = bySub[k] || { c: 0, t: 0 }
    bySub[k].t += 1
    if (r.ok) bySub[k].c += 1
  })
  return bySub
}

export default function Bank() {
  const { state, commands } = useApp()
  const [stage, setStage] = useState('home') // home | run | result
  const [subject, setSubject] = useState('')
  const [count, setCount] = useState(10)
  const [run, setRun] = useState(null)
  const [result, setResult] = useState(null)
  const [showForm, setShowForm] = useState(false)

  const pool = useMemo(() => {
    const custom = state.locker.mcqs
    return subject ? QUIZ_BANK.filter((q) => q.subject === subject).concat(custom.filter((q) => q.subject === subject)) : QUIZ_BANK.concat(custom)
  }, [subject, state.locker.mcqs])

  const analysis = useMemo(() => {
    const agg = {}
    state.locker.mockRuns.forEach((r) => {
      const stats = r.subjectStats || {}
      Object.entries(stats).forEach(([k, v]) => {
        agg[k] = agg[k] || { c: 0, t: 0 }
        agg[k].c += Number(v.c) || 0
        agg[k].t += Number(v.t) || 0
      })
    })
    const list = Object.entries(agg)
      .map(([k, v]) => ({ subject: k, ...v, pct: v.t ? Math.round((v.c / v.t) * 100) : 0 }))
      .sort((a, b) => a.pct - b.pct)
    const weak = list.filter((x) => x.pct < 60)
    const avg = state.locker.mockRuns.length
      ? Math.round(state.locker.mockRuns.reduce((a, r) => a + (Number(r.scorePct) || 0), 0) / state.locker.mockRuns.length)
      : null
    return { list, weak, avg }
  }, [state.locker.mockRuns])

  const start = () => {
    const n = Math.min(count, pool.length)
    const qs = pickQuestions(pool, n)
    if (!qs.length) return
    setRun({ qs, picks: {}, idx: 0, endAt: Date.now() + n * 60 * 1000, total: n * 60 })
    setStage('run')
  }

  const submit = (r) => {
    const cur = r || run
    const pairs = cur.qs.map((q) => [q.id, typeof cur.picks[q.id] === 'number' ? cur.picks[q.id] : -1])
    const correct = grade(pairs, cur.qs)
    const results = cur.qs.map((q) => {
      const pick = typeof cur.picks[q.id] === 'number' ? cur.picks[q.id] : null
      return { id: q.id, subject: q.subject, q: q.q, options: q.options, answer: q.answer, pick, ok: pick === q.answer }
    })
    const bySub = analyze(results)
    const skipped = results.filter((x) => x.pick === null).length
    const record = {
      id: uid('m'),
      at: new Date().toISOString(),
      count: cur.qs.length,
      correct,
      wrong: cur.qs.length - correct - skipped,
      skipped,
      scorePct: Math.round((correct / cur.qs.length) * 100),
      subjectStats: bySub,
      weak: Object.entries(bySub).filter(([, v]) => v.t >= 2 && v.c / v.t < 0.6).map(([k]) => k),
      usedSec: cur.total - Math.max(0, Math.round((cur.endAt - Date.now()) / 1000)),
    }
    commands.saveMockRun(record)
    setResult({ record, results })
    setRun(null)
    setStage('result')
  }

  if (stage === 'run' && run) return <Runner run={run} setRun={setRun} submit={submit} onQuit={() => { setRun(null); setStage('home') }} />
  if (stage === 'result' && result) return <ResultView data={result} onAgain={start} onHome={() => setStage('home')} />

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">মক টেস্ট ও প্রশ্নব্যাংক</h1>
        <p className="text-xs text-slate-500 dark:text-violet-200/60">
          বোর্ড স্টাইল MCQ — নিজের সময়ে, নিজের বিষয়ে। ফল বিশ্লেষণ করে দুর্বল জায়গা খুঁজে দেবে।
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Metric label="প্রশ্ন পুল" value={pool.length} note="বিল্ট-ইন + নিজের" accent="violet" />
        <Metric label="মক দিয়েছ" value={state.locker.mockRuns.length} note="এই ডিভাইস + ক্লাউড" accent="fuchsia" />
        <Metric label="গড় স্কোর" value={analysis.avg === null ? '—' : `${analysis.avg}%`} accent="emerald" />
      </div>

      <div className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="text-lg font-black text-slate-900 dark:text-white">নতুন মক টেস্ট</h2>
        <div className="mt-4 space-y-4">
          <div>
            <p className="mb-1.5 text-xs font-bold text-slate-500 dark:text-violet-200/60">বিষয়</p>
            <Seg
              value={subject}
              onChange={setSubject}
              options={[{ value: '', label: 'সব বিষয়' }, ...SUBJECT_NAMES.map((s) => ({ value: s, label: s }))]}
            />
          </div>
          <div>
            <p className="mb-1.5 text-xs font-bold text-slate-500 dark:text-violet-200/60">প্রশ্নসংখ্যা</p>
            <Seg
              value={count}
              onChange={setCount}
              options={[5, 10, 15, 20, 30].map((n) => ({ value: n, label: `${n}টি` }))}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-violet-200/60">
              ⏱ সময়: <b>{Math.min(count, pool.length)} মিনিট</b> (প্রতি প্রশ্ন ১ মিনিট)
            </p>
            <Btn onClick={start} disabled={pool.length === 0}>
              <Play className="h-4 w-4" /> মক শুরু করো
            </Btn>
          </div>
          {pool.length < count && pool.length > 0 && (
            <p className="text-xs font-semibold text-amber-500">এই ফিল্টারে {pool.length}টা প্রশ্ন আছে — সবগুলোই আসবে।</p>
          )}
        </div>
      </div>

      {analysis.list.length > 0 && (
        <div className="glass rounded-3xl p-5 sm:p-6">
          <h2 className="text-lg font-black text-slate-900 dark:text-white">🧠 দুর্বলতা বিশ্লেষণ</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-violet-200/60">সব মক টেস্ট মিলিয়ে বিষয়ভিত্তিক সঠিকতা (কম থেকে বেশি)</p>
          <div className="mt-4 space-y-3">
            {analysis.list.map((s) => (
              <div key={s.subject}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-bold text-slate-700 dark:text-violet-100">{s.subject}</span>
                  <span className={`font-black ${s.pct < 60 ? 'text-rose-500' : s.pct < 80 ? 'text-amber-500' : 'text-emerald-500'}`}>{s.pct}%</span>
                </div>
                <Bar pct={s.pct} tone={s.pct < 60 ? 'bg-rose-500' : s.pct < 80 ? 'bg-amber-400' : 'bg-emerald-500'} />
                <p className="mt-0.5 text-[11px] text-slate-400 dark:text-violet-200/50">{s.c}/{s.t} সঠিক</p>
              </div>
            ))}
          </div>
          {analysis.weak.length > 0 && (
            <div className="mt-4 rounded-2xl bg-rose-50 dark:bg-rose-400/10 border border-rose-200 dark:border-rose-400/20 p-4">
              <p className="text-sm font-black text-rose-600 dark:text-rose-300">📌 আগে ধরো:</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {analysis.weak.map((s) => (
                  <Pill key={s} tone="rose">{s}</Pill>
                ))}
              </div>
              <p className="mt-2 text-xs text-rose-500/80 dark:text-rose-300/70">
                এই বিষয়গুলোর অধ্যায় ট্র্যাকারে "চলছে" দাও আর প্রতিদিন ১৫টা MCQ প্র্যাকটিস করো।
              </p>
            </div>
          )}
        </div>
      )}

      {state.locker.mockRuns.length > 0 && (
        <div className="glass rounded-3xl p-5 sm:p-6">
          <h2 className="mb-3 text-lg font-black text-slate-900 dark:text-white">আগের মক টেস্ট</h2>
          <div className="space-y-2">
            {state.locker.mockRuns.slice(0, 8).map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-white/10 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800 dark:text-violet-100">
                    {r.count} প্রশ্ন · {r.correct}/{r.count} সঠিক
                    {r.weak?.length > 0 && <span className="text-rose-400"> · দুর্বল: {r.weak.length} বিষয়</span>}
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-violet-200/50">{new Date(r.at).toLocaleDateString('bn-BD')}</p>
                </div>
                <span className={`text-lg font-black ${r.scorePct >= 60 ? 'text-emerald-500' : 'text-rose-500'}`}>{r.scorePct}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="glass rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-slate-900 dark:text-white">নিজের প্রশ্ন যোগ ({state.locker.mcqs.length})</h2>
          <Btn tone="soft" onClick={() => setShowForm(!showForm)}>
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </Btn>
        </div>
        {showForm && <McqForm onAdd={(q) => commands.patchLocker({ mcqs: [...state.locker.mcqs, q] })} />}
        {state.locker.mcqs.length > 0 && !showForm && (
          <div className="mt-3 space-y-2">
            {state.locker.mcqs.slice(-3).reverse().map((q) => (
              <div key={q.id} className="flex items-start justify-between gap-2 rounded-2xl border border-slate-200 dark:border-white/10 px-3.5 py-2.5">
                <p className="min-w-0 truncate text-sm font-semibold text-slate-700 dark:text-violet-100">{q.q}</p>
                <button
                  onClick={() => commands.patchLocker({ mcqs: state.locker.mcqs.filter((x) => x.id !== q.id) })}
                  className="p-1 rounded-lg text-slate-300 hover:text-rose-500"
                  aria-label="মুছে ফেলো"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function McqForm({ onAdd }) {
  const [q, setQ] = useState('')
  const [opts, setOpts] = useState(['', '', '', ''])
  const [answer, setAnswer] = useState(0)
  const [subject, setSubject] = useState('')
  const [err, setErr] = useState('')

  const save = () => {
    if (!q.trim() || opts.some((o) => !o.trim())) {
      setErr('প্রশ্ন আর ৪টা অপশন সব পূরণ করো।')
      return
    }
    const mcq = { id: uid('cm'), subject: subject || 'নিজের প্রশ্ন', q: q.trim(), options: opts.map((o) => o.trim()), answer }
    if (!isValidMcq(mcq)) {
      setErr('কিছু একটা ঠিক নেই — আবার চেক করো।')
      return
    }
    onAdd(mcq)
    setQ('')
    setOpts(['', '', '', ''])
    setAnswer(0)
    setErr('')
  }

  return (
    <div className="mt-4 space-y-3">
      <textarea
        value={q}
        onChange={(e) => setQ(e.target.value)}
        rows={2}
        placeholder="প্রশ্ন লেখো…"
        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-400"
      />
      {opts.map((o, i) => (
        <div key={i} className="flex items-center gap-2">
          <button
            onClick={() => setAnswer(i)}
            className={`h-8 w-8 shrink-0 rounded-full text-xs font-black ${answer === i ? 'grad-brand text-white' : 'bg-slate-200/70 dark:bg-white/10 text-slate-500'}`}
            title="সঠিক উত্তর নির্বাচন"
          >
            {LETTERS[i]}
          </button>
          <input
            value={o}
            onChange={(e) => setOpts(opts.map((x, j) => (j === i ? e.target.value : x)))}
            placeholder={`অপশন ${LETTERS[i]}`}
            className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-violet-400"
          />
        </div>
      ))}
      <select
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-violet-400"
      >
        <option value="">বিষয়… (ঐচ্ছিক)</option>
        {SUBJECT_NAMES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      {err && <p className="text-xs font-semibold text-rose-500">{err}</p>}
      <Btn onClick={save}><Plus className="h-4 w-4" /> প্রশ্ন সেভ করো</Btn>
    </div>
  )
}

function Runner({ run, setRun, submit, onQuit }) {
  const [confirmQuit, setConfirmQuit] = useState(false)
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const submittedRef = useRef(false)
  const q = run.qs[run.idx]
  const answered = Object.keys(run.picks).length

  // countdown; auto-submit at zero
  useEffect(() => {
    const iv = setInterval(() => {
      setRun((r) => (r ? { ...r, left: Math.max(0, Math.round((r.endAt - Date.now()) / 1000)) } : r))
    }, 500)
    return () => clearInterval(iv)
  }, [setRun])

  useEffect(() => {
    if (run.left === 0 && !submittedRef.current) {
      submittedRef.current = true
      submit(run)
    }
  }, [run.left, run, submit])

  const mm = String(Math.floor((run.left ?? run.total) / 60)).padStart(2, '0')
  const ss = String((run.left ?? run.total) % 60).padStart(2, '0')

  const pick = (optIdx) => setRun((r) => ({ ...r, picks: { ...r.picks, [q.id]: optIdx } }))
  const go = (d) => setRun((r) => ({ ...r, idx: Math.max(0, Math.min(r.qs.length - 1, r.idx + d)) }))

  return (
    <div className="space-y-4">
      <div className="glass rounded-3xl p-4 flex items-center justify-between gap-3">
        <button onClick={() => setConfirmQuit(true)} className="p-2 rounded-xl text-slate-400 hover:bg-rose-500/10 hover:text-rose-500" aria-label="বেরিয়ে যাও">
          <X className="h-5 w-5" />
        </button>
        <div className="text-center">
          <p className="text-xs font-bold text-slate-400 dark:text-violet-200/50">প্রশ্ন {run.idx + 1}/{run.qs.length} · উত্তর দিয়েছ {answered}</p>
          <p className={`text-sm font-black tabular-nums ${run.left <= 30 ? 'text-rose-500' : 'text-violet-600 dark:text-violet-300'}`}>
            ⏱ {mm}:{ss}
          </p>
        </div>
        <Btn tone="soft" onClick={() => setConfirmSubmit(true)}>জমা দাও</Btn>
      </div>

      <div className="glass rounded-3xl p-5 sm:p-7">
        <Pill tone="violet">{q.subject || 'প্রশ্ন'}</Pill>
        <p className="mt-3 text-lg font-bold leading-relaxed text-slate-900 dark:text-white">{q.q}</p>
        <div className="mt-5 space-y-2.5">
          {q.options.map((opt, i) => {
            const on = run.picks[q.id] === i
            return (
              <button
                key={i}
                onClick={() => pick(i)}
                className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition ${
                  on
                    ? 'border-violet-500 bg-violet-50 dark:bg-violet-400/10'
                    : 'border-slate-200 hover:border-violet-300 dark:border-white/10 dark:hover:border-violet-400/40'
                }`}
              >
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-black ${on ? 'grad-brand text-white' : 'bg-slate-200/70 dark:bg-white/10 text-slate-500 dark:text-violet-100/60'}`}>
                  {LETTERS[i]}
                </span>
                <span className={`text-sm font-semibold ${on ? 'text-violet-700 dark:text-violet-200' : 'text-slate-700 dark:text-violet-100'}`}>{opt}</span>
              </button>
            )
          })}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <Btn tone="ghost" onClick={() => go(-1)} disabled={run.idx === 0}>
            <ChevronLeft className="h-4 w-4" /> আগের
          </Btn>
          <div className="flex flex-wrap justify-center gap-1.5">
            {run.qs.map((qq, i) => (
              <button
                key={qq.id}
                onClick={() => setRun((r) => ({ ...r, idx: i }))}
                className={`h-7 w-7 rounded-full text-[11px] font-black transition ${
                  i === run.idx
                    ? 'grad-brand text-white scale-110'
                    : typeof run.picks[qq.id] === 'number'
                      ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-400/20 dark:text-emerald-300'
                      : 'bg-slate-200/70 text-slate-500 dark:bg-white/10 dark:text-violet-100/50'
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>
          {run.idx < run.qs.length - 1 ? (
            <Btn onClick={() => go(1)}>পরের <ChevronRight className="h-4 w-4" /></Btn>
          ) : (
            <Btn onClick={() => setConfirmSubmit(true)}>জমা দাও ✅</Btn>
          )}
        </div>
      </div>

      {confirmQuit && (
        <Confirm
          text="মক চলছে — বেরিয়ে গেলে এই টেস্টের ফল সেভ হবে না। বেরিয়ে যাবে?"
          yes="হ্যাঁ, বেরিয়ে যাও"
          onYes={onQuit}
          onNo={() => setConfirmQuit(false)}
        />
      )}
      {confirmSubmit && (
        <Confirm
          text={`${run.qs.length - answered}টা প্রশ্ন ফাঁকা আছে। এখনই জমা দিবে?`}
          yes="হ্যাঁ, জমা দাও"
          onYes={() => { if (!submittedRef.current) { submittedRef.current = true; submit(run) } }}
          onNo={() => setConfirmSubmit(false)}
        />
      )}
    </div>
  )
}

function ResultView({ data, onAgain, onHome }) {
  const { record, results } = data
  return (
    <div className="space-y-5">
      <div className="glass rounded-3xl p-6 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-violet-200/50">তোমার স্কোর</p>
        <p className={`mt-1 text-6xl font-black ${record.scorePct >= 80 ? 'text-emerald-500' : record.scorePct >= 60 ? 'text-amber-500' : 'text-rose-500'}`}>
          {record.scorePct}%
        </p>
        <p className="mt-2 text-sm font-bold text-slate-600 dark:text-violet-100">
          {record.correct} সঠিক · {record.wrong} ভুল · {record.skipped} ফাঁকা · {Math.round(record.usedSec)}সে সময়
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Btn onClick={onAgain}><RotateCcw className="h-4 w-4" /> আবার দাও</Btn>
          <Btn tone="ghost" onClick={onHome}>ফিরে যাও</Btn>
        </div>
      </div>

      {Object.keys(record.subjectStats || {}).length > 1 && (
        <div className="glass rounded-3xl p-5">
          <h2 className="mb-3 text-sm font-black text-slate-900 dark:text-white">বিষয়ভিত্তিক ফল</h2>
          <div className="space-y-3">
            {Object.entries(record.subjectStats).map(([k, v]) => {
              const pct = Math.round((v.c / v.t) * 100)
              return (
                <div key={k}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-bold text-slate-700 dark:text-violet-100">{k}</span>
                    <span className={`font-black ${pct < 60 ? 'text-rose-500' : pct < 80 ? 'text-amber-500' : 'text-emerald-500'}`}>{pct}%</span>
                  </div>
                  <Bar pct={pct} tone={TONE_MAP[pct < 60 ? 'rose' : pct < 80 ? 'amber' : 'emerald']} />
                </div>
              )
            })}
          </div>
          {record.weak?.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-rose-50 dark:bg-rose-400/10 border border-rose-200 dark:border-rose-400/20 p-3">
              <span className="text-xs font-black text-rose-600 dark:text-rose-300">দুর্বল:</span>
              {record.weak.map((s) => <Pill key={s} tone="rose">{s}</Pill>)}
            </div>
          )}
        </div>
      )}

      <div className="glass rounded-3xl p-5">
        <h2 className="mb-3 text-sm font-black text-slate-900 dark:text-white">উত্তরপত্র রিভিউ</h2>
        <div className="space-y-3">
          {results.map((r, i) => (
            <div
              key={r.id}
              className={`rounded-2xl border p-4 ${r.ok ? 'border-emerald-200 dark:border-emerald-400/25' : 'border-rose-200 dark:border-rose-400/25'}`}
            >
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {i + 1}. {r.q}
                <span className={`ml-2 text-xs font-black ${r.ok ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {r.ok ? 'সঠিক ✅' : r.pick === null ? 'ফাঁকা' : 'ভুল ❌'}
                </span>
              </p>
              <div className="mt-2 space-y-1">
                {r.options.map((opt, j) => {
                  const isAns = j === r.answer
                  const isPick = j === r.pick
                  return (
                    <p
                      key={j}
                      className={`text-xs font-semibold rounded-lg px-2.5 py-1.5 ${
                        isAns
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
                          : isPick
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300'
                            : 'text-slate-500 dark:text-violet-200/50'
                      }`}
                    >
                      {LETTERS[j]}. {opt}
                      {isAns && ' ← সঠিক'}
                      {isPick && !isAns && ' ← তোমার উত্তর'}
                    </p>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Confirm({ text, yes, onYes, onNo }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-slate-900/50 backdrop-blur-sm" onClick={onNo}>
      <div className="glass rounded-3xl w-full max-w-xs p-5 text-center rise" onClick={(e) => e.stopPropagation()}>
        <p className="text-sm font-bold text-slate-800 dark:text-violet-100">{text}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Btn tone="ghost" onClick={onNo}>না</Btn>
          <Btn tone="danger" onClick={onYes}>{yes}</Btn>
        </div>
      </div>
    </div>
  )
}
