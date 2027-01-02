import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, DoorOpen, LogOut, Play, Radio, ShieldAlert, Trophy, Users } from 'lucide-react'
import { QUIZ_BANK } from '../data/bank'
import { SUBJECT_NAMES } from '../data/curriculum'
import { cleanMcqs, grade, pickQuestions, stripKey } from '../core/quiz'
import { db, cloudOn } from '../core/supabase'
import { bn, uid } from '../core/util'
import { useApp } from '../core/store'
import { Btn, Empty, PageHeader, Pill } from '../ui/kit'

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
    <div className="space-y-6">
      <PageHeader
        eyebrow="লাইভ"
        title="পরীক্ষা হল"
        sub="রুম কোড দিয়ে বন্ধুদের সাথে একই সময়ে একই প্রশ্ন — লাইভ লিডারবোর্ডসহ।"
        right={
          room && (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-2)] px-3 py-1.5">
                <span className="num text-sm font-extrabold text-[color:var(--accent-strong)]">{room}</span>
                <button onClick={copyCode} aria-label="কোড কপি" className="text-[color:var(--muted)] hover:text-[color:var(--accent)]">
                  {copied ? <Check className="h-4 w-4" style={{ color: 'var(--ok)' }} /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              <Btn tone="danger" size="sm" onClick={leaveRoom}>
                <LogOut className="h-3.5 w-3.5" /> বেরোও
              </Btn>
            </div>
          )
        }
      />

      {/* IDLE */}
      {phase === 'idle' && (
        <>
          <section className="card p-5">
            <p className="eyebrow mb-1.5">তোমার নাম (লিডারবোর্ডে দেখাবে)</p>
            <input
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="যেমন: তানভীর / নুসরাত"
              className="input"
            />
            {!cloudOn && (
              <p className="mt-2 text-xs font-bold text-[color:var(--warn)]">
                ⚠️ ক্লাউড কনফিগার নেই — এখন শুধু একক প্র্যাকটিস মোডে পরীক্ষা চলবে।
              </p>
            )}
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <section className="card space-y-4 p-5">
              <p className="flex items-center gap-2 text-[15px] font-extrabold">
                <Radio className="h-4 w-4 text-[color:var(--accent)]" /> রুম তৈরি করো (Host)
              </p>
              <select value={subject} onChange={(e) => setSubject(e.target.value)} className="input">
                <option value="">সব বিষয়</option>
                {SUBJECT_NAMES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="eyebrow mb-1.5">প্রশ্ন <span className="num">(পুলে {bn(pool.length)})</span></p>
                  <input
                    type="number"
                    min={1}
                    max={pool.length}
                    value={count}
                    onChange={(e) => setCount(Math.max(1, Math.min(pool.length || 1, Number(e.target.value) || 1)))}
                    className="input"
                  />
                </div>
                <div>
                  <p className="eyebrow mb-1.5">সময়</p>
                  <select value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value))} className="input">
                    {DURATIONS.map((d) => (
                      <option key={d} value={d}>{bn(d)} মিনিট</option>
                    ))}
                  </select>
                </div>
              </div>
              <Btn className="w-full" onClick={createRoom} disabled={pool.length === 0}>
                <Play className="h-4 w-4" /> রুম খোলো
              </Btn>
            </section>

            <form onSubmit={joinRoom} className="card flex flex-col justify-between gap-4 p-5">
              <p className="flex items-center gap-2 text-[15px] font-extrabold">
                <Users className="h-4 w-4 text-[color:var(--accent)]" /> বন্ধুর রুমে ঢোকো
              </p>
              <input
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="যেমন: HSC-4821"
                className="input num font-extrabold uppercase tracking-[0.2em]"
              />
              <Btn type="submit" className="w-full" disabled={!codeInput.trim()}>
                <DoorOpen className="h-4 w-4" /> ঢুকে পড়ো
              </Btn>
            </form>
          </div>

          {state.locker.examHistory.length > 0 && (
            <section className="card p-5">
              <h2 className="mb-3 text-[15px] font-extrabold">আগের লাইভ পরীক্ষা</h2>
              <div className="space-y-2">
                {state.locker.examHistory.slice(0, 6).map((h) => (
                  <div key={h.roomCode} className="row-item flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="num text-sm font-extrabold text-[color:var(--accent-strong)]">{h.roomCode}</p>
                      <p className="mt-0.5 truncate text-[11px] text-[color:var(--muted)]">
                        {h.subject || 'সব বিষয়'} · {(h.leaderboard || [])[0]?.name} প্রথম ({bn(Number((h.leaderboard || [])[0]?.score) || 0)} স্কোর)
                      </p>
                    </div>
                    <Pill tone="slate">{h.date}</Pill>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* LOBBY */}
      {phase === 'lobby' && (
        <section className="card p-6 text-center">
          <div className="mb-4 flex justify-center">
            <Pill tone={db ? 'green' : 'slate'}>
              <span className={`h-1.5 w-1.5 rounded-full ${db ? 'bg-[color:var(--ok)] live-dot' : 'bg-[color:var(--muted)]'}`} />
              {db ? 'রিয়েলটাইম সংযুক্ত' : 'লোকাল প্র্যাকটিস মোড'}
            </Pill>
          </div>
          <p className="text-lg font-extrabold">{isHost ? 'রুম প্রস্তুত!' : 'Host শুরু করার অপেক্ষায়…'}</p>
          <p className="mt-1 text-xs text-[color:var(--muted)]">
            কোড <b className="num text-[color:var(--accent-strong)]">{room}</b> পাঠাও — একই কোড দিলেই সবাই ঢুকবে।
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {participants.length === 0 && <p className="text-xs text-[color:var(--muted)]">কেউ নেই…</p>}
            {participants.map((p) => (
              <Pill key={p.id} tone={p.isHost ? 'amber' : 'accent'}>
                {p.name}{p.isHost ? ' 👑' : ''}{p.id === myIdRef.current ? ' (তুমি)' : ''}
              </Pill>
            ))}
          </div>
          {isHost && (
            <Btn className="mt-6" onClick={startExam} disabled={pool.length === 0}>
              <Play className="h-4 w-4" /> পরীক্ষা শুরু ({bn(count)} প্রশ্ন · {bn(durationMin)} মিনিট)
            </Btn>
          )}
        </section>
      )}

      {/* EXAM */}
      {phase === 'exam' && q && (
        <div className="space-y-4">
          <div className="card flex items-center justify-between gap-3 px-4 py-3">
            <Pill tone={warnings > 0 ? 'rose' : 'slate'}>
              <ShieldAlert className="h-3 w-3" /> {bn(warnings)} বার ট্যাব
            </Pill>
            <p className="num text-lg font-extrabold" style={{ color: left <= 30 ? 'var(--bad)' : 'var(--accent-strong)' }}>
              ⏱ {bn(mm)}:{bn(ss)}
            </p>
            <Btn tone="soft" size="sm" onClick={submitExam}>জমা দাও</Btn>
          </div>
          <div className="card p-5 sm:p-7">
            <p className="num text-xs font-bold text-[color:var(--muted)]">প্রশ্ন {bn(idx + 1)}/{bn(questions.length)}</p>
            <p className="mt-2 text-[17px] font-bold leading-relaxed">{q.q}</p>
            <div className="mt-5 space-y-2.5">
              {q.options.map((opt, i) => {
                const on = picks[q.id] === i
                return (
                  <button
                    key={i}
                    onClick={() => setPicks((p) => ({ ...p, [q.id]: i }))}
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
            <div className="mt-6 flex justify-between gap-3">
              <Btn tone="ghost" size="sm" onClick={() => setIdx(Math.max(0, idx - 1))} disabled={idx === 0}>আগের</Btn>
              <Btn size="sm" onClick={() => setIdx(Math.min(questions.length - 1, idx + 1))} disabled={idx === questions.length - 1}>পরের</Btn>
            </div>
          </div>
        </div>
      )}

      {/* RESULT */}
      {phase === 'result' && (
        <section className="card p-5">
          <p className="flex items-center gap-2 text-[15px] font-extrabold">
            <Trophy className="h-4 w-4 text-[color:var(--warn)]" /> ফলাফল
          </p>
          {awaiting && <Empty title="Host গ্রেড করছে…" hint="একটু অপেক্ষা করো — বোর্ড প্রকাশ হলেই এখানে দেখা যাবে।" />}
          {!awaiting && board.length === 0 && <Empty title="কারো ফল আসেনি।" />}
          <div className="mt-3 space-y-2">
            {board.map((r, i) => (
              <div
                key={r.id}
                className="row-item flex items-center gap-3 px-4 py-2.5"
                style={
                  i === 0
                    ? { borderColor: 'color-mix(in srgb, var(--warn) 40%, var(--border))', background: 'var(--warn-soft)' }
                    : r.id === myIdRef.current
                      ? { borderColor: 'color-mix(in srgb, var(--accent) 40%, var(--border))', background: 'var(--accent-soft)' }
                      : {}
                }
              >
                <span className="w-6 text-center text-sm font-extrabold">{['🥇', '🥈', '🥉'][i] || <span className="num text-[color:var(--muted)]">{bn(i + 1)}</span>}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{r.name}{r.id === myIdRef.current ? ' (তুমি)' : ''}</p>
                  <p className="num text-[11px] text-[color:var(--muted)]">{bn(Math.round(r.timeSec))} সে · ⚠️ {bn(r.tabWarnings)} বার ট্যাব</p>
                </div>
                <span className="num text-lg font-extrabold text-[color:var(--accent-strong)]">{bn(r.score)}/{bn(r.total)}</span>
              </div>
            ))}
          </div>
          {isHost && (
            <Btn tone="soft" className="mt-4" onClick={startExam}>
              <Play className="h-4 w-4" /> নতুন রাউন্ড শুরু
            </Btn>
          )}
        </section>
      )}
    </div>
  )
}
