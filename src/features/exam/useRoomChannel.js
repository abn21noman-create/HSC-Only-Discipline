import { useEffect, useRef, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'

function sendNow(channel, event, payload) {
  return Promise.resolve(channel.send({ type: 'broadcast', event, payload })).catch(() => {
    // broadcast failures (offline / local mode) are non-fatal
  })
}

/**
 * Realtime room channel — presence + broadcast, isolated from UI.
 *
 * - Emits the participant list via onPresence (or a single-participant list
 *   in local mode when Supabase is not configured).
 * - Forwards start_exam / submit_score / exam_result broadcasts to
 *   onStartExam / onScore / onExamResult.
 * - On a new presence JOIN, asks getRebroadcast() for the currently running
 *   exam payload (host only) and re-sends it — late joiners can start too.
 *   Receivers dedupe by examId, so nobody's running exam resets.
 *
 * Handlers are stored in a ref: they may change every render without
 * re-subscribing the channel.
 */
export function useRoomChannel({
  roomCode,
  myId,
  profile,
  getRebroadcast,
  onPresence,
  onStartExam,
  onScore,
  onExamResult,
}) {
  const [, forceRender] = useState(0)
  const connectedRef = useRef(false)
  const channelRef = useRef(null)
  const profileRef = useRef(profile)
  profileRef.current = profile
  const cbRef = useRef({})
  cbRef.current = { getRebroadcast, onPresence, onStartExam, onScore, onExamResult }

  useEffect(() => {
    if (!roomCode) return undefined

    // Local practice mode — no channel, single participant
    if (!isSupabaseConfigured || !supabase) {
      cbRef.current.onPresence?.([
        { id: myId, name: profileRef.current.name, isHost: profileRef.current.isHost },
      ])
      return undefined
    }

    const channel = supabase.channel(`hsc-live-room-${roomCode}`, {
      config: { presence: { key: myId } },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        try {
          const list = Object.values(channel.presenceState())
            .flat()
            .map((p) => ({ id: p.id, name: p.name, isHost: p.isHost }))
          cbRef.current.onPresence?.(list)
        } catch {
          // ignore presence sync errors
        }
      })
      .on('presence', { event: 'join' }, () => {
        try {
          const payload = cbRef.current.getRebroadcast?.()
          if (payload) sendNow(channel, 'start_exam', payload)
        } catch {
          // ignore
        }
      })
      .on('broadcast', { event: 'start_exam' }, ({ payload }) => {
        try {
          cbRef.current.onStartExam?.(payload)
        } catch {
          // ignore
        }
      })
      .on('broadcast', { event: 'submit_score' }, ({ payload }) => {
        try {
          cbRef.current.onScore?.(payload)
        } catch {
          // ignore
        }
      })
      .on('broadcast', { event: 'exam_result' }, ({ payload }) => {
        try {
          cbRef.current.onExamResult?.(payload)
        } catch {
          // ignore
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          connectedRef.current = true
          forceRender((t) => t + 1)
          Promise.resolve(
            channel.track({
              id: myId,
              name: profileRef.current.name,
              isHost: profileRef.current.isHost,
            })
          ).catch(() => {})
        }
      })

    channelRef.current = channel
    return () => {
      try {
        channel.unsubscribe()
      } catch {
        // ignore
      }
      channelRef.current = null
      connectedRef.current = false
    }
  }, [roomCode, myId])

  function send(event, payload) {
    if (!channelRef.current) return Promise.resolve()
    return sendNow(channelRef.current, event, payload)
  }

  return { send, isConnected: () => connectedRef.current }
}
