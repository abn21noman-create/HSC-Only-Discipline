import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react'
import { ROUTINE, ROUTINE_TITLES } from '../data/curriculum'
import { cleanCqs, cleanMcqs } from './quiz'
import * as cloud from './cloud'
import { dayKey, daysBetween, disciplineScore, loadJSON, saveJSON, todayKey, uid } from './util'

const STATE_KEY = 'hsc2028_only_discipline_v1'
const FIRE_KEY = 'hsc2028_streak_info'

// locker field → [localStorage key, cloud kv key]
const LOCKER_KEYS = {
  mcqs: ['hsc2028_custom_mcqs', 'custom_mcqs'],
  cqs: ['hsc2028_custom_cqs', 'custom_cqs'],
  examName: ['hsc2028_exam_name', 'exam_name'],
  examHistory: ['hsc2028_live_exam_history', 'exam_history'],
  mockRuns: ['hsc2028_mock_history', 'mock_history'],
}

const TRACK_RANK = { not_started: 0, in_progress: 1, completed: 2, revision: 3 }

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

function markFire(fire, today) {
  if (fire.last === today) return fire
  if (!fire.last) return { count: 1, last: today }
  const gap = daysBetween(fire.last, today)
  if (gap === 1) return { count: fire.count + 1, last: today }
  if (gap > 1) return { count: 1, last: today }
  return fire
}

function sanitizeTasks(list, today) {
  const raw = Array.isArray(list) ? list : []
  return raw
    .filter((t) => t && typeof t.title === 'string' && t.title.trim())
    .map((t) => ({
      id: typeof t.id === 'string' && t.id ? t.id : uid('t'),
      title: t.title,
      subject: typeof t.subject === 'string' ? t.subject : '',
      minutes: Number(t.minutes) > 0 ? Number(t.minutes) : 45,
      done: Boolean(t.done),
      day: typeof t.day === 'string' && t.day ? t.day : today,
      late: Boolean(t.late) || (!t.done && typeof t.day === 'string' && t.day < today),
    }))
}

/** Cloud stays; local extras (by title|done|day) get pushed up. */
function mergeStudy(cloudTasks, localTasks) {
  const keyOf = (t) => `${t.title}|${t.done ? 1 : 0}|${t.day || ''}`
  const merged = [...cloudTasks]
  const seen = new Set(merged.map(keyOf))
  const localOnly = []
  for (const t of localTasks) {
    const k = keyOf(t)
    if (seen.has(k)) continue
    seen.add(k)
    merged.push(t)
    localOnly.push(t)
  }
  return { merged, localOnly }
}

const unionById = (localList, cloudList) => {
  const seen = new Set(localList.map((x) => x?.id))
  return [...localList, ...(cloudList || []).filter((x) => x?.id && !seen.has(x.id))]
}

// ---------------------------------------------------------------------------
// Initial state — reads the SAME localStorage keys as every previous version,
// so a returning student's on-device data flows straight into the new app.
// ---------------------------------------------------------------------------

function initial() {
  const saved = loadJSON(STATE_KEY, null)
  const today = todayKey()
  const fireRaw = loadJSON(FIRE_KEY, null)
  const fire =
    fireRaw && typeof fireRaw === 'object'
      ? { count: Number(fireRaw.count) || 0, last: fireRaw.lastDate || null }
      : { count: Number(saved?.streak) || 0, last: null }

  const rawTasks = Array.isArray(saved?.tasks)
    ? saved.tasks.map((t) => ({
        ...t,
        minutes: t.minutes ?? t.durationMin,
        done: t.done ?? t.completed,
        day: t.day ?? t.taskDate,
        late: t.late ?? t.missed,
      }))
    : []

  const historyRaw = loadJSON('hsc2028_live_exam_history', [])
  const mockRaw = loadJSON('hsc2028_mock_history', [])

  return {
    me: null,
    study: sanitizeTasks(rawTasks, today),
    track:
      saved?.syllabusProgress && typeof saved.syllabusProgress === 'object'
        ? saved.syllabusProgress
        : {},
    focus: Array.isArray(saved?.sessions) ? saved.sessions : [],
    pledge: {
      rules: Array.isArray(saved?.checkedRules) ? saved.checkedRules : [],
      signed: Boolean(saved?.pledgeSigned),
      note: typeof saved?.reflection === 'string' ? saved.reflection : '',
    },
    fire,
    locker: {
      mcqs: cleanMcqs(loadJSON('hsc2028_custom_mcqs', [])),
      cqs: cleanCqs(loadJSON('hsc2028_custom_cqs', [])),
      examName: String(loadJSON('hsc2028_exam_name', '') || ''),
      examHistory: Array.isArray(historyRaw)
        ? historyRaw.filter((h) => h && typeof h === 'object')
        : [],
      mockRuns: Array.isArray(mockRaw)
        ? mockRaw.filter((m) => m && typeof m === 'object' && typeof m.id === 'string')
        : [],
    },
  }
}

