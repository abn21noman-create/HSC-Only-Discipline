import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react'
import { FINAL_DAILY_ROUTINE } from '../data/syllabus'
import { diffDays, todayKey } from '../lib/date'
import { uid } from '../lib/id'
import { loadJSON, saveJSON } from '../lib/storage'
import * as sync from '../lib/sync'
import { dedupeRoutineCopies, mergeTaskLists, normalizeTasks, ROUTINE_TITLES } from '../lib/tasks'

const STATE_KEY = 'hsc2028_only_discipline_v1'
const STREAK_KEY = 'hsc2028_streak_info'

// ---------------------------------------------------------------------------
// Pure state helpers
// ---------------------------------------------------------------------------

function markStreak(streak, today) {
  if (streak.lastDate === today) return streak
  if (!streak.lastDate) return { count: 1, lastDate: today }
  const gap = diffDays(streak.lastDate, today)
  if (gap === 1) return { count: streak.count + 1, lastDate: today }
  if (gap > 1) return { count: 1, lastDate: today }
  return streak
}

function initialState() {
  const saved = loadJSON(STATE_KEY, null)
  const today = todayKey()
  const streak = loadJSON(STREAK_KEY, null) || { count: saved?.streak ?? 0, lastDate: null }
  return {
    tasks: normalizeTasks(saved?.tasks, today),
    syllabusProgress:
      saved?.syllabusProgress && typeof saved.syllabusProgress === 'object'
        ? saved.syllabusProgress
        : {},
    sessions: Array.isArray(saved?.sessions) ? saved.sessions : [],
    commitment: {
      checkedRules: Array.isArray(saved?.checkedRules) ? saved.checkedRules : [],
      pledgeSigned: Boolean(saved?.pledgeSigned),
      reflection: typeof saved?.reflection === 'string' ? saved.reflection : '',
    },
    streak,
    user: null,
  }
}

// ---------------------------------------------------------------------------
// Pure reducer — ZERO side effects (StrictMode can never double-fire anything)
// ---------------------------------------------------------------------------

function reducer(state, action) {
  switch (action.type) {
    case 'USER_SET':
      return { ...state, user: action.user }

    case 'HYDRATE':
      return { ...state, ...action.patch }

    case 'TASK_ADD':
      return { ...state, tasks: [action.task, ...state.tasks] }

    case 'TASK_ID_SWAP':
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.tempId ? { ...t, id: action.id } : t)),
      }

    case 'TASK_TOGGLE':
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, completed: action.completed } : t)),
      }

    case 'TASK_DELETE':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) }

    case 'TASKS_REPLACE':
      return { ...state, tasks: action.tasks }

    case 'CHAPTER_SET':
      return {
        ...state,
        syllabusProgress: { ...state.syllabusProgress, [action.chapterId]: action.status },
      }

    case 'SESSION_ADD':
      return { ...state, sessions: [...state.sessions, action.session] }

    case 'COMMITMENT_PATCH':
      return { ...state, commitment: { ...state.commitment, ...action.patch } }

    case 'STREAK_MARK':
      return { ...state, streak: markStreak(state.streak, todayKey()) }

    default:
      return state
  }
}

