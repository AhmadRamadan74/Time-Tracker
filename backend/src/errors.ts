import { STATUS_CODES } from 'node:http'
import type { PostgrestError, PostgrestSingleResponse } from '@supabase/supabase-js'
import type { FastifyInstance } from 'fastify'
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod'

export class HttpError extends Error {
  constructor(readonly statusCode: number, message: string) {
    super(message)
  }
}

const CONSTRAINT_MESSAGES: Record<string, string> = {
  shifts_no_overlap: 'This employee already has a shift at that time',
  shifts_end_after_start: 'Shift end must be after its start',
  time_entries_no_overlap: 'This overlaps another time entry of the same employee',
  time_entries_out_after_in: 'Clock-out must be after clock-in',
  breaks_no_overlap: 'A break is already running',
}

const STATUS_BY_PG_CODE: Record<string, number> = {
  '23503': 400, // foreign key
  '23514': 400, // check constraint
  '23505': 409, // unique
  '23P01': 409, // exclusion (overlap)
  '42501': 403, // RLS / grants
  PGRST116: 404, // .single() found no row
  PGRST103: 404, // page past the last row
}

const toHttpError = (error: PostgrestError) => {
  const statusCode = STATUS_BY_PG_CODE[error.code]
  if (!statusCode) return new Error(`Database error ${error.code}: ${error.message}`)
  const constraint = Object.keys(CONSTRAINT_MESSAGES).find((name) => error.message.includes(name))
  const fallback = { 400: 'Invalid data', 403: 'Not allowed', 404: 'Not found', 409: 'Conflicts with existing data' }[statusCode]
  return new HttpError(statusCode, (constraint && CONSTRAINT_MESSAGES[constraint]) ?? fallback ?? 'Request failed')
}

/** Returns the data of a Supabase query, or throws the matching HTTP error. */
export const unwrap = <T>(result: PostgrestSingleResponse<T>): T => {
  if (result.error) throw toHttpError(result.error)
  return result.data
}

/** Every failure leaves the API as { statusCode, error, message }. */
export const registerErrorHandling = (app: FastifyInstance) => {
  const body = (statusCode: number, message: string) => ({
    statusCode,
    error: STATUS_CODES[statusCode] ?? 'Error',
    message,
  })

  app.setNotFoundHandler((request, reply) =>
    reply.code(404).send(body(404, `Route ${request.method} ${request.url} not found`)))

  app.setErrorHandler<Error & { statusCode?: number }>((error, request, reply) => {
    if (hasZodFastifySchemaValidationErrors(error)) {
      const message = error.validation
        .map((issue) => `${issue.instancePath.slice(1).replaceAll('/', '.') || error.validationContext}: ${issue.message}`)
        .join('; ')
      return reply.code(400).send(body(400, message))
    }
    const statusCode = error.statusCode ?? 500
    if (statusCode >= 500) {
      request.log.error(error)
      return reply.code(statusCode).send(body(statusCode, 'Something went wrong, please try again'))
    }
    return reply.code(statusCode).send(body(statusCode, error.message))
  })
}
