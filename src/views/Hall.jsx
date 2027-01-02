import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, LogOut, Play, Radio, ShieldAlert, Trophy, Users } from 'lucide-react'
import { QUIZ_BANK } from '../data/bank'
import { SUBJECT_NAMES } from '../data/curriculum'
import { cleanMcqs, grade, pickQuestions, stripKey } from '../core/quiz'
import { db, cloudOn } from '../core/supabase'
import { uid } from '../core/util'
import { useApp } from '../core/store'
import { Btn, Empty, Pill } from '../ui/kit'

const LETTERS = ['ক', 'খ', 'গ', 'ঘ']
const DURATIONS = [1, 3, 5, 10, 15]

function sendNow(channel, event, payload) {
  Promise.resolve(channel.send({ type: 'broadcast', event, payload })).catch(() => {})
}

/**
 * Realtime room — presence + three broadcast events (start_exam / submit_score /
 * exam_result). On every presence JOIN the host re-sends the running exam so
 * late joiners start too; receivers dedupe by examId.
 */
function useRoomChannel({ roomCode, myId, profile, getRebroadcast, onPresence, onStartExam, onScore, onExamResult }) {
  const channelRef = useRef(null)
  const profileRef = useRef(profile)
  profileRef.current = profile
  const cbRef = useRef({})
  cbRef.current = { getRebroadcast, onPresence, onStartExam, onScore, onExamResult }

  useEffect(() => {
    if (!roomCode) return undefined
    if (!db) {
      cbRef.current.onPresence?.([{ id: myId, name: profileRef.current.name, isHost: profileRef.current.isHost }])
      return undefined
    }
    const ch = db.channel(`hsc-live-room-${roomCode}`, { config: { presence: { key: myId } } })
    ch
      .on('presence', { event: 'sync' }, () => {
        try {
          const list = Object.values(ch.presenceState()).flat().map((p) => ({ id: p.id, name: p.name, isHost: p.isHost }))
          cbRef.current.onPresence?.(list)
        } catch { /* ignore */ }
      })
      .on('presence', { event: 'join' }, () => {
        try {
          const payload = cbRef.current.getRebroadcast?.()
          if (payload) sendNow(ch, 'start_exam', payload)
        } catch { /* ignore */ }
      })
      .on('broadcast', { event: 'start_exam' }, ({ payload }) => cbRef.current.onStartExam?.(payload))
      .on('broadcast', { event: 'submit_score' }, ({ payload }) => cbRef.current.onScore?.(payload))
      .on('broadcast', { event: 'exam_result' }, ({ payload }) => cbRef.current.onExamResult?.(payload))
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          try {
            ch.track({ id: myId, name: profileRef.current.name, isHost: profileRef.current.isHost })
          } catch { /* ignore */ }
        }
      })
    channelRef.current = ch
    return () => {
      try {
        db.removeChannel(ch)
      } catch { /* ignore */ }
      channelRef.current = null
    }
  }, [roomCode, myId])

  // keep presence fresh when the name/host flag changes mid-room
  useEffect(() => {
    const ch = channelRef.current
    if (!ch) return
    try {
      ch.track({ id: myId, name: profile.name, isHost: profile.isHost })
    } catch { /* ignore */ }
  }, [myId, profile.name, profile.isHost])

  const send = (event, payload) => {
    const ch = channelRef.current
    if (ch) sendNow(ch, event, payload)
  }
  return { send }
}

