import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { authenticate, requireAdmin } from '../auth.js'
import { localDate } from '../config.js'
import { HttpError, unwrap } from '../errors.js'
import { dateRange, idParams, pagination, rowRange, timestamp } from '../schemas.js'
import { adminClient, type UserClient } from '../supabase.js'

const listQuery = dateRange.extend(pagination.shape).extend({
  // "open" = still clocked in; the others are the review states of closed entries.
  status: z.enum(['open', 'pending', 'approved', 'corrected']).optional(),
})

const listEntries = async (db: UserClient, query: z.infer<typeof listQuery>, userId?: string) => {
  let select = db.from('time_entry_details').select('*', { count: 'exact' })
  if (userId) select = select.eq('user_id', userId)
  if (query.from) select = select.gte('work_date', query.from)
  if (query.to) select = select.lte('work_date', query.to)
  if (query.status === 'open') select = select.is('clock_out', null)
  else if (query.status) select = select.eq('status', query.status).not('clock_out', 'is', null)
  const result = await select.order('clock_in', { ascending: false }).order('id').range(...rowRange(query))
  return { data: unwrap(result), page: query.page, limit: query.limit, total: result.count ?? 0 }
}

const getEntry = async (db: UserClient, id: string) =>
  unwrap(await db.from('time_entry_details').select().eq('id', id).single())

/** Today's shift, or a night shift still running from yesterday. With several, the first that has not ended. */
const findCurrentShift = async (db: UserClient, userId: string, now: Date) => {
  const shifts = unwrap(await db.from('shift_details')
    .select('id, planned_end')
    .eq('user_id', userId)
    .eq('status', 'planned')
    .or(`shift_date.eq.${localDate(now)},and(planned_start.lte.${now.toISOString()},planned_end.gt.${now.toISOString()})`)
    .order('planned_start'))
  return shifts.find((shift) => new Date(shift.planned_end!) > now) ?? shifts.at(-1)
}

// Employees cannot write these tables themselves (no RLS write policy), so timestamps always come from
// this server. Every adminClient write below is therefore scoped to request.user.id.
export const timeEntryRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post('/time-entries/clock-in', { preHandler: authenticate }, async (request, reply) => {
    const now = new Date()
    const userId = request.user.id
    const open = unwrap(await request.db.from('time_entries').select('id').eq('user_id', userId).is('clock_out', null).maybeSingle())
    if (open) throw new HttpError(409, 'You are already clocked in, clock out first')

    const shift = await findCurrentShift(request.db, userId, now)
    const entry = unwrap(await adminClient.from('time_entries')
      .insert({ user_id: userId, shift_id: shift?.id ?? null, clock_in: now.toISOString() })
      .select('id').single())
    return reply.code(201).send(await getEntry(request.db, entry.id))
  })

  // The response carries missing_break_minutes: the break rules are reported, not deducted from the hours.
  app.post('/time-entries/clock-out', { preHandler: authenticate }, async (request) => {
    const closed = unwrap(await adminClient.from('time_entries')
      .update({ clock_out: new Date().toISOString() })
      .eq('user_id', request.user.id).is('clock_out', null)
      .select('id').maybeSingle())
    if (!closed) throw new HttpError(409, 'You are not clocked in')
    return getEntry(request.db, closed.id)
  })

  app.post('/time-entries/:id/breaks', { preHandler: authenticate, schema: { params: idParams } }, async (request, reply) => {
    const entry = unwrap(await request.db.from('time_entries').select('id, clock_out')
      .eq('id', request.params.id).eq('user_id', request.user.id).single())
    if (entry.clock_out) throw new HttpError(409, 'This entry is already closed')
    return reply.code(201).send(unwrap(await adminClient.from('breaks')
      .insert({ time_entry_id: entry.id, start_at: new Date().toISOString() })
      .select().single()))
  })

  app.patch('/breaks/:id/end', { preHandler: authenticate, schema: { params: idParams } }, async (request) => {
    const own = unwrap(await request.db.from('breaks').select('id, time_entries!inner(user_id)')
      .eq('id', request.params.id).eq('time_entries.user_id', request.user.id).single())
    const ended = unwrap(await adminClient.from('breaks')
      .update({ end_at: new Date().toISOString() })
      .eq('id', own.id).is('end_at', null)
      .select().maybeSingle())
    if (!ended) throw new HttpError(409, 'This break has already ended')
    return ended
  })

  app.get('/time-entries/my', { preHandler: authenticate, schema: { querystring: listQuery } }, (request) =>
    listEntries(request.db, request.query, request.user.id))

  app.get('/time-entries', {
    preHandler: requireAdmin,
    schema: { querystring: listQuery.extend({ user_id: z.uuid().optional() }) },
  }, (request) => listEntries(request.db, request.query, request.query.user_id))

  app.patch('/time-entries/:id', {
    preHandler: requireAdmin,
    schema: {
      params: idParams,
      body: z.object({
        clock_in: timestamp.optional(),
        clock_out: timestamp.optional(),
        note: z.string().trim().min(3).max(500),
      }).refine((body) => body.clock_in || body.clock_out, 'Give a new clock_in or clock_out'),
    },
  }, async (request) => {
    const { note, ...times } = request.body
    const { id } = request.params
    if (Object.values(times).some((time) => time && new Date(time) > new Date())) {
      throw new HttpError(400, 'Times cannot be in the future')
    }
    const entry = unwrap(await request.db.from('time_entries').select('clock_out').eq('id', id).single())
    if (!entry.clock_out && !times.clock_out) throw new HttpError(400, 'This entry is still open, give a clock_out too')

    unwrap(await request.db.from('time_entries')
      .update({ ...times, status: 'corrected', corrected_by: request.user.id, correction_note: note })
      .eq('id', id).select('id').single())
    return getEntry(request.db, id)
  })

  app.patch('/time-entries/:id/approve', { preHandler: requireAdmin, schema: { params: idParams } }, async (request) => {
    const { id } = request.params
    const approved = unwrap(await request.db.from('time_entries')
      .update({ status: 'approved' })
      .eq('id', id).eq('status', 'pending').not('clock_out', 'is', null)
      .select('id').maybeSingle())
    const entry = await getEntry(request.db, id)
    if (!approved) throw new HttpError(409, entry.clock_out ? `This entry is already ${entry.status}` : 'This entry is still open')
    return entry
  })
}
