// Cloud service layer — pure I/O against Supabase. Every call is safe
// without a user (no-ops). Offline edits live in localStorage and are
// merged up on the next login.

import { db, cloudOn } from './supabase'
import { todayKey } from './util'

const can = (user) => Boolean(cloudOn && db && user?.id)
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const isCloudId = (id) => UUID_RE.test(String(id))

/** Everything for this account, in one pull. Errors → null fields. */
export async function pullAll(user) {
  if (!can(user)) return null
  try {
    const [tasks, chapters, sessions, pledge, kv] = await Promise.all([
      db.from('daily_tasks').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      db.from('syllabus_progress').select('*').eq('user_id', user.id),
      db.from('focus_sessions').select('*').eq('user_id', user.id).order('completed_at', { ascending: false }),
      db.from('commitment_logs').select('*').eq('user_id', user.id).eq('log_date', todayKey()).maybeSingle(),
      db.from('user_kv').select('key,value').eq('user_id', user.id),
    ])
    return {
      tasks: tasks.error
        ? null
        : (tasks.data || []).map((t) => ({
            id: t.id,
            title: t.title,
            subject: t.subject,
            minutes: t.duration_min ?? 45,
            done: Boolean(t.completed),
            day: t.task_date ?? null,
            late: Boolean(t.missed),
          })),
      chapters: chapters.error
        ? null
        : (chapters.data || []).reduce((acc, row) => {
            acc[row.chapter_id] = row.status
            return acc
          }, {}),
      sessions: sessions.error
        ? null
        : (sessions.data || []).map((s) => ({
            id: s.id,
            subject: s.subject,
            minutes: s.minutes,
            mode: s.mode,
            at: s.completed_at,
          })),
      pledge: pledge.error || !pledge.data
        ? null
        : {
            signed: Boolean(pledge.data.pledge_signed),
            rules: Array.isArray(pledge.data.rules_followed) ? pledge.data.rules_followed : [],
            note: pledge.data.reflection || '',
          },
      kv: kv.error
        ? null
        : (kv.data || []).reduce((acc, row) => {
            acc[row.key] = row.value
            return acc
          }, {}),
    }
  } catch {
    return null
  }
}

export async function pushTask(user, task) {
  if (!can(user)) return null
  try {
    const { data, error } = await db
      .from('daily_tasks')
      .insert({
        user_id: user.id,
        title: task.title,
        subject: task.subject,
        duration_min: task.minutes ?? 45,
        completed: Boolean(task.done),
        task_date: task.day || todayKey(),
      })
      .select()
      .single()
    return error ? null : data
  } catch {
    return null
  }
}

export async function setTaskState(user, id, done) {
  if (!can(user) || !isCloudId(id)) return
  try {
    await db.from('daily_tasks').update({ completed: done }).eq('id', id).eq('user_id', user.id)
  } catch {
    // offline — merge pushes it up later
  }
}

export async function removeTask(user, id) {
  if (!can(user) || !isCloudId(id)) return
  try {
    await db.from('daily_tasks').delete().eq('id', id).eq('user_id', user.id)
  } catch {
    // ignore
  }
}

export async function putChapter(user, chapterId, status) {
  if (!can(user)) return
  try {
    await db.from('syllabus_progress').upsert(
      { user_id: user.id, chapter_id: chapterId, status, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,chapter_id' }
    )
  } catch {
    // ignore
  }
}

export async function putSession(user, session) {
  if (!can(user)) return
  try {
    await db.from('focus_sessions').insert({
      user_id: user.id,
      subject: session.subject,
      minutes: session.minutes,
      mode: session.mode,
      completed_at: session.at || new Date().toISOString(),
    })
  } catch {
    // ignore
  }
}

export async function putPledge(user, { signed, rules, note }) {
  if (!can(user)) return
  try {
    await db.from('commitment_logs').upsert(
      {
        user_id: user.id,
        log_date: todayKey(),
        pledge_signed: Boolean(signed),
        rules_followed: rules,
        reflection: note || '',
      },
      { onConflict: 'user_id,log_date' }
    )
  } catch {
    // ignore
  }
}

/** Per-account key/value — custom questions, exam identity, mock runs, streak. */
export async function putKv(user, key, value) {
  if (!can(user)) return
  try {
    await db.from('user_kv').upsert(
      { user_id: user.id, key, value: value === undefined ? null : value, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,key' }
    )
  } catch {
    // offline — merge pushes it up later
  }
}

export async function pullKv(user) {
  if (!can(user)) return null
  try {
    const { data, error } = await db.from('user_kv').select('key,value').eq('user_id', user.id)
    if (error) return null
    return (data || []).reduce((acc, row) => {
      acc[row.key] = row.value
      return acc
    }, {})
  } catch {
    return null
  }
}

/** Multi-user leaderboard: read all (signed-in), write only own row. */
export async function pullBoard(user) {
  if (!can(user)) return null
  try {
    const { data, error } = await db
      .from('leaderboard_entries')
      .select('user_id,display_name,discipline_score,streak_days,focus_minutes,chapters_completed,updated_at')
      .order('discipline_score', { ascending: false })
      .order('streak_days', { ascending: false })
      .limit(100)
    if (error) return null
    return (data || []).map((r) => ({
      uid: r.user_id,
      name: r.display_name || 'HSC 2028 শিক্ষার্থী',
      score: Number(r.discipline_score) || 0,
      streak: Number(r.streak_days) || 0,
      focusMin: Number(r.focus_minutes) || 0,
      chapters: Number(r.chapters_completed) || 0,
      at: r.updated_at,
    }))
  } catch {
    return null
  }
}

export async function pushBoard(
  user,
  { name, score, streak, focusMin, chapters }
) {
  if (!can(user)) return
  try {
    await db.from('leaderboard_entries').upsert(
      {
        user_id: user.id,
        display_name: name || 'HSC 2028 শিক্ষার্থী',
        discipline_score: Math.max(0, Math.min(100, Number(score) || 0)),
        streak_days: Math.max(0, Number(streak) || 0),
        focus_minutes: Math.max(0, Number(focusMin) || 0),
        chapters_completed: Math.max(0, Number(chapters) || 0),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
  } catch {
    // offline — next change retries
  }
}
