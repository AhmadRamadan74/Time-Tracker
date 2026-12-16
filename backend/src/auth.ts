import type { FastifyRequest } from 'fastify'
import type { Enums } from './database.types.js'
import { HttpError } from './errors.js'
import { adminClient, createUserClient, type UserClient } from './supabase.js'

type Role = Enums<'user_role'>

declare module 'fastify' {
  interface FastifyRequest {
    user: { id: string; email: string; role: Role }
    /** Supabase client acting as the signed-in user (RLS applies). */
    db: UserClient
  }
}

/** Verifies the Supabase JWT and loads the user from its claims. */
export const authenticate = async (request: FastifyRequest) => {
  const token = request.headers.authorization?.match(/^Bearer (.+)$/i)?.[1]
  if (!token) throw new HttpError(401, 'Missing access token')

  const { data, error } = await adminClient.auth.getClaims(token).catch(() => ({ data: null, error: true }))
  if (error || !data) throw new HttpError(401, 'Invalid or expired session, please log in again')

  const { claims } = data
  request.user = {
    id: claims.sub,
    email: claims.email ?? '',
    // The claim is only present once a role was assigned; everyone else is an employee.
    role: (claims.app_metadata?.role as Role | undefined) ?? 'employee',
  }
  request.db = createUserClient(token)
}

export const requireAdmin = async (request: FastifyRequest) => {
  await authenticate(request)
  if (request.user.role === 'employee') throw new HttpError(403, 'Admin or manager access required')
}
