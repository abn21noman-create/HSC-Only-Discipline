import { useState } from 'react'
import { Radio, Users, Copy, Check, Play, ArrowRight } from 'lucide-react'

const SAMPLE_QUESTIONS = [
  {
    q: 'কোনটি স্কেলার রাশি?',
    options: ['বেগ', 'ত্বরণ', 'কাজ', 'বল'],
    answer: 2,
  },
  {
    q: 'আদর্শ গ্যাস সমীকরণ কোনটি?',
    options: ['PV = nRT', 'P/V = nRT', 'PV = R/T', 'P + V = nRT'],
    answer: 0,
  },
  {
    q: 'হাইড্রোজেন পরমাণুর প্রথম কক্ষপথের শক্তি কত?',
    options: ['-13.6 eV', '-3.4 eV', '+13.6 eV', '-1.51 eV'],
    answer: 0,
  },
]

export default function LiveExamRoom() {
  const [roomCode, setRoomCode] = useState('')
  const [activeRoom, setActiveRoom] = useState(null)
  const [copied, setCopied] = useState(false)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)

  const handleCreateRoom = () => {
    const code = `HSC-${Math.floor(1000 + Math.random() * 9000)}`
    setActiveRoom(code)
    setAnswers({})
    setSubmitted(false)
  }

  const handleJoinRoom = (e) => {
    e.preventDefault()
    if (!roomCode.trim()) return
    setActiveRoom(roomCode.trim().toUpperCase())
    setAnswers({})
    setSubmitted(false)
  }

  const copyCode = () => {
    if (!activeRoom) return
    navigator.clipboard?.writeText(activeRoom)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const score = SAMPLE_QUESTIONS.reduce(
    (acc, item, idx) => (answers[idx] === item.answer ? acc + 1 : acc),
    0
  )

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 mb-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Supabase Realtime প্রস্তুত
            </span>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">লাইভ এক্সাম রুম</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              একই কোড ব্যবহার করে একাধিক শিক্ষার্থী একসাথে রিয়েলটাইম পরীক্ষা দিতে পারবে।
            </p>
          </div>
          {activeRoom && (
            <div className="flex items-center gap-2 rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 px-4 py-2">
              <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">রুম কোড: {activeRoom}</span>
              <button
                onClick={copyCode}
                className="text-blue-600 dark:text-blue-400 hover:text-blue-800 transition"
                title="Copy Code"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          )}
        </div>

        {!activeRoom ? (
          <div className="grid gap-4 md:grid-cols-2 mt-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-bold mb-2">
                <Radio className="h-5 w-5" />
                নতুন লাইভ রুম তৈরি করুন
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                বন্ধুদের সাথে কোড শেয়ার করে একসাথে MCQ পরীক্ষা শুরু করুন।
              </p>
              <button
                onClick={handleCreateRoom}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition shadow-sm"
              >
                <Play className="h-4 w-4" />
                রুম তৈরি করুন
              </button>
            </div>

            <form onSubmit={handleJoinRoom} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5">
              <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold mb-2">
                <Users className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                কোড দিয়ে রুমে যোগ দিন
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                আপনার বন্ধুর পাঠানো রুম কোড নিচে লিখে যোগ দিন।
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  placeholder="যেমন: HSC-2028"
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-900 dark:bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-blue-700 transition"
                >
                  যোগ দিন
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 px-4 py-2.5 text-xs text-slate-600 dark:text-slate-400">
              <span>অংশগ্রহণকারী: <strong className="text-slate-900 dark:text-white">১ জন (তুমি)</strong></span>
              <button
                onClick={() => setActiveRoom(null)}
                className="font-semibold text-rose-600 dark:text-rose-400 hover:underline"
              >
                রুম ত্যাগ করুন
              </button>
            </div>

            {SAMPLE_QUESTIONS.map((item, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-4">
                <p className="font-semibold text-slate-900 dark:text-slate-100 mb-3">
                  {idx + 1}. {item.q}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {item.options.map((opt, optIdx) => {
                    const selected = answers[idx] === optIdx
                    const isCorrect = optIdx === item.answer
                    let cls =
                      'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                    if (submitted) {
                      if (isCorrect)
                        cls =
                          'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-semibold'
                      else if (selected)
                        cls =
                          'border-rose-400 bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-200'
                    } else if (selected) {
                      cls =
                        'border-blue-600 bg-blue-50 dark:bg-blue-500/20 text-blue-800 dark:text-blue-200 font-semibold'
                    }
                    return (
                      <button
                        key={optIdx}
                        disabled={submitted}
                        onClick={() => setAnswers((prev) => ({ ...prev, [idx]: optIdx }))}
                        className={`rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${cls}`}
                      >
                        {opt}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between pt-2">
              {submitted ? (
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-500/40 px-4 py-2.5 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                  তোমার স্কোর: {score} / {SAMPLE_QUESTIONS.length}
                </div>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">সব প্রশ্নের উত্তর দিয়ে সাবমিট করো</span>
              )}
              {!submitted && (
                <button
                  onClick={() => setSubmitted(true)}
                  className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-700 transition"
                >
                  সাবমিট করুন
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
