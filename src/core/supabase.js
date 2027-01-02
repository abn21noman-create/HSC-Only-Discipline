import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY

// Optional by design: no env vars → the app still runs fully offline/local.
export const db = url && anon ? createClient(url, anon) : null
export const cloudOn = Boolean(db)
