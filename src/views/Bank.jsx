import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ClipboardList, Play, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import { QUIZ_BANK } from '../data/bank'
import { SUBJECT_NAMES } from '../data/curriculum'
import { grade, isValidMcq, pickQuestions } from '../core/quiz'
import { bn, uid } from '../core/util'
import { useApp } from '../core/store'
import { Bar, Btn, Empty, PageHeader, Pill, Seg, Stat } from '../ui/kit'

const LETTERS = ['ক', 'খ', 'গ', 'ঘ']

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
    <div className="space-y-6">
      <PageHeader
        eyebrow="প্র্যাকটিস"
        title="মক টেস্ট ও প্রশ্নব্যাংক"
        sub="বোর্ড স্টাইল MCQ — নিজের সময়ে, নিজের বিষয়ে। ফল বিশ্লেষণ করে দুর্বল জায়গা খুঁজে দেবে।"
      />

      <div className="grid grid-cols-3 gap-3">
        <Stat label="প্রশ্ন পুল" value={`${bn(pool.length)}`} note="বিল্ট-ইন + নিজের" />
        <Stat label="মক দিয়েছ" value={`${bn(state.locker.mockRuns.length)}`} note="সেভ করা রান" />
        <Stat label="গড় স্কোর" value={analysis.avg === null ? '—' : `${bn(analysis.avg)}%`} tone={analysis.avg !== null && analysis.avg < 60 ? 'bad' : analysis.avg !== null && analysis.avg >= 80 ? 'ok' : undefined} />
      </div>

      <section className="card p-5">
        <h2 className="text-[15px] font-extrabold">নতুন মক টেস্ট</h2>
        <div className="mt-4 space-y-4">
          <div>
            <p className="eyebrow mb-1.5">বিষয়</p>
            <select value={subject} onChange={(e) => setSubject(e.target.value)} className="input max-w-xs">
              <option value="">সব বিষয়</option>
              {SUBJECT_NAMES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <p className="eyebrow mb-1.5">প্রশ্নসংখ্যা</p>
            <Seg value={count} onChange={setCount} options={[5, 10, 15, 20, 30].map((n) => ({ value: n, label: `${bn(n)}টি` }))} />
          </div>
          <div className="hairline" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="num text-xs text-[color:var(--muted)]">⏱ সময়: <b className="text-[color:var(--text-2)]">{bn(Math.min(count, pool.length))} মিনিট</b> — প্রতি প্রশ্ন ১ মিনিট</p>
            <Btn onClick={start} disabled={pool.length === 0}>
              <Play className="h-4 w-4" /> মক শুরু করো
            </Btn>
          </div>
          {pool.length < count && pool.length > 0 && (
            <p className="text-xs font-bold text-[color:var(--warn)]">এই ফিল্টারে {pool.length}টা প্রশ্ন আছে — সবগুলোই আসবে।</p>
          )}
        </div>
      </section>

      {analysis.list.length > 0 && (
        <section className="card p-5">
          <h2 className="text-[15px] font-extrabold">🧠 দুর্বলতা বিশ্লেষণ</h2>
          <p className="mt-0.5 text-xs text-[color:var(--muted)]">সব মক টেস্ট মিলিয়ে বিষয়ভিত্তিক সঠিকতা (কম থেকে বেশি)</p>
          <div className="mt-4 space-y-3.5">
            {analysis.list.map((s) => (
              <div key={s.subject}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-bold text-[color:var(--text-2)]">{s.subject}</span>
                  <span className="num font-extrabold" style={{ color: s.pct < 60 ? 'var(--bad)' : s.pct < 80 ? 'var(--warn)' : 'var(--ok)' }}>{bn(s.pct)}%</span>
                </div>
                <Bar pct={s.pct} tone={s.pct < 60 ? 'var(--bad)' : s.pct < 80 ? 'var(--warn)' : 'var(--ok)'} />
                <p className="num mt-0.5 text-[11px] text-[color:var(--muted)]">{bn(s.c)}/{bn(s.t)} সঠিক</p>
              </div>
            ))}
          </div>
          {analysis.weak.length > 0 && (
            <div className="mt-4 rounded-xl border p-4" style={{ borderColor: 'color-mix(in srgb, var(--bad) 35%, var(--border))', background: 'var(--bad-soft)' }}>
              <p className="text-sm font-extrabold text-[color:var(--bad)]">📌 আগে ধরো:</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {analysis.weak.map((s) => (
                  <Pill key={s} tone="rose">{s}</Pill>
                ))}
              </div>
              <p className="mt-2 text-xs text-[color:var(--text-2)]">এই বিষয়গুলোর অধ্যায় ট্র্যাকারে "চলছে" দাও আর প্রতিদিন ১৫টা MCQ প্র্যাকটিস করো।</p>
            </div>
          )}
        </section>
      )}

      {state.locker.mockRuns.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-3 text-[15px] font-extrabold">আগের মক টেস্ট</h2>
          <div className="space-y-2">
            {state.locker.mockRuns.slice(0, 8).map((r) => (
              <div key={r.id} className="row-item flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="num text-sm font-bold text-[color:var(--text-2)]">
                    {bn(r.count)} প্রশ্ন · {bn(r.correct)}/{bn(r.count)} সঠিক
                    {r.weak?.length > 0 && <span className="text-[color:var(--bad)]"> · দুর্বল: {bn(r.weak.length)} বিষয়</span>}
                  </p>
                  <p className="text-[11px] text-[color:var(--muted)]">{new Date(r.at).toLocaleDateString('bn-BD')}</p>
                </div>
                <span className="num text-lg font-extrabold" style={{ color: r.scorePct >= 60 ? 'var(--ok)' : 'var(--bad)' }}>{bn(r.scorePct)}%</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-extrabold">নিজের প্রশ্ন <span className="num text-[color:var(--muted)]">({bn(state.locker.mcqs.length)})</span></h2>
          <Btn tone="soft" size="sm" onClick={() => setShowForm(!showForm)}>
            {showForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          </Btn>
        </div>
        {showForm && <McqForm onAdd={(q) => commands.patchLocker({ mcqs: [...state.locker.mcqs, q] })} />}
        {state.locker.mcqs.length > 0 && !showForm && (
          <div className="mt-3 space-y-2">
            {state.locker.mcqs.slice(-3).reverse().map((q) => (
              <div key={q.id} className="row-item flex items-start justify-between gap-2 px-3.5 py-2.5">
                <p className="min-w-0 truncate text-sm font-semibold text-[color:var(--text-2)]">{q.q}</p>
                <button
                  onClick={() => commands.patchLocker({ mcqs: state.locker.mcqs.filter((x) => x.id !== q.id) })}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[color:var(--muted)] hover:bg-[color:var(--bad-soft)] hover:text-[color:var(--bad)]"
                  aria-label="মুছে ফেলো"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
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
        className="input"
      />
      {opts.map((o, i) => (
        <div key={i} className="flex items-center gap-2">
          <button
            onClick={() => setAnswer(i)}
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-extrabold transition ${
              answer === i ? 'bg-[color:var(--accent)] text-white' : 'border border-[color:var(--border)] text-[color:var(--muted)]'
            }`}
            title="সঠিক উত্তর নির্বাচন"
          >
            {LETTERS[i]}
          </button>
          <input
            value={o}
            onChange={(e) => setOpts(opts.map((x, j) => (j === i ? e.target.value : x)))}
            placeholder={`অপশন ${LETTERS[i]}`}
            className="input flex-1"
          />
        </div>
      ))}
      <select value={subject} onChange={(e) => setSubject(e.target.value)} className="input">
        <option value="">বিষয়… (ঐচ্ছিক)</option>
        {SUBJECT_NAMES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      {err && <p className="text-xs font-bold text-[color:var(--bad)]">{err}</p>}
      <Btn size="sm" onClick={save}><Plus className="h-3.5 w-3.5" /> প্রশ্ন সেভ করো</Btn>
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
      <div className="card flex items-center justify-between gap-3 px-4 py-3">
        <button onClick={() => setConfirmQuit(true)} className="grid h-9 w-9 place-items-center rounded-lg text-[color:var(--muted)] hover:bg-[color:var(--bad-soft)] hover:text-[color:var(--bad)]" aria-label="বেরিয়ে যাও">
          <X className="h-4 w-4" />
        </button>
        <div className="text-center">
          <p className="num text-xs font-bold text-[color:var(--muted)]">প্রশ্ন {bn(run.idx + 1)}/{bn(run.qs.length)} · উত্তর {bn(answered)}</p>
          <p className="num text-lg font-extrabold" style={{ color: run.left <= 30 ? 'var(--bad)' : 'var(--accent-strong)' }}>
            ⏱ {bn(mm)}:{bn(ss)}
          </p>
        </div>
        <Btn tone="soft" size="sm" onClick={() => setConfirmSubmit(true)}>জমা দাও</Btn>
      </div>

      <div className="card p-5 sm:p-7">
        <Pill tone="accent">{q.subject || 'প্রশ্ন'}</Pill>
        <p className="mt-3 text-[17px] font-bold leading-relaxed">{q.q}</p>
        <div className="mt-5 space-y-2.5">
          {q.options.map((opt, i) => {
            const on = run.picks[q.id] === i
            return (
              <button
                key={i}
                onClick={() => pick(i)}
                className={`flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition ${
                  on ? 'border-[color:var(--accent)] bg-[color:var(--accent-soft)]' : 'border-[color:var(--border)] hover:border-[color:var(--border-strong)]'
                }`}
              >
                <span className={`num grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-extrabold ${on ? 'bg-[color:var(--accent)] text-white' : 'border border-[color:var(--border)] text-[color:var(--muted)]'}`}>
                  {LETTERS[i]}
                </span>
                <span className={`text-sm font-semibold ${on ? 'text-[color:var(--accent-strong)]' : 'text-[color:var(--text-2)]'}`}>{opt}</span>
              </button>
            )
          })}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <Btn tone="ghost" size="sm" onClick={() => go(-1)} disabled={run.idx === 0}>
            <ChevronLeft className="h-3.5 w-3.5" /> আগের
          </Btn>
          <div className="flex flex-wrap justify-center gap-1.5">
            {run.qs.map((qq, i) => (
              <button
                key={qq.id}
                onClick={() => setRun((r) => ({ ...r, idx: i }))}
                className={`num h-7 w-7 rounded-full text-[11px] font-extrabold transition ${
                  i === run.idx
                    ? 'bg-[color:var(--accent)] text-white scale-110'
                    : typeof run.picks[qq.id] === 'number'
                      ? 'text-[color:var(--ok)]'
                      : 'text-[color:var(--muted)]'
                }`}
                style={i === run.idx ? {} : { background: typeof run.picks[qq.id] === 'number' ? 'var(--ok-soft)' : 'var(--surface-2)', border: '1px solid var(--border)' }}
              >
                {bn(i + 1)}
              </button>
            ))}
          </div>
          {run.idx < run.qs.length - 1 ? (
            <Btn size="sm" onClick={() => go(1)}>পরের <ChevronRight className="h-3.5 w-3.5" /></Btn>
          ) : (
            <Btn size="sm" onClick={() => setConfirmSubmit(true)}>জমা ✅</Btn>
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
    <div className="space-y-6">
      <section className="card p-6 text-center">
        <p className="eyebrow">তোমার স্কোর</p>
        <p className="num mt-2 text-[56px] font-extrabold leading-none tracking-tight" style={{ color: record.scorePct >= 80 ? 'var(--ok)' : record.scorePct >= 60 ? 'var(--warn)' : 'var(--bad)' }}>
          {bn(record.scorePct)}%
        </p>
        <p className="num mt-3 text-sm font-bold text-[color:var(--text-2)]">
          {bn(record.correct)} সঠিক · {bn(record.wrong)} ভুল · {bn(record.skipped)} ফাঁকা · {bn(Math.round(record.usedSec))}সে
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Btn onClick={onAgain}><RotateCcw className="h-4 w-4" /> আবার দাও</Btn>
          <Btn tone="ghost" onClick={onHome}>ফিরে যাও</Btn>
        </div>
      </section>

      {Object.keys(record.subjectStats || {}).length > 1 && (
        <section className="card p-5">
          <h2 className="mb-3 text-[15px] font-extrabold">বিষয়ভিত্তিক ফল</h2>
          <div className="space-y-3">
            {Object.entries(record.subjectStats).map(([k, v]) => {
              const pct = Math.round((v.c / v.t) * 100)
              return (
                <div key={k}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-bold text-[color:var(--text-2)]">{k}</span>
                    <span className="num font-extrabold" style={{ color: pct < 60 ? 'var(--bad)' : pct < 80 ? 'var(--warn)' : 'var(--ok)' }}>{bn(pct)}%</span>
                  </div>
                  <Bar pct={pct} tone={pct < 60 ? 'var(--bad)' : pct < 80 ? 'var(--warn)' : 'var(--ok)'} />
                </div>
              )
            })}
          </div>
          {record.weak?.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5 rounded-xl p-3" style={{ background: 'var(--bad-soft)' }}>
              <span className="text-xs font-extrabold text-[color:var(--bad)]">দুর্বল:</span>
              {record.weak.map((s) => <Pill key={s} tone="rose">{s}</Pill>)}
            </div>
          )}
        </section>
      )}

      <section className="card p-5">
        <h2 className="mb-3 flex items-center gap-2 text-[15px] font-extrabold"><ClipboardList className="h-4 w-4 text-[color:var(--accent)]" /> উত্তরপত্র রিভিউ</h2>
        <div className="space-y-3">
          {results.map((r, i) => (
            <div
              key={r.id}
              className="rounded-xl border p-4"
              style={{ borderColor: r.ok ? 'color-mix(in srgb, var(--ok) 30%, var(--border))' : 'color-mix(in srgb, var(--bad) 30%, var(--border))' }}
            >
              <p className="text-sm font-bold text-[color:var(--text)]">
                <span className="num mr-1.5 text-[color:var(--muted)]">{bn(i + 1)}.</span>{r.q}
                <span className="ml-2 text-xs font-extrabold" style={{ color: r.ok ? 'var(--ok)' : 'var(--bad)' }}>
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
                      className="rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                      style={
                        isAns
                          ? { background: 'var(--ok-soft)', color: 'var(--ok)' }
                          : isPick
                            ? { background: 'var(--bad-soft)', color: 'var(--bad)' }
                            : { color: 'var(--muted)' }
                      }
                    >
                      <span className="num mr-1">{LETTERS[j]}.</span>{opt}
                      {isAns && ' ← সঠিক'}
                      {isPick && !isAns && ' ← তোমার উত্তর'}
                    </p>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function Confirm({ text, yes, onYes, onNo }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 backdrop-blur-[2px] p-4" onClick={onNo}>
      <div className="card w-full max-w-xs p-5 text-center rise" onClick={(e) => e.stopPropagation()}>
        <p className="text-sm font-bold text-[color:var(--text-2)]">{text}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Btn tone="ghost" size="sm" onClick={onNo}>না</Btn>
          <Btn tone="danger" size="sm" onClick={onYes}>{yes}</Btn>
        </div>
      </div>
    </div>
  )
}
