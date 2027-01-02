// Cloud sync service — pure I/O against Supabase. No UI, no state logic.
// Every function is safe to call without a user (no-ops in local mode).

import { isSupabaseConfigured, supabase } from './supabase'
import { todayKey } from './date'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Only rows with a real cloud (uuid) id can be updated/deleted remotely.
// Locally generated ids (t-…, r-…) have not been synced yet.
const isCloudId = (id) => UUID_RE.test(String(id))
const canSync = (user) => Boolean(isSupabaseConfigured && supabase && user?.id)

/** Full snapshot for the logged-in user (or null). Errors → null. */
export async function fetchSnapshot(user) {
  if (!canSync(user)) return null

  try {
    const [tasksRes, syllabusRes, sessionsRes, commitRes] = await Promise.all([
      supabase.from('daily_tasks').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('syllabus_progress').select('*').eq('user_id', user.id),
      supabase.from('focus_sessions').select('*').eq('user_id', user.id).order('completed_at', { ascending: false }),
      supabase.from('commitment_logs').select('*').eq('user_id', user.id).eq('log_date', todayKey()).maybeSingle(),
    ])

    const tasks = tasksRes.error
      ? null
      : (tasksRes.data || []).map((t) => ({
          id: t.id,
          title: t.title,
          subject: t.subject,
          durationMin: t.duration_min ?? 45,
          completed: Boolean(t.completed),
          taskDate: t.task_date ?? null,
          missed: Boolean(t.missed),
        }))

    const syllabusProgress = syllabusRes.error
      ? null
      : (syllabusRes.data || []).reduce((acc, row) => {
          acc[row.chapter_id] = row.status
          return acc
        }, {})

    const sessions = sessionsRes.error
      ? null
      : (sessionsRes.data || []).map((s) => ({
          id: s.id,
          subject: s.subject,
          minutes: s.minutes,
          mode: s.mode,
          completedAt: s.completed_at,
        }))

    const commitment =
      commitRes.error || !commitRes.data
        ? null
        : {
            pledgeSigned: Boolean(commitRes.data.pledge_signed),
            checkedRules: Array.isArray(commitRes.data.rules_followed) ? commitRes.data.rules_followed : [],
            reflection: commitRes.data.reflection || '',
          }

    return { tasks, syllabusProgress, sessions, commitment }
  } catch {
    return null
  }
}

/** Insert a task; resolves with the saved row (real cloud id) or null. */
export async function addTask(user, task) {
  if (!canSync(user)) return null
  try {
    const { data, error } = await supabase
      .from('daily_tasks')
      .insert({
        user_id: user.id,
        title: task.title,
        subject: task.subject,
        duration_min: task.durationMin ?? 45,
        completed: Boolean(task.completed),
        task_date: task.taskDate || todayKey(),
      })
      .select()
      .single()
    if (error) return null
    return data
  } catch {
    return null
  }
}

export async function toggleTask(user, taskId, completed) {
  if (!canSync(user) || !isCloudId(taskId)) return
  try {
    await supabase.from('daily_tasks').update({ completed }).eq('id', taskId).eq('user_id', user.id)
  } catch {
    // offline — local state already updated
  }
}

export async function deleteTask(user, taskId) {
  if (!canSync(user) || !isCloudId(taskId)) return
  try {
    await supabase.from('daily_tasks').delete().eq('id', taskId).eq('user_id', user.id)
  } catch {
    // ignore
  }
}

export async function setChapter(user, chapterId, status) {
  if (!canSync(user)) return
  try {
    await supabase.from('syllabus_progress').upsert(
      {
        user_id: user.id,
        chapter_id: chapterId,
        status,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,chapter_id' }
    )
  } catch {
    // ignore
  }
}

export async function addSession(user, session) {
  if (!canSync(user)) return
  try {
    await supabase.from('focus_sessions').insert({
      user_id: user.id,
      subject: session.subject,
      minutes: session.minutes,
      mode: session.mode,
      completed_at: session.completedAt || new Date().toISOString(),
    })
  } catch {
    // ignore
  }
}

export async function saveCommitment(user, { pledgeSigned, checkedRules, reflection }) {
  if (!canSync(user)) return
  try {
    await supabase.from('commitment_logs').upsert(
      {
        user_id: user.id,
        log_date: todayKey(),
        pledge_signed: Boolean(pledgeSigned),
        rules_followed: checkedRules,
        reflection,
      },
      { onConflict: 'user_id,log_date' }
    )
  } catch {
    // ignore
  }
}

/**
 * Per-account key/value rows (user_kv table) — streak, custom MCQs/CQs,
 * exam name, exam history. Resolves to { key: value } or null.
 */
export async function fetchKv(user) {
  if (!canSync(user)) return null
  try {
    const { data, error } = await supabase.from('user_kv').select('key,value').eq('user_id', user.id)
    if (error) return null
    return (data || []).reduce((acc, row) => {
      acc[row.key] = row.value
      return acc
    }, {})
  } catch {
    return null
  }
}

export async function saveKv(user, key, value) {
  if (!canSync(user)) return
  try {
    await supabase.from('user_kv').upsert(
      { user_id: user.id, key, value: value === undefined ? null : value, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,key' }
    )
  } catch {
    // offline — localStorage already updated, merge-on-login pushes it up
  }
}

/**
 * Multi-user leaderboard: everyone signed in can read all rows (RLS),
 * but each student can only write their own. Returns ranked entries or null.
 */
export async function fetchLeaderboard(user) {
  if (!canSync(user)) return null
  try {
    const { data, error } = await supabase
      .from('leaderboard_entries')
      .select('user_id,display_name,discipline_score,streak_days,focus_minutes,chapters_completed,updated_at')
      .order('discipline_score', { ascending: false })
      .order('streak_days', { ascending: false })
      .limit(100)
    if (error) return null
    return (data || []).map((r) => ({
      userId: r.user_id,
      displayName: r.display_name || 'HSC 2028 শিক্ষার্থী',
      disciplineScore: Number(r.discipline_score) || 0,
      streakDays: Number(r.streak_days) || 0,
      focusMinutes: Number(r.focus_minutes) || 0,
      chaptersCompleted: Number(r.chapters_completed) || 0,
      updatedAt: r.updated_at,
    }))
  } catch {
    return null
  }
}

export async function upsertLeaderboardEntry(
  user,
  { displayName, disciplineScore, streakDays, focusMinutes, chaptersCompleted }
) {
  if (!canSync(user)) return
  try {
    await supabase.from('leaderboard_entries').upsert(
      {
        user_id: user.id,
        display_name: displayName || 'HSC 2028 শিক্ষার্থী',
        discipline_score: Math.max(0, Math.min(100, Number(disciplineScore) || 0)),
        streak_days: Math.max(0, Number(streakDays) || 0),
        focus_minutes: Math.max(0, Number(focusMinutes) || 0),
        chapters_completed: Math.max(0, Number(chaptersCompleted) || 0),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
  } catch {
    // offline — the next metric change retries
  }
}