export default function Hall() {
  const { state, commands } = useApp()

  // identity — exam name is per-account cloud-synced
  const studentName = state.locker.examName
  const setStudentName = (v) => commands.setExamName(v)
  const displayName = studentName.trim() || 'HSC শিক্ষার্থী'
  const myIdRef = useRef(uid('u'))

  // room setup
  const [codeInput, setCodeInput] = useState('')
  const [subject, setSubject] = useState(SUBJECT_NAMES[0])
  const [count, setCount] = useState(5)
  const [durationMin, setDurationMin] = useState(5)

  // phase: idle | lobby | exam | result
  const [phase, setPhase] = useState('idle')
  const [room, setRoom] = useState(null)
  const [isHost, setIsHost] = useState(false)
  const [copied, setCopied] = useState(false)

  const pool = useMemo(() => {
    const all = QUIZ_BANK.concat(cleanMcqs(state.locker.mcqs))
    return subject ? all.filter((q) => q.subject === subject) : all
  }, [subject, state.locker.mcqs])

  // exam state (ephemeral on purpose — never in the global store)
  const [questions, setQuestions] = useState([])
  const [picks, setPicks] = useState({})
  const [idx, setIdx] = useState(0)
  const [left, setLeft] = useState(durationMin * 60)
  const [warnings, setWarnings] = useState(0)
  const [board, setBoard] = useState([])
  const [participants, setParticipants] = useState([])

  const qRef = useRef(questions)
  qRef.current = questions
  const boardRef = useRef(board)
  boardRef.current = board
  const phaseRef = useRef(phase)
  phaseRef.current = phase
  const hostRef = useRef(isHost)
  hostRef.current = isHost
  const startedAtRef = useRef(null)
  const lastPayloadRef = useRef(null)
  const myExamIdRef = useRef(null)
  const submittedRef = useRef(false)

  const { send } = useRoomChannel({
    roomCode: room,
    myId: myIdRef.current,
    profile: { name: displayName, isHost },
    getRebroadcast: () => (hostRef.current && phaseRef.current === 'exam' ? lastPayloadRef.current : null),
    onPresence: (list) => setParticipants(Array.isArray(list) ? list : []),
    onStartExam: (payload) => {
      if (!payload) return
      if (payload.examId && payload.examId === myExamIdRef.current) return // dedupe
      myExamIdRef.current = payload.examId ?? null
      if (payload.durationMin) {
        setDurationMin(payload.durationMin)
        setLeft(payload.durationMin * 60)
      }
      if (payload.subject) setSubject(payload.subject)
      if (Array.isArray(payload.questions) && payload.questions.length) setQuestions(payload.questions)
      setPicks({})
      setIdx(0)
      setWarnings(0)
      submittedRef.current = false
      startedAtRef.current = Date.now()
      setPhase('exam')
    },
    // HOST ONLY: raw answers arrive, host grades against the private key
    onScore: (raw) => {
      if (!hostRef.current || !raw?.id) return
      const entry = {
        id: raw.id,
        name: raw.name || 'শিক্ষার্থী',
        score: grade(raw.answers, qRef.current),
        total: qRef.current.length,
        timeSec: raw.timeSec,
        tabWarnings: raw.tabWarnings,
      }
      const next = [...boardRef.current.filter((r) => r.id !== entry.id), entry].sort(
        (a, b) => (b.score ?? 0) - (a.score ?? 0) || (a.timeSec ?? 0) - (b.timeSec ?? 0)
      )
      boardRef.current = next
      setBoard(next)
      send('exam_result', { examId: myExamIdRef.current, board: next, questions: qRef.current })
    },
    onExamResult: (payload) => {
      if (!payload || !Array.isArray(payload.board)) return
      if (payload.examId && myExamIdRef.current && payload.examId !== myExamIdRef.current) return
      if (Array.isArray(payload.questions) && payload.questions.length) setQuestions(payload.questions)
      boardRef.current = payload.board
      setBoard(payload.board)
    },
  })

  const submitRef = useRef(() => {})

  // deadline clock
  useEffect(() => {
    if (phase !== 'exam') return undefined
    const deadline = (startedAtRef.current ?? Date.now()) + durationMin * 60 * 1000
    const iv = setInterval(() => setLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 500)
    return () => clearInterval(iv)
  }, [phase, durationMin])

  // auto-submit once at zero
  useEffect(() => {
    if (phase === 'exam' && left === 0) submitRef.current()
  }, [phase, left])

  // anti-cheat: tab switch counting
  useEffect(() => {
    if (phase !== 'exam') return undefined
    const onVis = () => {
      if (document.hidden) setWarnings((w) => w + 1)
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [phase])

  // graded board → every client keeps this room's history record
  useEffect(() => {
    if (phase !== 'result' || !room || board.length === 0) return
    commands.saveExamRecord(
      { roomCode: room, subject, date: new Date().toLocaleDateString('bn-BD'), leaderboard: board },
      room
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, room, board])

  const createRoom = () => {
    const code = `HSC-${Math.floor(1000 + Math.random() * 9000)}`
    setIsHost(true)
    setRoom(code)
    setBoard([])
    setParticipants([])
    setPhase('lobby')
  }

  const joinRoom = (e) => {
    e.preventDefault()
    const code = codeInput.trim().toUpperCase()
    if (!code) return
    setIsHost(false)
    setRoom(code)
    setBoard([])
    setParticipants([])
    setPhase('lobby')
  }

  const startExam = () => {
    if (pool.length === 0) return
    const chosen = pickQuestions(pool, Math.min(count, pool.length))
    const examId = Date.now()
    const payload = { durationMin, subject, examId, questions: stripKey(chosen) }
    setQuestions(chosen) // host keeps the key to grade
    setPicks({})
    setIdx(0)
    setWarnings(0)
    setLeft(durationMin * 60)
    submittedRef.current = false
    startedAtRef.current = Date.now()
    setPhase('exam')
    setBoard([])
    boardRef.current = []
    myExamIdRef.current = examId
    lastPayloadRef.current = payload
    send('start_exam', payload)
  }

  const submitExam = () => {
    if (submittedRef.current) return
    submittedRef.current = true
    const timeSec = startedAtRef.current ? Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)) : durationMin * 60
    const pairs = questions.map((q, i) => [q.id, picks[q.id] ?? null])
    if (hostRef.current || !db) {
      const entry = {
        id: myIdRef.current,
        name: displayName,
        score: grade(pairs, questions),
        total: questions.length,
        timeSec,
        tabWarnings: warnings,
      }
      const next = [...boardRef.current.filter((r) => r.id !== entry.id), entry].sort(
        (a, b) => (b.score ?? 0) - (a.score ?? 0) || (a.timeSec ?? 0) - (b.timeSec ?? 0)
      )
      boardRef.current = next
      setBoard(next)
      if (hostRef.current) send('exam_result', { examId: myExamIdRef.current, board: next, questions })
    } else {
      send('submit_score', { id: myIdRef.current, name: displayName, answers: pairs, timeSec, tabWarnings: warnings, examId: myExamIdRef.current })
    }
    setPhase('result')
  }
  submitRef.current = submitExam

  const leaveRoom = () => {
    setRoom(null)
    setPhase('idle')
    setParticipants([])
    setBoard([])
    setQuestions([])
    setPicks({})
    setWarnings(0)
    lastPayloadRef.current = null
    myExamIdRef.current = null
  }

  const copyCode = () => {
    if (!room) return
    try {
      Promise.resolve(navigator.clipboard?.writeText(room)).catch(() => {})
    } catch { /* http clipboard */ }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const myEntry = board.find((r) => r.id === myIdRef.current)
  const awaiting = Boolean(room) && db && !isHost && phase === 'result' && !myEntry
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  const q = questions[idx] || questions[0]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">পরীক্ষা হল</h1>
          <p className="text-xs text-slate-500 dark:text-violet-200/60">
            রুম কোড দিয়ে বন্ধুদের সাথে একই সময়ে একই প্রশ্ন — লাইভ লিডারবোর্ডসহ।
          </p>
        </div>
        {room && (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl bg-violet-100 dark:bg-violet-400/10 px-4 py-2">
              <span className="text-xs font-black text-violet-700 dark:text-violet-300">{room}</span>
              <button onClick={copyCode} aria-label="কোড কপি" className="text-violet-500 hover:text-violet-700">
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <Btn tone="danger" onClick={leaveRoom}>
              <LogOut className="h-4 w-4" /> বেরোও
            </Btn>
          </div>
        )}
      </div>

      {/* IDLE */}
      {phase === 'idle' && (
        <>
          <div className="glass rounded-3xl p-5 sm:p-6">
            <p className="text-xs font-bold text-slate-500 dark:text-violet-200/60 mb-1.5">তোমার নাম (লিডারবোর্ডে দেখাবে)</p>
            <input
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="যেমন: তানভীর / নুসরাত"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-400"
            />
            {!cloudOn && (
              <p className="mt-2 text-xs font-semibold text-amber-500">
                ⚠️ ক্লাউড কনফিগার নেই — এখন শুধু একক প্র্যাকটিস মোডে পরীক্ষা চলবে।
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="glass rounded-3xl p-5 space-y-4">
              <p className="flex items-center gap-2 font-black text-slate-900 dark:text-white">
                <Radio className="h-5 w-5 text-fuchsia-500" /> রুম তৈরি করো (Host)
              </p>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-400"
              >
                <option value="">সব বিষয়</option>
                {SUBJECT_NAMES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="mb-1 text-[11px] font-bold text-slate-500 dark:text-violet-200/60">প্রশ্ন (পুলে {pool.length})</p>
                  <input
                    type="number"
                    min={1}
                    max={pool.length}
                    value={count}
                    onChange={(e) => setCount(Math.max(1, Math.min(pool.length || 1, Number(e.target.value) || 1)))}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-400"
                  />
                </div>
                <div>
                  <p className="mb-1 text-[11px] font-bold text-slate-500 dark:text-violet-200/60">সময়</p>
                  <select
                    value={durationMin}
                    onChange={(e) => setDurationMin(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-400"
                  >
                    {DURATIONS.map((d) => (
                      <option key={d} value={d}>{d} মিনিট</option>
                    ))}
                  </select>
                </div>
              </div>
              <Btn className="w-full" onClick={createRoom} disabled={pool.length === 0}>
                <Play className="h-4 w-4" /> রুম খোলো
              </Btn>
            </div>

            <form onSubmit={joinRoom} className="glass rounded-3xl p-5 flex flex-col justify-between gap-4">
              <p className="flex items-center gap-2 font-black text-slate-900 dark:text-white">
                <Users className="h-5 w-5 text-violet-500" /> বন্ধুর রুমে ঢোকো
              </p>
              <input
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="যেমন: HSC-4821"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm font-bold uppercase tracking-widest outline-none focus:ring-2 focus:ring-violet-400"
              />
              <Btn className="w-full" type="submit" disabled={!codeInput.trim()}>
                ঢুকে পড়ো
              </Btn>
            </form>
          </div>

          {state.locker.examHistory.length > 0 && (
            <div className="glass rounded-3xl p-5">
              <h2 className="mb-3 text-sm font-black text-slate-900 dark:text-white">আগের লাইভ পরীক্ষা</h2>
              <div className="space-y-2">
                {state.locker.examHistory.slice(0, 6).map((h) => (
                  <div key={h.roomCode} className="rounded-2xl border border-slate-200 dark:border-white/10 px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-black text-violet-600 dark:text-violet-300">{h.roomCode}</p>
                      <Pill tone="slate">{h.date}</Pill>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400 dark:text-violet-200/50">
                      {h.subject || 'সব বিষয়'} · {(h.leaderboard || [])[0]?.name} প্রথম ({(h.leaderboard || [])[0]?.score} স্কোর)
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* LOBBY */}
      {phase === 'lobby' && (
        <div className="glass rounded-3xl p-6 text-center">
          <Pill tone="green" className="mb-3">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse live-dot" />
            {db ? 'রিয়েলটাইম সংযুক্ত' : 'লোকাল প্র্যাকটিস মোড'}
          </Pill>
          <p className="text-lg font-black text-slate-900 dark:text-white">
            {isHost ? 'রুম প্রস্তুত!' : 'Host শুরু করার অপেক্ষায়…'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-violet-200/60">
            কোড <b className="text-violet-600 dark:text-violet-300">{room}</b> পাঠাও — একই কোড দিলেই সবাই ঢুকবে।
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {participants.length === 0 && <Empty>কেউ নেই…</Empty>}
            {participants.map((p) => (
              <Pill key={p.id} tone={p.isHost ? 'amber' : 'violet'}>
                {p.name}{p.isHost ? ' 👑' : ''}{p.id === myIdRef.current ? ' (তুমি)' : ''}
              </Pill>
            ))}
          </div>
          {isHost && (
            <Btn className="mt-5" onClick={startExam} disabled={pool.length === 0}>
              <Play className="h-4 w-4" /> পরীক্ষা শুরু ({count} প্রশ্ন · {durationMin} মিনিট)
            </Btn>
          )}
        </div>
      )}

      {/* EXAM */}
      {phase === 'exam' && q && (
        <div className="space-y-4">
          <div className="glass rounded-3xl p-4 flex items-center justify-between gap-3">
            <Pill tone={warnings > 0 ? 'rose' : 'slate'}>
              <ShieldAlert className="h-3.5 w-3.5" /> {warnings} বার ট্যাব
            </Pill>
            <p className={`text-lg font-black tabular-nums ${left <= 30 ? 'text-rose-500 animate-pulse' : 'text-violet-600 dark:text-violet-300'}`}>
              ⏱ {mm}:{ss}
            </p>
            <Btn tone="soft" onClick={submitExam}>জমা দাও</Btn>
          </div>
          <div className="glass rounded-3xl p-5 sm:p-7">
            <p className="text-xs font-bold text-slate-400 dark:text-violet-200/50">
              প্রশ্ন {idx + 1}/{questions.length}
            </p>
            <p className="mt-2 text-lg font-bold leading-relaxed text-slate-900 dark:text-white">{q.q}</p>
            <div className="mt-5 space-y-2.5">
              {q.options.map((opt, i) => {
                const on = picks[q.id] === i
                return (
                  <button
                    key={i}
                    onClick={() => setPicks((p) => ({ ...p, [q.id]: i }))}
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
            <div className="mt-6 flex justify-between gap-3">
              <Btn tone="ghost" onClick={() => setIdx(Math.max(0, idx - 1))} disabled={idx === 0}>আগের</Btn>
              <Btn onClick={() => setIdx(Math.min(questions.length - 1, idx + 1))} disabled={idx === questions.length - 1}>পরের</Btn>
            </div>
          </div>
        </div>
      )}

      {/* RESULT */}
      {phase === 'result' && (
        <div className="glass rounded-3xl p-5 sm:p-6">
          <p className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
            <Trophy className="h-5 w-5 text-amber-500" /> ফলাফল
          </p>
          {awaiting && <Empty>Host গ্রেড করছে… একটু অপেক্ষা করো।</Empty>}
          {!awaiting && board.length === 0 && <Empty>কারো ফল আসেনি।</Empty>}
          <div className="mt-3 space-y-2">
            {board.map((r, i) => (
              <div
                key={r.id}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-2.5 ${
                  i === 0
                    ? 'border-amber-300 bg-amber-50/70 dark:border-amber-400/30 dark:bg-amber-400/10'
                    : r.id === myIdRef.current
                      ? 'border-violet-300 bg-violet-50/70 dark:border-violet-400/30 dark:bg-violet-400/10'
                      : 'border-slate-200 dark:border-white/10'
                }`}
              >
                <span className="w-6 text-center text-sm font-black text-slate-400">{['🥇', '🥈', '🥉'][i] || i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-800 dark:text-violet-100">
                    {r.name}{r.id === myIdRef.current ? ' (তুমি)' : ''}
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-violet-200/50">
                    {Math.round(r.timeSec)} সে · ⚠️ {r.tabWarnings} বার ট্যাব
                  </p>
                </div>
                <span className="text-lg font-black text-violet-600 dark:text-violet-300">
                  {r.score}/{r.total}
                </span>
              </div>
            ))}
          </div>
          {isHost && (
            <Btn tone="soft" className="mt-4" onClick={startExam}>
              <Play className="h-4 w-4" /> নতুন রাউন্ড শুরু
            </Btn>
          )}
        </div>
      )}
    </div>
  )
}
