import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

// createClient throws on a malformed URL at import time, which would white-
// screen the whole app (ErrorBoundary can't catch module-level failures).
// Fall back to local-only mode instead.
let supabase = null
if (supabaseUrl && supabaseAnonKey) {
  try {
    supabase = createClient(supabaseUrl, supabaseAnonKey)
  } catch {
    supabase = null
  }
}

export const isSupabaseConfigured = Boolean(supabase)
export { supabase }