// ---------------------------------------------------------------------------
// Provider — commands are the SINGLE mutation path (dispatch + sync + streak)
// ---------------------------------------------------------------------------

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, initialState)
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  })

  // Persist to localStorage (same keys as before — old data stays valid)
  useEffect(() => {
    saveJSON(STATE_KEY, {
      tasks: state.tasks,
      syllabusProgress: state.syllabusProgress,
      sessions: state.sessions,
      checkedRules: state.commitment.checkedRules,
      pledgeSigned: state.commitment.pledgeSigned,
      reflection: state.commitment.reflection,
      streak: state.streak.count,
    })
  }, [state])

  useEffect(() => {
    saveJSON(STREAK_KEY, state.streak)
  }, [state.streak])

  // Streak check on mount (yesterday → +1, older → reset)
  useEffect(() => {
    dispatch({ type: 'STREAK_MARK' })
  }, [])

  // Debounced reflection sync
  const reflectionTimerRef = useRef(null)
  useEffect(() => () => clearTimeout(reflectionTimerRef.current), [])

  // Routine load guard (double-click protection)
  const routineLoadingRef = useRef(false)

  const commands = useMemo(() => {
    const user = () => stateRef.current.user

    const pushCommitment = () => {
      const c = stateRef.current.commitment
      sync.saveCommitment(user(), {
        pledgeSigned: c.pledgeSigned,
        checkedRules: c.checkedRules,
        reflection: c.reflection,
      })
    }

    return {
      setUser: (user) => dispatch({ type: 'USER_SET', user }),

      addTask: ({ title, subject, durationMin = 45 }) => {
        const clean = String(title || '').trim()
        if (!clean) return
        const task = {
          id: uid('t'),
          title: clean,
          subject,
          durationMin,
          completed: false,
          taskDate: todayKey(),
          missed: false,
        }
        dispatch({ type: 'TASK_ADD', task })
        sync.addTask(user(), task).then((row) => {
          if (row?.id) dispatch({ type: 'TASK_ID_SWAP', tempId: task.id, id: row.id })
        })
      },

      toggleTask: (id, completed) => {
        dispatch({ type: 'TASK_TOGGLE', id, completed })
        if (completed) dispatch({ type: 'STREAK_MARK' })
        sync.toggleTask(user(), id, completed)
      },

      deleteTask: (id) => {
        dispatch({ type: 'TASK_DELETE', id })
        sync.deleteTask(user(), id)
      },

      /** Load the fixed routine into Today's Study (sync-first, dupes-proof). */
      loadRoutine: async () => {
        if (routineLoadingRef.current) return
        routineLoadingRef.current = true
        try {
          const today = todayKey()
          const routineTasks = FINAL_DAILY_ROUTINE.map((item) => ({
            id: uid('r'),
            title: item.title,
            subject: item.subject,
            durationMin: item.durationMin,
            completed: false,
            taskDate: today,
            missed: false,
          }))
          const synced = await Promise.all(
            routineTasks.map(async (rt) => {
              const row = await sync.addTask(user(), rt)
              return row?.id ? { ...rt, id: row.id } : rt
            })
          )
          // Read the LATEST tasks so anything added during the await survives
          const carry = stateRef.current.tasks.filter(
            (t) => t && !t.completed && !ROUTINE_TITLES.has(t.title)
          )
          dispatch({ type: 'TASKS_REPLACE', tasks: [...carry, ...synced] })
        } finally {
          routineLoadingRef.current = false
        }
      },

      setChapter: (chapterId, status) => {
        dispatch({ type: 'CHAPTER_SET', chapterId, status })
        if (status === 'completed' || status === 'revision') dispatch({ type: 'STREAK_MARK' })
        sync.setChapter(user(), chapterId, status)
      },

      addSession: (session) => {
        dispatch({ type: 'SESSION_ADD', session: { ...session, id: uid('s') } })
        dispatch({ type: 'STREAK_MARK' })
        sync.addSession(user(), session)
      },

      toggleRule: (ruleId) => {
        const current = stateRef.current.commitment.checkedRules
        const checkedRules = current.includes(ruleId)
          ? current.filter((id) => id !== ruleId)
          : [...current, ruleId]
        dispatch({ type: 'COMMITMENT_PATCH', patch: { checkedRules } })
        dispatch({ type: 'STREAK_MARK' })
        pushCommitment()
      },

      signPledge: () => {
        dispatch({ type: 'COMMITMENT_PATCH', patch: { pledgeSigned: true } })
        dispatch({ type: 'STREAK_MARK' })
        pushCommitment()
      },

      setReflection: (reflection) => {
        dispatch({ type: 'COMMITMENT_PATCH', patch: { reflection } })
        clearTimeout(reflectionTimerRef.current)
        reflectionTimerRef.current = setTimeout(pushCommitment, 800)
      },
    }
  }, [])

  // ---- Cloud hydration on login: true MERGE, offline work is pushed up ----
  useEffect(() => {
    const user = state.user
    if (!user) return undefined
    let active = true

    ;(async () => {
      const snap = await sync.fetchSnapshot(user)
      if (!active || !snap) return
      const today = todayKey()
      const patch = {}

      // --- Tasks: union by title|completed|date ---
      if (Array.isArray(snap.tasks)) {
        const { cloud, localOnly } = mergeTaskLists(snap.tasks, stateRef.current.tasks, today)
        const syncedLocal = await Promise.all(
          localOnly.map(async (t) => {
            const row = await sync.addTask(user, t)
            return row?.id ? { ...t, id: row.id } : t
          })
        )
        if (!active) return
        patch.tasks = [...syncedLocal, ...cloud]
      }

      // --- Syllabus: most advanced status wins; local-advanced pushed up ---
      const RANK = { not_started: 0, in_progress: 1, completed: 2, revision: 3 }
      const localProgress = stateRef.current.syllabusProgress || {}
      const cloudProgress = snap.syllabusProgress
      if (cloudProgress && Object.keys(cloudProgress).length > 0) {
        const merged = { ...localProgress }
        Object.entries(cloudProgress).forEach(([ch, st]) => {
          if ((RANK[st] ?? 0) > (RANK[merged[ch]] ?? -1)) merged[ch] = st
        })
        patch.syllabusProgress = merged
        Object.entries(localProgress).forEach(([ch, st]) => {
          if ((RANK[st] ?? 0) > (RANK[cloudProgress[ch]] ?? -1)) sync.setChapter(user, ch, st)
        })
      } else if (Object.keys(localProgress).length > 0) {
        Object.entries(localProgress).forEach(([ch, st]) => {
          if (st && st !== 'not_started') sync.setChapter(user, ch, st)
        })
      }

      // --- Focus sessions: union by subject|minutes|completedAt ---
      if (Array.isArray(snap.sessions) && snap.sessions.length > 0) {
        const keyOf = (s) => `${s.subject}|${s.minutes}|${s.completedAt}`
        const merged = [...(stateRef.current.sessions || [])]
        snap.sessions.forEach((s) => {
          if (!merged.some((m) => keyOf(m) === keyOf(s))) merged.push(s)
        })
        patch.sessions = merged
        const cloudKeys = new Set(snap.sessions.map(keyOf))
        merged.filter((s) => !cloudKeys.has(keyOf(s))).forEach((s) => sync.addSession(user, s))
      }

      // --- Commitment: union rules, OR the pledge, local reflection wins ---
      if (snap.commitment) {
        const c = stateRef.current.commitment
        const merged = {
          pledgeSigned: c.pledgeSigned || Boolean(snap.commitment.pledgeSigned),
          checkedRules: Array.from(
            new Set([...(c.checkedRules || []), ...(snap.commitment.checkedRules || [])])
          ),
          reflection: (c.reflection || '').trim() ? c.reflection : snap.commitment.reflection || '',
        }
        patch.commitment = merged
        sync.saveCommitment(user, merged)
      }

      dispatch({ type: 'HYDRATE', patch })
    })()

    return () => {
      active = false
    }
  }, [state.user])

  const value = useMemo(() => ({ state, commands }), [state, commands])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>')
  return ctx
}

export function useCommands() {
  return useStore().commands
}

export { dedupeRoutineCopies }
