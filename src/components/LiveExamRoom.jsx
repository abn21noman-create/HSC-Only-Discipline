import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Radio,
  Users,
  Copy,
  Check,
  Play,
  ArrowRight,
  Clock,
  ShieldAlert,
  Trophy,
  CheckCircle2,
  XCircle,
  LogOut,
  RotateCcw,
} from 'lucide-react'
import { HSC_SUBJECTS } from '../data/syllabus'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

// Sample questions — ready to be replaced by user's full MCQ/CQ bank later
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
  {
    q: 'ম্যাট্রিক্স A এর মাত্রা 2×3 এবং B এর মাত্রা 3×4 হলে AB এর মাত্রা কত?',
    options: ['2×4', '3×3', '4×2', '2×3'],
    answer: 0,
  },
  {
    q: 'বাইনারি (1010)₂ এর দশমিক মান কত?',
    options: ['8', '9', '10', '12'],
    answer: 2,
  },
]

const DURATIONS = [1, 3, 5, 10, 15]

export default function LiveExamRoom() {
  const [studentName, setStudentName] = useState(() => {
    try {
      return localStorage.getItem('hsc2028_exam_name') || ''
    } catch {
      return ''
    }
  })
  const [roomCodeInput, setRoomCodeInput] = useState('')
  const [subject, setSubject] = useState(HSC_SUBJECTS[0].name)
  const [examSubject, setExamSubject] = useState('')
  const [durationMin, setDurationMin] = useState(5)

  // Room phase: 'idle' | 'lobby' | 'exam' | 'result'
  const [phase, setPhase] = useState('idle')
  const [activeRoom, setActiveRoom] = useState(null)
  const [isHost, setIsHost] = useState(false)
  const [copied, setCopied] = useState(false)
  const [channelStatus, setChannelStatus] = useState('idle')

  // Custom Question Bank folders (loaded from localStorage)
  const customMcqs = useMemo(() => {
    try {
      const raw = localStorage.getItem('hsc2028_custom_mcqs')
      const parsed = raw ? JSON.parse(raw) : []
      if (!Array.isArray(parsed)) return []
      return parsed
        .filter(
          (q) =>
            q &&
            typeof q.q === 'string' &&
            Array.isArray(q.options) &&
            q.options.length >= 2 &&
            Number.isInteger(q.answer) &&
            q.answer >= 0 &&
            q.answer < q.options.length
        )
        .map((q) => ({ ...q, options: q.options.map((o) => String(o)) }))
    } catch {
      return []
    }
  }, [phase])

  const folderMap = useMemo(() => {
    const map = {}
    customMcqs.forEach((q) => {
      if (!q?.subject) return
      if (!map[q.subject]) map[q.subject] = []
      map[q.subject].push(q)
    })
    return map
  }, [customMcqs])

  const [selectedFolder, setSelectedFolder] = useState('demo')
  const availableInFolder =
    selectedFolder === 'demo' ? SAMPLE_QUESTIONS : folderMap[selectedFolder] || SAMPLE_QUESTIONS
  const [questionCount, setQuestionCount] = useState(5)
  const [examQuestions, setExamQuestions] = useState(SAMPLE_QUESTIONS)

  useEffect(() => {
    if (selectedFolder !== 'demo' && !folderMap[selectedFolder]) {
      setSelectedFolder('demo')
    }
  }, [folderMap, selectedFolder])

  // Realtime state
  const [participants, setParticipants] = useState([])
  const [leaderboard, setLeaderboard] = useState([])
  const channelRef = useRef(null)
  const myIdRef = useRef(`u-${Math.random().toString(36).slice(2, 9)}`)
  const submittedRef = useRef(false)
  const submitExamRef = useRef(null)

  // Exam state
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState({})
  const [timeLeft, setTimeLeft] = useState(durationMin * 60)
  const [tabWarnings, setTabWarnings] = useState(0)
  const [startedAt, setStartedAt] = useState(null)

  // Persisted past exam leaderboards
  const [examHistory, setExamHistory] = useState(() => {
    try {
      const raw = localStorage.getItem('hsc2028_live_exam_history')
      const parsed = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('hsc2028_live_exam_history', JSON.stringify(examHistory))
    } catch {
      // ignore storage errors
    }
  }, [examHistory])

  const displayName = studentName.trim() || 'HSC শিক্ষার্থী'

  useEffect(() => {
    try {
      if (studentName.trim()) {
        localStorage.setItem('hsc2028_exam_name', studentName.trim())
      }
    } catch {
      // ignore storage errors
    }
  }, [studentName])

  // Subscribe to Supabase Realtime channel when inside a room
  useEffect(() => {
    if (!activeRoom) return

    const me = {
      id: myIdRef.current,
      name: displayName,
      isHost,
    }

    if (!isSupabaseConfigured || !supabase) {
      setChannelStatus('LOCAL')
      setParticipants([me])
      return
    }

    const channel = supabase.channel(`hsc-live-room-${activeRoom}`, {
      config: { presence: { key: myIdRef.current } },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState()
        const list = Object.values(state)
          .flat()
          .map((p) => ({ id: p.id, name: p.name, isHost: p.isHost }))
        setParticipants(list)
      })
      .on('broadcast', { event: 'start_exam' }, ({ payload }) => {
        if (payload?.durationMin) {
          setDurationMin(payload.durationMin)
          setTimeLeft(payload.durationMin * 60)
        }
        if (payload?.subject) {
          setSubject(payload.subject)
          setExamSubject(payload.subject)
        }
        if (Array.isArray(payload?.questions) && payload.questions.length > 0) {
          setExamQuestions(payload.questions)
        }
        setAnswers({})
        setCurrentIdx(0)
        setTabWarnings(0)
        setStartedAt(Date.now())
        submittedRef.current = false
        setLeaderboard([])
        setPhase('exam')
      })
      .on('broadcast', { event: 'submit_score' }, ({ payload }) => {
        if (!payload?.id) return
        setLeaderboard((prev) => {
          const filtered = prev.filter((r) => r.id !== payload.id)
          return [...filtered, payload].sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score
            return a.timeSec - b.timeSec
          })
        })
      })
      .subscribe(async (status) => {
        setChannelStatus(status)
        if (status === 'SUBSCRIBED') {
          await channel.track(me)
        }
      })

    channelRef.current = channel
    return () => {
      setChannelStatus('idle')
      supabase.removeChannel(channel).catch(() => {})
      if (channelRef.current === channel) channelRef.current = null
    }
  }, [activeRoom, displayName, isHost])

  // Keep a ref to the latest submit handler so the timeout path always
  // scores with the current answers — not the ones from when the exam began.
  useEffect(() => {
    submitExamRef.current = handleSubmitExam
  })

  // Countdown timer during exam
  useEffect(() => {
    if (phase !== 'exam') return
    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [phase])

  // Time's up -> auto-submit exactly once.
  useEffect(() => {
    if (phase === 'exam' && timeLeft === 0 && !submittedRef.current) {
      submitExamRef.current?.()
    }
  }, [phase, timeLeft])

  // Anti-cheat tab switch detection
  useEffect(() => {
    if (phase !== 'exam') return
    const onVisibility = () => {
      if (document.hidden) {
        setTabWarnings((w) => w + 1)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [phase])

  const activeQuestions = examQuestions.length > 0 ? examQuestions : SAMPLE_QUESTIONS

  const score = useMemo(
    () =>
      activeQuestions.reduce(
        (acc, item, idx) => (answers[idx] === item.answer ? acc + 1 : acc),
        0
      ),
    [answers, activeQuestions]
  )

  const handleCreateRoom = () => {
    const code = `HSC-${Math.floor(1000 + Math.random() * 9000)}`
    setIsHost(true)
    setActiveRoom(code)
    setLeaderboard([])
    setPhase('lobby')
  }

  const handleJoinRoom = (e) => {
    e.preventDefault()
    if (!roomCodeInput.trim()) return
    setIsHost(false)
    setActiveRoom(roomCodeInput.trim().toUpperCase())
    setLeaderboard([])
    setPhase('lobby')
  }

  const handleStartExam = async () => {
    const pool =
      selectedFolder === 'demo' ? SAMPLE_QUESTIONS : folderMap[selectedFolder] || SAMPLE_QUESTIONS
    const count = Math.min(Math.max(1, Number(questionCount) || pool.length), pool.length)
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, count)
    const chosenSubject = selectedFolder === 'demo' ? subject : selectedFolder

    setExamQuestions(shuffled)
    setSubject(chosenSubject)
    setExamSubject(chosenSubject)
    submittedRef.current = false
    setLeaderboard([])
    setAnswers({})
    setCurrentIdx(0)
    setTabWarnings(0)
    setTimeLeft(durationMin * 60)
    setStartedAt(Date.now())
    setPhase('exam')

    await channelRef.current?.send({
      type: 'broadcast',
      event: 'start_exam',
      payload: { durationMin, subject: chosenSubject, questions: shuffled },
    })?.catch(() => {})
  }

  const handleSubmitExam = () => {
    if (submittedRef.current) return
    submittedRef.current = true

    const timeSec = startedAt ? Math.max(1, Math.round((Date.now() - startedAt) / 1000)) : durationMin * 60
    const entry = {
      id: myIdRef.current,
      name: displayName,
      score,
      total: activeQuestions.length,
      timeSec,
      tabWarnings,
    }

    const nextBoard = [...leaderboard.filter((r) => r.id !== entry.id), entry].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      return a.timeSec - b.timeSec
    })
    setLeaderboard(nextBoard)

    // Save/update this room's leaderboard in history so it can be viewed later
    setExamHistory((hist) => {
      const record = {
        roomCode: activeRoom,
        subject: examSubject || subject,
        date: new Date().toLocaleDateString('bn-BD'),
        leaderboard: nextBoard,
      }
      const rest = hist.filter((h) => h.roomCode !== activeRoom)
      return [record, ...rest].slice(0, 10)
    })

    channelRef.current?.send({
      type: 'broadcast',
      event: 'submit_score',
      payload: entry,
    })?.catch(() => {})

    setPhase('result')
  }

  const handleLeaveRoom = () => {
    submittedRef.current = false
    setActiveRoom(null)
    setPhase('idle')
    setParticipants([])
    setLeaderboard([])
    setAnswers({})
    setTabWarnings(0)
  }

  const copyCode = async () => {
    if (!activeRoom || !navigator.clipboard) return
    try {
      await navigator.clipboard.writeText(activeRoom)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const secs = String(timeLeft % 60).padStart(2, '0')
  const currentQ = activeQuestions[currentIdx] || activeQuestions[0]
  const answeredCount = Object.keys(answers).length
  const accuracy = Math.round((score / activeQuestions.length) * 100)

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 mb-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              {isSupabaseConfigured ? 'Supabase Realtime সংযুক্ত' : 'লোকাল প্র্যাকটিস মোড'}
            </span>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">লাইভ এক্সাম রুম</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              একই রুম কোড দিয়ে বন্ধুদের সাথে রিয়েলটাইম পরীক্ষা, টাইমার ও লাইভ লিডারবোর্ড।
            </p>
          </div>

          {activeRoom && (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 px-4 py-2">
                <span className="text-xs font-bold text-blue-700 dark:text-blue-300">কোড: {activeRoom}</span>
                <button
                  onClick={copyCode}
                  className="text-blue-600 dark:text-blue-400 hover:text-blue-800 transition"
                  title="Copy Code"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              <button
                onClick={handleLeaveRoom}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/25 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                বের হোন
              </button>
            </div>
          )}
        </div>

        {/* IDLE: Create or Join */}
        {phase === 'idle' && (
          <div className="mt-6 space-y-5">
            <div className="max-w-md">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                তোমার নাম (লিডারবোর্ডে দেখাবে)
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="যেমন: তানভীর / নুসরাত"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5 space-y-4">
                <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-bold">
                  <Radio className="h-5 w-5" />
                  নতুন লাইভ রুম তৈরি করুন (Host)
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">প্রশ্ন ফোল্ডার (Question Bank)</label>
                    <select
                      value={selectedFolder}
                      onChange={(e) => {
                        const val = e.target.value
                        setSelectedFolder(val)
                        const poolLen = val === 'demo' ? SAMPLE_QUESTIONS.length : (folderMap[val]?.length || 0)
                        if (poolLen > 0) setQuestionCount(Math.min(10, poolLen))
                      }}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="demo">ডেমো প্রশ্ন ({SAMPLE_QUESTIONS.length}টি MCQ)</option>
                      {Object.keys(folderMap).map((folderName) => (
                        <option key={folderName} value={folderName}>
                          📁 {folderName} ({folderMap[folderName].length}টি MCQ)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      কয়টি MCQ দিবে? (সর্বোচ্চ {availableInFolder.length}টি)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={availableInFolder.length}
                      value={questionCount}
                      onChange={(e) =>
                        setQuestionCount(
                          Math.min(availableInFolder.length, Math.max(1, Number(e.target.value) || 1))
                        )
                      }
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">সময় (মিনিট)</label>
                    <select
                      value={durationMin}
                      onChange={(e) => setDurationMin(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                    >
                      {DURATIONS.map((d) => (
                        <option key={d} value={d}>
                          {d} মিনিট
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  onClick={handleCreateRoom}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 transition shadow-sm"
                >
                  <Play className="h-4 w-4" />
                  রুম তৈরি করুন
                </button>
              </div>

              <form
                onSubmit={handleJoinRoom}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold mb-2">
                    <Users className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    কোড দিয়ে রুমে যোগ দিন
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                    তোমার বন্ধুর পাঠানো রুম কোড নিচে লিখে সরাসরি লাইভ পরীক্ষায় যোগ দাও।
                  </p>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value)}
                    placeholder="যেমন: HSC-2028"
                    className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm uppercase text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-900 dark:bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 dark:hover:bg-blue-700 transition"
                  >
                    যোগ দিন
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Saved Past Exam Leaderboards (viewable anytime after exams) */}
        {phase === 'idle' && examHistory.length > 0 && (
          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" />
              সংরক্ষিত লাইভ এক্সাম লিডারবোর্ড (পরে দেখার জন্য)
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              {examHistory.map((item) => (
                <div
                  key={item.roomCode}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="text-xs font-bold text-blue-700 dark:text-blue-400">
                        রুম: {item.roomCode}
                      </span>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.subject}</p>
                    </div>
                    <span className="text-[11px] text-slate-400">{item.date}</span>
                  </div>
                  <div className="space-y-1.5">
                    {item.leaderboard.slice(0, 5).map((row, idx) => (
                      <div
                        key={row.id}
                        className="flex items-center justify-between rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3 py-1.5 text-xs"
                      >
                        <span className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                          <span
                            className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                              idx === 0
                                ? 'bg-amber-400 text-slate-950'
                                : idx === 1
                                ? 'bg-slate-300 text-slate-900'
                                : idx === 2
                                ? 'bg-orange-400 text-slate-950'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          {row.name}
                        </span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {row.score}/{row.total} • {row.timeSec}s
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {phase === 'lobby' && (
          <div className="mt-6 grid gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">ওয়েটিং লবি</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    বিষয়: <strong className="text-slate-700 dark:text-slate-200">{subject}</strong> • সময়:{' '}
                    <strong className="text-slate-700 dark:text-slate-200">{durationMin} মিনিট</strong> • প্রশ্ন:{' '}
                    <strong className="text-slate-700 dark:text-slate-200">{activeQuestions.length}টি MCQ</strong>
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {isSupabaseConfigured && channelStatus !== 'SUBSCRIBED'
                    ? 'কানেক্ট হচ্ছে…'
                    : `${participants.length} জন অনলাইনে`}
                </span>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 mb-6">
                {participants.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5"
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      {p.name}
                    </span>
                    {p.isHost && (
                      <span className="rounded-full bg-blue-50 dark:bg-blue-500/15 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300">
                        HOST
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {isHost ? (
                <button
                  onClick={handleStartExam}
                  disabled={isSupabaseConfigured && channelStatus !== 'SUBSCRIBED'}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Play className="h-4 w-4" />
                  {isSupabaseConfigured && channelStatus !== 'SUBSCRIBED'
                    ? 'Realtime কানেক্ট হচ্ছে…'
                    : 'সবার জন্য পরীক্ষা শুরু করুন'}
                </button>
              ) : (
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  হোস্ট পরীক্ষা শুরু করার জন্য অপেক্ষা করা হচ্ছে...
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-blue-200 dark:border-blue-500/30 bg-blue-50/70 dark:bg-blue-500/10 p-5 text-xs text-slate-700 dark:text-slate-300 space-y-2.5">
              <h4 className="font-bold text-blue-800 dark:text-blue-300 text-sm">পরীক্ষার নিয়মাবলী</h4>
              <p>• সময় শেষ হলে পরীক্ষা স্বয়ংক্রিয়ভাবে সাবমিট হয়ে যাবে।</p>
              <p>• পরীক্ষার সময় অন্য ট্যাবে গেলে ওয়ার্নিং কাউন্ট হবে (Anti-Cheat)।</p>
              <p>• সাবমিট করার সাথে সাথে লাইভ লিডারবোর্ডে র‍্যাংক দেখাবে।</p>
            </div>
          </div>
        )}

        {/* EXAM: Active Quiz */}
        {phase === 'exam' && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-4 py-3">
              <div className="flex items-center gap-4">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-extrabold tabular-nums ${
                    timeLeft <= 30
                      ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                      : 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                  {mins}:{secs}
                </span>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  উত্তর দেওয়া হয়েছে: {answeredCount}/{activeQuestions.length}
                </span>
              </div>

              {tabWarnings > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/40 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  ট্যাব পরিবর্তন: {tabWarnings} বার
                </span>
              )}
            </div>

            {/* Question Palette */}
            <div className="flex flex-wrap gap-2">
              {activeQuestions.map((_, idx) => {
                const answered = answers[idx] !== undefined
                const active = idx === currentIdx
                return (
                  <button
                    key={idx}
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 w-9 rounded-lg text-xs font-bold border transition ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : answered
                        ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {idx + 1}
                  </button>
                )
              })}
            </div>

            {/* Active Question Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5">
              <p className="text-base font-bold text-slate-900 dark:text-white mb-4">
                প্রশ্ন {currentIdx + 1}: {currentQ.q}
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {currentQ.options.map((opt, optIdx) => {
                  const selected = answers[currentIdx] === optIdx
                  return (
                    <button
                      key={optIdx}
                      onClick={() => setAnswers((prev) => ({ ...prev, [currentIdx]: optIdx }))}
                      className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                        selected
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/20 text-blue-800 dark:text-blue-200 font-semibold'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                      }`}
                    >
                      {opt}
                    </button>
                  )
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  <button
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40"
                  >
                    ← আগের প্রশ্ন
                  </button>
                  <button
                    disabled={currentIdx === activeQuestions.length - 1}
                    onClick={() => setCurrentIdx((i) => Math.min(activeQuestions.length - 1, i + 1))}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40"
                  >
                    পরের প্রশ্ন →
                  </button>
                </div>

                <button
                  onClick={handleSubmitExam}
                  className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 transition shadow-sm"
                >
                  সাবমিট করুন
                </button>
              </div>
            </div>
          </div>
        )}

        {/* RESULT: Score + Live Leaderboard + Review */}
        {phase === 'result' && (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 p-5 text-center">
                <p className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold">তোমার স্কোর</p>
                <p className="text-3xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-1">
                  {score}/{activeQuestions.length}
                </p>
              </div>
              <div className="rounded-2xl border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/15 p-5 text-center">
                <p className="text-xs text-blue-700 dark:text-blue-300 font-semibold">নির্ভুলতা (Accuracy)</p>
                <p className="text-3xl font-extrabold text-blue-700 dark:text-blue-300 mt-1">{accuracy}%</p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-5 text-center">
                <p className="text-xs text-slate-600 dark:text-slate-400 font-semibold">ট্যাব পরিবর্তন</p>
                <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">{tabWarnings} বার</p>
              </div>
            </div>

            {/* Live Room Leaderboard */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-amber-500" />
                  লাইভ রুম লিডারবোর্ড
                </h3>
                {isHost && (
                  <button
                    onClick={handleStartExam}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    আবার শুরু করুন
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2.5 px-3">Rank</th>
                      <th className="py-2.5 px-3">নাম</th>
                      <th className="py-2.5 px-3 text-right">স্কোর</th>
                      <th className="py-2.5 px-3 text-right">সময়</th>
                      <th className="py-2.5 px-3 text-right">ওয়ার্নিং</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                    {leaderboard.map((row, idx) => (
                      <tr key={row.id} className={row.id === myIdRef.current ? 'bg-blue-50/60 dark:bg-blue-500/15' : ''}>
                        <td className="py-2.5 px-3 font-bold text-blue-700 dark:text-blue-400">#{idx + 1}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100">{row.name}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          {row.score}/{row.total}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-300">{row.timeSec}s</td>
                        <td className="py-2.5 px-3 text-right text-amber-600 dark:text-amber-400">{row.tabWarnings}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Answer Review */}
            <div className="space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">উত্তরপত্র পর্যালোচনা</h3>
              {activeQuestions.map((item, idx) => {
                const chosen = answers[idx]
                const isCorrect = chosen === item.answer
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4"
                  >
                    <div className="flex items-start gap-2">
                      {isCorrect ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                          {idx + 1}. {item.q}
                        </p>
                        <p className="text-xs mt-1 text-slate-600 dark:text-slate-400">
                          সঠিক উত্তর: <strong className="text-emerald-700 dark:text-emerald-400">{item.options[item.answer]}</strong>
                          {chosen !== undefined && chosen !== item.answer && (
                            <>
                              {' '}• তোমার উত্তর:{' '}
                              <strong className="text-rose-600 dark:text-rose-400">{item.options[chosen]}</strong>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