// ---------------------------------------------------------------------------
// Pure reducer — ZERO side effects
// ---------------------------------------------------------------------------

function reduce(state, action) {
  const { type } = action
  switch (type) {
    case 'me/set':
      return { ...state, me: action.me }
    case 'hydrate':
      return { ...state, ...action.patch }
    case 'study/add':
      return { ...state, study: [action.task, ...state.study] }
    case 'study/id-swap':
      return {
        ...state,
        study: state.study.map((t) => (t.id === action.tempId ? { ...t, id: action.id } : t)),
      }
    case 'study/toggle':
      return {
        ...state,
        study: state.study.map((t) => (t.id === action.id ? { ...t, done: action.done } : t)),
      }
    case 'study/remove':
      return { ...state, study: state.study.filter((t) => t.id !== action.id) }
    case 'study/replace':
      return { ...state, study: action.tasks }
    case 'track/set':
      return { ...state, track: { ...state.track, [action.chapterId]: action.status } }
    case 'focus/add':
      return { ...state, focus: [...state.focus, action.session] }
    case 'pledge/patch':
      return { ...state, pledge: { ...state.pledge, ...action.patch } }
    case 'fire/mark':
      return { ...state, fire: markFire(state.fire, todayKey()) }
    case 'locker/patch':
      return { ...state, locker: { ...state.locker, ...action.patch } }
    default:
      return state
  }
}

// ---------------------------------------------------------------------------
// Provider — commands are the single mutation path (state + persist + cloud)
// ---------------------------------------------------------------------------

