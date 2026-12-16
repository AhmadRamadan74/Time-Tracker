import { createClient } from '@supabase/supabase-js'

const url: string | undefined = import.meta.env.VITE_SUPABASE_URL
const key: string | undefined = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!url || !key) throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in dashboard/.env')

/** Listens for live changes as the signed-in admin, so RLS applies. All other data goes through the API. */
export const createRealtimeClient = (token: string) => createClient(url, key, { accessToken: async () => token })

/** Reads the one-time session out of a password reset link. */
export const createRecoveryClient = () =>
  createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: true } })
