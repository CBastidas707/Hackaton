import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
export const supabasePublicKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublicKey)

export const supabase = createClient<Database>(
  supabaseUrl || 'https://example.supabase.co',
  supabasePublicKey || 'demo-public-key',
)
