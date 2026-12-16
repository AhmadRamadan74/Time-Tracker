import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { authenticate, requireAdmin } from '../auth.js'
import { unwrap } from '../errors.js'
import { dateRange, idParams, pagination, rowRange, timestamp } from '../schemas.js'
import type { UserClient } from '../supabase.js'

const shiftBody = z.object({
  user_id: z.uuid(),
  planned_start: timestamp,
  planned_end: timestamp,
  location: z.string().trim().min(1).max(120),
})

const listQuery = dateRange.extend(pagination.shape)

const listShifts = async (db: UserClient, query: z.infer<typeof listQuery>, userId?: string) => {
  let select = db.from('shift_details').select('*', { count: 'exact' })
  if (userId) select = select.eq('user_id', userId)
  if (query.from) select = select.gte('shift_date', query.from)
  if (query.to) select = select.lte('shift_date', query.to)
  const result = await select.order('planned_start').order('id').range(...rowRange(query))
  return { data: unwrap(result), page: query.page, limit: query.limit, total: result.count ?? 0 }
}

export const shiftRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get('/shifts/my', { preHandler: authenticate, schema: { querystring: listQuery } }, (request) =>
    listShifts(request.db, request.query, request.user.id))

  app.get('/shifts', {
    preHandler: requireAdmin,
    schema: { querystring: listQuery.extend({ user_id: z.uuid().optional() }) },
  }, (request) => listShifts(request.db, request.query, request.query.user_id))

  app.post('/shifts', { preHandler: requireAdmin, schema: { body: shiftBody } }, async (request, reply) =>
    reply.code(201).send(unwrap(await request.db.from('shifts').insert(request.body).select().single())))

  app.patch('/shifts/:id', {
    preHandler: requireAdmin,
    schema: {
      params: idParams,
      body: shiftBody.extend({ status: z.enum(['planned', 'cancelled']) }).partial()
        .refine((body) => Object.keys(body).length > 0, 'Nothing to update'),
    },
  }, async (request) =>
    unwrap(await request.db.from('shifts').update(request.body).eq('id', request.params.id).select().single()))
}
