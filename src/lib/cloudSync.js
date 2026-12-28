import { isSupabaseConfigured, supabase } from './supabase'
import { getTodayKey } from './dateUtils'

const canSync = (user) => Boolean(isSupabaseConfigured && supabase && user?.id)

// Local temp ids (t-..., r-..., seed-1, ...) must never be sent to Postgres
// uuid columns — only rows that came back from Supabase have a real UUID.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const isCloudId = (id) => UUID_RE.test(String(id || ''))

export async function fetchCloudSnapshot(user) {
  if (!canSync(user)) return null
  const today = getTodayKey()

  try {
    const [tasksRes, syllabusRes, sessionsRes, commitRes] = await Promise.all([
      supabase
        .from('daily_tasks')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('syllabus_progress')
        .select('*')
        .eq('user_id', user.id),
      supabase
        .from('focus_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('completed_at', { ascending: true }),
      supabase
        .from('commitment_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('log_date', today)
        .maybeSingle(),
    ])

    const tasks = tasksRes.error
      ? null
      : (tasksRes.data || []).map((t) => ({
          id: t.id,
          title: t.title,
          subject: t.subject,
          durationMin: t.duration_min ?? 45,
          completed: Boolean(t.completed),
          taskDate: t.task_date || null,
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

    const commitment = commitRes.error || !commitRes.data
      ? null
      : {
          pledgeSigned: Boolean(commitRes.data.pledge_signed),
          checkedRules: Array.isArray(commitRes.data.rules_followed)
            ? commitRes.data.rules_followed
            : [],
          reflection: commitRes.data.reflection || '',
        }

    return { tasks, syllabusProgress, sessions, commitment }
  } catch {
    return null
  }
}

export async function syncAddTask(user, task) {
  if (!canSync(user)) return null
  try {
    const { data } = await supabase
      .from('daily_tasks')
      .insert({
        user_id: user.id,
        title: task.title,
        subject: task.subject,
        duration_min: task.durationMin ?? 45,
        completed: Boolean(task.completed),
        task_date: task.taskDate || getTodayKey(),
      })
      .select()
      .single()
    return data
  } catch {
    return null
  }
}

export async function syncToggleTask(user, taskId, completed) {
  if (!canSync(user) || !isCloudId(taskId)) return
  try {
    await supabase
      .from('daily_tasks')
      .update({ completed })
      .eq('id', taskId)
      .eq('user_id', user.id)
  } catch {
    // ignore offline error
  }
}

export async function syncDeleteTask(user, taskId) {
  if (!canSync(user) || !isCloudId(taskId)) return
  try {
    await supabase
      .from('daily_tasks')
      .delete()
      .eq('id', taskId)
      .eq('user_id', user.id)
  } catch {
    // ignore offline error
  }
}

export async function syncChapterStatus(user, chapterId, status) {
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
    // ignore offline error
  }
}

export async function syncFocusSession(user, session) {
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
    // ignore offline error
  }
}

export async function syncCommitment(user, { pledgeSigned, checkedRules, reflection }) {
  if (!canSync(user)) return
  const today = getTodayKey()
  try {
    await supabase.from('commitment_logs').upsert(
      {
        user_id: user.id,
        log_date: today,
        pledge_signed: Boolean(pledgeSigned),
        rules_followed: checkedRules,
        reflection,
      },
      { onConflict: 'user_id,log_date' }
    )
  } catch {
    // ignore offline error
  }
}

// Keep a public leaderboard profile in sync (id + display name + college).
// The profiles table only ever exposes these fields via the leaderboard view.
export async function syncProfile(user, profile = {}) {
  if (!canSync(user)) return
  try {
    const row = { id: user.id, group_name: 'Science' }
    const fullName = profile.full_name || user.user_metadata?.full_name
    if (fullName) row.full_name = fullName
    const institution = profile.institution || user.user_metadata?.institution
    if (institution) row.institution = institution
    await supabase.from('profiles').upsert(row, { onConflict: 'id' })
  } catch {
    // ignore offline error
  }
}

export async function fetchLeaderboard(limit = 20) {
  if (!isSupabaseConfigured || !supabase) return null
  try {
    const { data, error } = await supabase
      .from('leaderboard_view')
      .select('*')
      .order('total_minutes', { ascending: false })
      .limit(limit)
    if (error) return null
    return data || []
  } catch {
    return null
  }
}
