import { isSupabaseConfigured, supabase } from './supabase'
import { todayKey } from './date'

const canSync = (user) => Boolean(isSupabaseConfigured && supabase && user?.id)

// Only rows with a real cloud (uuid) id can be updated/deleted remotely.
// Locally generated ids (t-..., r-...) have not been synced yet.
const isCloudId = (id) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id))

export async function fetchCloudSnapshot(user) {
  if (!canSync(user)) return null
  const today = todayKey()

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
        .order('completed_at', { ascending: false }),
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
          taskDate: t.task_date ?? null,
          missed: false,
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
  const today = todayKey()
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
