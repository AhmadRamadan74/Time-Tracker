import type { AuthError } from '@supabase/supabase-js'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { authenticate } from '../auth.js'
import { config } from '../config.js'
import { HttpError, unwrap } from '../errors.js'
import { adminClient, createAuthClient } from '../supabase.js'

const email = z.email().trim().toLowerCase()
const MAX_AVATAR_BYTES = 2 * 1024 * 1024

// Supabase rate-limits by IP, but it only ever sees this server, so limit per client here.
const rateLimited = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }

const toAuthHttpError = (error: AuthError) =>
  error.status && error.status < 500 ? new HttpError(error.status, error.message) : error

export const authRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post('/auth/register', {
    ...rateLimited,
    schema: { body: z.object({ name: z.string().trim().min(2).max(80), email, password: z.string().min(8).max(72) }) },
  }, async (request, reply) => {
    const { name, email, password } = request.body
    const { error } = await createAuthClient().auth.signUp({ email, password, options: { data: { name } } })
    if (error) throw toAuthHttpError(error)
    return reply.code(201).send({ message: 'Account created, you can log in now' })
  })

  app.post('/auth/login', {
    ...rateLimited,
    schema: { body: z.object({ email, password: z.string().min(1) }) },
  }, async (request) => {
    const { data, error } = await createAuthClient().auth.signInWithPassword(request.body)
    if (error) throw error.code === 'invalid_credentials' ? new HttpError(401, 'Wrong email or password') : toAuthHttpError(error)
    return { access_token: data.session.access_token, expires_at: data.session.expires_at }
  })

  app.post('/auth/forgot-password', {
    ...rateLimited,
    schema: { body: z.object({ email }) },
  }, async (request) => {
    const { error } = await createAuthClient().auth.resetPasswordForEmail(request.body.email, {
      redirectTo: config.PASSWORD_RESET_URL,
    })
    // Same answer either way, so nobody can probe which emails have an account.
    if (error) request.log.warn({ code: error.code }, 'Password reset email was not sent')
    return { message: 'If that email has an account, a reset link is on its way' }
  })

  app.get('/auth/me', { preHandler: authenticate }, async (request) => {
    const profile = unwrap(await request.db.from('profiles').select().eq('id', request.user.id).single())
    return { ...profile, email: request.user.email }
  })

  // The image is sent as the raw request body; anything but these types is rejected with 415.
  app.addContentTypeParser(['image/jpeg', 'image/png', 'image/webp'], { parseAs: 'buffer', bodyLimit: MAX_AVATAR_BYTES },
    (_request, body, done) => done(null, body))

  app.put('/auth/me/avatar', {
    preHandler: authenticate,
    bodyLimit: MAX_AVATAR_BYTES,
    schema: { body: z.instanceof(Buffer, { error: 'Send a JPEG, PNG or WebP image' }) },
  }, async (request) => {
    const bucket = adminClient.storage.from('avatars')
    const { error } = await bucket.upload(request.user.id, request.body, {
      contentType: request.headers['content-type'],
      upsert: true,
    })
    if (error) throw error
    // The path never changes, so the version makes clients load the new picture.
    const avatar_url = `${bucket.getPublicUrl(request.user.id).data.publicUrl}?v=${Date.now()}`
    unwrap(await adminClient.from('profiles').update({ avatar_url }).eq('id', request.user.id))
    return { avatar_url }
  })
}
