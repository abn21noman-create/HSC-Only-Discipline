import { useEffect, useMemo, useState } from 'react'
import { FileQuestion, Plus, Trash2, CheckCircle2, BookOpen } from 'lucide-react'
import { HSC_SUBJECTS } from '../data/syllabus'
import { BUILTIN_MCQS } from '../data/questions'
import { sanitizeCqList, sanitizeMcqList } from '../lib/mcq'

const MCQ_KEY = 'hsc2028_custom_mcqs'
const CQ_KEY = 'hsc2028_custom_cqs'

function loadList(key) {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function QuestionBank() {
  const [type, setType] = useState('mcq')
  const [filterSubject, setFilterSubject] = useState('all')
  // Sanitized: corrupted localStorage entries are dropped, never rendered
  const [mcqs, setMcqs] = useState(() => sanitizeMcqList(loadList(MCQ_KEY)))
  const [cqs, setCqs] = useState(() => sanitizeCqList(loadList(CQ_KEY)))

  // MCQ Form
  const [subject, setSubject] = useState(HSC_SUBJECTS[0].name)
  const [chapter, setChapter] = useState('')
  const [question, setQuestion] = useState('')
  const [optA, setOptA] = useState('')
  const [optB, setOptB] = useState('')
  const [optC, setOptC] = useState('')
  const [optD, setOptD] = useState('')
  const [answer, setAnswer] = useState(0)

  // CQ Form
  const [cqStem, setCqStem] = useState('')
  const [cqK, setCqK] = useState('')
  const [cqKh, setCqKh] = useState('')
  const [cqG, setCqG] = useState('')
  const [cqGh, setCqGh] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(MCQ_KEY, JSON.stringify(mcqs))
      // Dispatch custom event so LiveExamRoom can refresh MCQs in same tab
      window.dispatchEvent(new CustomEvent('hsc2028_mcqs_changed'))
    } catch {
      // ignore storage errors
    }
  }, [mcqs])

  useEffect(() => {
    try {
      localStorage.setItem(CQ_KEY, JSON.stringify(cqs))
    } catch {
      // ignore storage errors
    }
  }, [cqs])

  const handleAddMcq = (e) => {
    e.preventDefault()
    if (!question.trim() || !optA.trim() || !optB.trim() || !optC.trim() || !optD.trim()) return
    const item = {
      id: `mcq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      subject,
      chapter: chapter.trim() || 'সাধারণ',
      q: question.trim(),
      options: [optA.trim(), optB.trim(), optC.trim(), optD.trim()],
      answer: Number(answer),
    }
    setMcqs((prev) => [item, ...prev])
    setQuestion('')
    setOptA('')
    setOptB('')
    setOptC('')
    setOptD('')
    setAnswer(0)
  }

  const handleAddCq = (e) => {
    e.preventDefault()
    if (!cqStem.trim()) return
    const item = {
      id: `cq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      subject,
      chapter: chapter.trim() || 'সাধারণ',
      stem: cqStem.trim(),
      parts: {
        k: cqK.trim(),
        kh: cqKh.trim(),
        g: cqG.trim(),
        gh: cqGh.trim(),
      },
    }
    setCqs((prev) => [item, ...prev])
    setCqStem('')
    setCqK('')
    setCqKh('')
    setCqG('')
    setCqGh('')
  }

  // Built-in textbook MCQs always appear alongside the student's own ones
  const allMcqs = useMemo(() => [...BUILTIN_MCQS, ...mcqs], [mcqs])
  const filteredMcqs = filterSubject === 'all' ? allMcqs : allMcqs.filter((m) => m.subject === filterSubject)
  const filteredCqs = filterSubject === 'all' ? cqs : cqs.filter((c) => c.subject === filterSubject)

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileQuestion className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              প্রশ্নব্যাংক অ্যাডমিন প্যানেল (MCQ / CQ)
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              এখানে যোগ করা MCQ প্রশ্নগুলো সরাসরি <strong>লাইভ এক্সাম রুমে</strong> ব্যবহার করা যাবে।
            </p>
          </div>

          <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => setType('mcq')}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                type === 'mcq'
                  ? 'bg-white dark:bg-slate-950 text-blue-700 dark:text-blue-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              MCQ ({allMcqs.length})
            </button>
            <button
              type="button"
              onClick={() => setType('cq')}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                type === 'cq'
                  ? 'bg-white dark:bg-slate-950 text-blue-700 dark:text-blue-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              CQ ({cqs.length})
            </button>
          </div>
        </div>

        {/* Common Subject + Chapter row */}
        <div className="grid gap-3 sm:grid-cols-2 mb-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">বিষয়</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
            >
              {HSC_SUBJECTS.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">অধ্যায় / টপিক</label>
            <input
              type="text"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              placeholder="যেমন: ভেক্টর / গুণগত রসায়ন"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {type === 'mcq' ? (
          <form onSubmit={handleAddMcq} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">প্রশ্ন</label>
              <textarea
                rows={2}
                required
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="MCQ প্রশ্নটি এখানে লিখুন..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={optA}
                onChange={(e) => setOptA(e.target.value)}
                placeholder="অপশন ক (A)"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
              <input
                type="text"
                required
                value={optB}
                onChange={(e) => setOptB(e.target.value)}
                placeholder="অপশন খ (B)"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
              <input
                type="text"
                required
                value={optC}
                onChange={(e) => setOptC(e.target.value)}
                placeholder="অপশন গ (C)"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
              <input
                type="text"
                required
                value={optD}
                onChange={(e) => setOptD(e.target.value)}
                placeholder="অপশন ঘ (D)"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>সঠিক উত্তর:</span>
                <select
                  value={answer}
                  onChange={(e) => setAnswer(Number(e.target.value))}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value={0}>ক (A)</option>
                  <option value={1}>খ (B)</option>
                  <option value={2}>গ (C)</option>
                  <option value={3}>ঘ (D)</option>
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 transition shadow-sm"
              >
                <Plus className="h-4 w-4" />
                MCQ যোগ করুন
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleAddCq} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">উদ্দীপক (Stem)</label>
              <textarea
                rows={3}
                required
                value={cqStem}
                onChange={(e) => setCqStem(e.target.value)}
                placeholder="সৃজনশীল প্রশ্নের উদ্দীপক লিখুন..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={cqK}
                onChange={(e) => setCqK(e.target.value)}
                placeholder="ক. জ্ঞানমূলক প্রশ্ন"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={cqKh}
                onChange={(e) => setCqKh(e.target.value)}
                placeholder="খ. অনুধাবনমূলক প্রশ্ন"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={cqG}
                onChange={(e) => setCqG(e.target.value)}
                placeholder="গ. প্রয়োগমূলক প্রশ্ন"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={cqGh}
                onChange={(e) => setCqGh(e.target.value)}
                placeholder="ঘ. উচ্চতর দক্ষতামূলক প্রশ্ন"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 transition shadow-sm"
              >
                <Plus className="h-4 w-4" />
                CQ যোগ করুন
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Saved Questions List */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            সংরক্ষিত {type === 'mcq' ? 'MCQ' : 'CQ'} তালিকা
          </h3>
          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">সব বিষয়</option>
            {HSC_SUBJECTS.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {type === 'mcq' ? (
          filteredMcqs.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">কোনো MCQ পাওয়া যায়নি — নিজের প্রশ্ন যোগ করো!</p>
          ) : (
            <div className="space-y-3">
              {filteredMcqs.map((m, idx) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                        {m.subject} • {m.chapter}
                      </span>
                      {m.builtin && (
                        <span className="ml-2 rounded-full bg-violet-50 dark:bg-violet-500/15 border border-violet-200 dark:border-violet-500/30 px-2 py-0.5 text-[10px] font-bold text-violet-700 dark:text-violet-300 align-middle">
                          বিল্ট-ইন
                        </span>
                      )}
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">
                        {idx + 1}. {m.q}
                      </p>
                    </div>
                    {!m.builtin && (
                      <button
                        onClick={() => setMcqs((prev) => prev.filter((x) => x.id !== m.id))}
                        className="p-1.5 text-slate-400 hover:text-rose-500 transition"
                        aria-label="প্রশ্ন ডিলিট করুন"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid gap-1.5 sm:grid-cols-2 mt-3 text-xs">
                    {m.options.map((opt, oi) => (
                      <div
                        key={oi}
                        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 border ${
                          oi === m.answer
                            ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-semibold'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {oi === m.answer && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                        <span>{opt}</span>
                      </div>
                    ))}
                  </div>
                  {m.explanation && (
                    <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      💡 {m.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )
        ) : filteredCqs.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">এখনও কোনো CQ যোগ করা হয়নি।</p>
        ) : (
          <div className="space-y-3">
            {filteredCqs.map((c, idx) => (
              <div
                key={c.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {c.subject} • {c.chapter}
                    </span>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
                      {idx + 1}. {c.stem}
                    </p>
                  </div>
                  <button
                    onClick={() => setCqs((prev) => prev.filter((x) => x.id !== c.id))}
                    className="p-1.5 text-slate-400 hover:text-rose-500 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <ul className="mt-2.5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {c.parts.k && <li><strong>ক.</strong> {c.parts.k}</li>}
                  {c.parts.kh && <li><strong>খ.</strong> {c.parts.kh}</li>}
                  {c.parts.g && <li><strong>গ.</strong> {c.parts.g}</li>}
                  {c.parts.gh && <li><strong>ঘ.</strong> {c.parts.gh}</li>}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
