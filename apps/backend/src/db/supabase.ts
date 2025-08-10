import { createClient } from '@supabase/supabase-js'

export function getSupabase(url: string, serviceRoleKey: string) {
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false },
    global: { fetch }
  })
}