const Ctx = createContext(null)

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reduce, null, initial)
  const ref = useRef(state)
  useEffect(() => {
    ref.current = state
  })

  // --- persistence (same keys as every previous version) ---
  useEffect(() => {
    saveJSON(STATE_KEY, {
      tasks: state.study,
      syllabusProgress: state.track,
      sessions: state.focus,
      checkedRules: state.pledge.rules,
      pledgeSigned: state.pledge.signed,
      reflection: state.pledge.note,
      streak: state.fire.count,
    })
  }, [state.study, state.track, state.focus, state.pledge, state.fire])

  useEffect(() => {
    const L = state.locker
    saveJSON(LOCKER_KEYS.mcqs[0], L.mcqs)
    saveJSON(LOCKER_KEYS.cqs[0], L.cqs)
    saveJSON(LOCKER_KEYS.examName[0], L.examName)
    saveJSON(LOCKER_KEYS.examHistory[0], L.examHistory)
    saveJSON(LOCKER_KEYS.mockRuns[0], L.mockRuns)
  }, [state.locker])

  useEffect(() => {
    saveJSON(FIRE_KEY, { count: state.fire.count, lastDate: state.fire.last })
  }, [state.fire])

  useEffect(() => {
    dispatch({ type: 'fire/mark' })
  }, [])

  // fire → cloud whenever it truly changes (same-day marks keep identity)
  useEffect(() => {
    const me = ref.current.me
    if (me) cloud.putKv(me, 'streak', { count: state.fire.count, last: state.fire.last })
  }, [state.fire])

  // --- locker persistence + per-field cloud push ---
  const patchLocker = (patch) => {
    dispatch({ type: 'locker/patch', patch })
    const me = ref.current.me
    Object.entries(patch).forEach(([field, value]) => {
      const keys = LOCKER_KEYS[field]
      if (keys) cloud.putKv(me, keys[1], value)
    })
  }

  // --- leaderboard presence (debounced) ---
  useEffect(() => {
    const me = state.me
    if (!me) return undefined
    const timer = setTimeout(() => {
      const s = ref.current
      const done = s.study.filter((t) => t.done).length
      const taskPct = s.study.length ? Math.round((done / s.study.length) * 100) : 0
      cloud.pushBoard(me, {
        name: me.user_metadata?.full_name || (me.email ? me.email.split('@')[0] : '') || 'HSC 2028 শিক্ষার্থী',
        score: disciplineScore({
          taskPct,
          rulesDone: s.pledge.rules.length,
          signed: s.pledge.signed,
        }),
        streak: s.fire.count,
        focusMin: s.focus.reduce((acc, x) => acc + (Number(x.minutes) || 0), 0),
        chapters: Object.values(s.track || {}).filter(
          (st) => st === 'completed' || st === 'revision'
        ).length,
      })
    }, 1500)
    return () => clearTimeout(timer)
  }, [state.me, state.study, state.pledge, state.fire, state.focus, state.track])

  // --- hydration: true merge, offline work pushed up ---
  useEffect(() => {
    const me = state.me
    if (!me) return undefined
    let alive = true
    ;(async () => {
      const [snap, kv] = await Promise.all([cloud.pullAll(me), cloud.pullKv(me)])
      if (!alive) return
      const patch = {}
      const today = todayKey()
      const s = ref.current

      // study
      if (snap && Array.isArray(snap.tasks)) {
        const cloudTasks = sanitizeTasks(
          snap.tasks.map((t) => ({ ...t, late: t.late || (!t.done && t.day && t.day < today) })),
          today
        )
        const { merged, localOnly } = mergeStudy(cloudTasks, s.study)
        const syncedLocal = await Promise.all(
          localOnly.map(async (t) => {
            const row = await cloud.pushTask(me, t)
            return row?.id ? { ...t, id: row.id } : t
          })
        )
        if (!alive) return
        // keep the synced copies (cloud ids); drop the temp-id originals
        const localIds = new Set(localOnly.map((t) => t.id))
        patch.study = [...syncedLocal, ...merged.filter((t) => !localIds.has(t.id))]
      }

      // syllabus
      if (snap && snap.chapters && Object.keys(snap.chapters).length > 0) {
        const merged = { ...s.track }
        Object.entries(snap.chapters).forEach(([ch, st]) => {
          if ((TRACK_RANK[st] ?? 0) > (TRACK_RANK[merged[ch]] ?? -1)) merged[ch] = st
        })
        patch.track = merged
        Object.entries(s.track).forEach(([ch, st]) => {
          if ((TRACK_RANK[st] ?? 0) > (TRACK_RANK[snap.chapters[ch]] ?? -1)) cloud.putChapter(me, ch, st)
        })
      } else if (s.track && Object.keys(s.track).length > 0) {
        Object.entries(s.track).forEach(([ch, st]) => {
          if (st && st !== 'not_started') cloud.putChapter(me, ch, st)
        })
      }

      // focus sessions
      if (snap && Array.isArray(snap.sessions) && snap.sessions.length > 0) {
        const keyOf = (x) => `${x.subject}|${x.minutes}|${x.at}`
        const merged = [...s.focus]
        snap.sessions.forEach((x) => {
          if (!merged.some((m) => keyOf(m) === keyOf(x))) merged.push(x)
        })
        patch.focus = merged
        const cloudKeys = new Set(snap.sessions.map(keyOf))
        merged.filter((x) => !cloudKeys.has(keyOf(x))).forEach((x) => cloud.putSession(me, x))
      }

      // pledge
      if (snap && snap.pledge) {
        const merged = {
          signed: s.pledge.signed || Boolean(snap.pledge.signed),
          rules: Array.from(new Set([...s.pledge.rules, ...(snap.pledge.rules || [])])),
          note: (s.pledge.note || '').trim() ? s.pledge.note : snap.pledge.note || '',
        }
        patch.pledge = merged
        cloud.putPledge(me, merged)
      }

      // locker (kv)
      if (kv && typeof kv === 'object') {
        const bank = s.locker
        const bankPatch = {}
        if (Array.isArray(kv.custom_mcqs)) {
          const merged = unionById(bank.mcqs, cleanMcqs(kv.custom_mcqs))
          bankPatch.mcqs = merged
          cloud.putKv(me, 'custom_mcqs', merged)
        }
        if (Array.isArray(kv.custom_cqs)) {
          const merged = unionById(bank.cqs, cleanCqs(kv.custom_cqs))
          bankPatch.cqs = merged
          cloud.putKv(me, 'custom_cqs', merged)
        }
        if (Array.isArray(kv.exam_history)) {
          const seen = new Set(bank.examHistory.map((x) => x?.roomCode))
          const merged = [...bank.examHistory, ...kv.exam_history.filter((x) => x?.roomCode && !seen.has(x.roomCode))].slice(0, 10)
          bankPatch.examHistory = merged
          cloud.putKv(me, 'exam_history', merged)
        }
        if (Array.isArray(kv.mock_history)) {
          const merged = unionById(bank.mockRuns, kv.mock_history).slice(0, 50)
          bankPatch.mockRuns = merged
          cloud.putKv(me, 'mock_history', merged)
        }
        if (typeof kv.exam_name === 'string' && !bank.examName.trim()) bankPatch.examName = kv.exam_name
        if (kv.streak && typeof kv.streak === 'object') {
          const local = s.fire
          const far = kv.streak
          let winner = local
          if (far.last && (!local.last || far.last > local.last)) winner = far
          else if (far.last === local.last && (Number(far.count) || 0) > (local.count || 0)) winner = far
          const normalized =
            winner === local ? local : { count: Number(winner.count) || 0, last: winner.last || null }
          if (normalized !== local) patch.fire = normalized
          cloud.putKv(me, 'streak', { count: normalized.count, last: normalized.last })
        }
        if (Object.keys(bankPatch).length > 0) patch.locker = { ...bank, ...bankPatch }
      }

      dispatch({ type: 'hydrate', patch })
    })()
    return () => {
      alive = false
    }
  }, [state.me])

  // ------------------------------------------------------------------
  // Commands — the single mutation path
  // ------------------------------------------------------------------
  const commands = useMemo(() => {
    const me = () => ref.current.me
    let loadingRoutine = false
    const pushPledge = () => {
      const p = ref.current.pledge
      cloud.putPledge(me(), p)
    }

    let noteTimer = null

    return {
      setMe: (me) => dispatch({ type: 'me/set', me }),

      addStudy: ({ title, subject, minutes = 45 }) => {
        const clean = String(title || '').trim()
        if (!clean) return
        const task = {
          id: uid('t'),
          title: clean,
          subject,
          minutes,
          done: false,
          day: todayKey(),
          late: false,
        }
        dispatch({ type: 'study/add', task })
        cloud.pushTask(me(), task).then((row) => {
          if (row?.id) dispatch({ type: 'study/id-swap', tempId: task.id, id: row.id })
        })
      },

      toggleStudy: (id, done) => {
        dispatch({ type: 'study/toggle', id, done })
        if (done) dispatch({ type: 'fire/mark' })
        cloud.setTaskState(me(), id, done)
      },

      removeStudy: (id) => {
        dispatch({ type: 'study/remove', id })
        cloud.removeTask(me(), id)
      },

      /** Load the fixed daily routine (sync-first, dupe-proof). */
      loadRoutine: async () => {
        if (loadingRoutine) return
        loadingRoutine = true
        try {
          const today = todayKey()
          const items = ROUTINE.map((r) => ({
            id: uid('r'),
            title: r.title,
            subject: r.subject,
            minutes: r.minutes,
            done: false,
            day: today,
            late: false,
          }))
          const synced = await Promise.all(
            items.map(async (t) => {
              const row = await cloud.pushTask(me(), t)
              return row?.id ? { ...t, id: row.id } : t
            })
          )
          const carry = ref.current.study.filter(
            (t) => t && !t.done && !ROUTINE_TITLES.has(t.title)
          )
          dispatch({ type: 'study/replace', tasks: [...carry, ...synced] })
        } finally {
          loadingRoutine = false
        }
      },

      setTrack: (chapterId, status) => {
        dispatch({ type: 'track/set', chapterId, status })
        if (status === 'completed' || status === 'revision') dispatch({ type: 'fire/mark' })
        cloud.putChapter(me(), chapterId, status)
      },

      logFocus: (session) => {
        const full = { ...session, id: uid('s'), at: session.at || new Date().toISOString() }
        dispatch({ type: 'focus/add', session: full })
        dispatch({ type: 'fire/mark' })
        cloud.putSession(me(), full)
      },

      toggleRule: (ruleId) => {
        const rules = ref.current.pledge.rules.includes(ruleId)
          ? ref.current.pledge.rules.filter((id) => id !== ruleId)
          : [...ref.current.pledge.rules, ruleId]
        dispatch({ type: 'pledge/patch', patch: { rules } })
        dispatch({ type: 'fire/mark' })
        pushPledge()
      },

      signPledge: () => {
        dispatch({ type: 'pledge/patch', patch: { signed: true } })
        dispatch({ type: 'fire/mark' })
        pushPledge()
      },

      setNote: (note) => {
        dispatch({ type: 'pledge/patch', patch: { note } })
        clearTimeout(noteTimer)
        noteTimer = setTimeout(pushPledge, 800)
      },

      patchLocker,

      setExamName: (name) => patchLocker({ examName: String(name ?? '') }),

      /** Host finished a room exam → upsert that room's record. */
      saveExamRecord: (record, roomCode) => {
        const hist = ref.current.locker.examHistory
        const next = [record, ...hist.filter((h) => h && h.roomCode !== roomCode)].slice(0, 10)
        patchLocker({ examHistory: next })
      },

      /** Solo mock test finished → newest-first, capped at 50. */
      saveMockRun: (run) => {
        const runs = ref.current.locker.mockRuns
        const next = [{ ...run }, ...runs.filter((r) => r.id !== run.id)].slice(0, 50)
        patchLocker({ mockRuns: next })
      },
    }
  }, [])

  const value = useMemo(() => ({ state, commands }), [state, commands])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}
