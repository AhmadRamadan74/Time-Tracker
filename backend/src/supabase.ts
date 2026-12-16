import { createClient } from '@supabase/supabase-js'
import { config } from './config.js'
import type { Database } from './database.types.js'

const stateless = { persistSession: false, autoRefreshToken: false }

/** Bypasses RLS. Only for writes the API itself owns: clocking, breaks and storage. */
export const adminClient = createClient<Database>(config.SUPABASE_URL, config.SUPABASE_SECRET_KEY, { auth: stateless })

/** Fresh client per sign-in: supabase-js keeps the session on the client, so sharing one would mix users. */
export const createAuthClient = () =>
  createClient<Database>(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY, { auth: stateless })

/** Runs queries as the signed-in user, so Postgres RLS applies. */
export const createUserClient = (token: string) =>
  createClient<Database>(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY, { accessToken: async () => token })

export type UserClient = ReturnType<typeof createUserClient>
