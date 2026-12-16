import { randomUUID } from 'node:crypto'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { requireAdmin } from '../auth.js'
import { toCsv } from '../csv.js'
import { unwrap } from '../errors.js'
import { adminClient, type UserClient } from '../supabase.js'

const DAY_MS = 86_400_000
const DB_PAGE = 1000 // Supabase returns at most 1000 rows per request

const reportQuery = z.object({
  from: z.iso.date(),
  to: z.iso.date(),
  group_by: z.enum(['day', 'week', 'month']).default('day'),
  user_id: z.uuid().optional(),
}).refine(({ from, to }) => from <= to, 'from must not be after to')
  .refine(({ from, to }) => Date.parse(to) - Date.parse(from) <= 366 * DAY_MS, 'The period can be one year at most')

const loadReport = async (db: UserClient, query: z.infer<typeof reportQuery>) => {
  const loadPage = async (offset: number) => unwrap(await db.rpc('report_summary', {
    p_from: query.from, p_to: query.to, p_group_by: query.group_by, p_user_id: query.user_id,
  }).range(offset, offset + DB_PAGE - 1))

  const rows = await loadPage(0)
  while (rows.length > 0 && rows.length % DB_PAGE === 0) {
    const next = await loadPage(rows.length)
    if (next.length === 0) break
    rows.push(...next)
  }
  return rows
}

export const reportRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get('/reports/summary', { preHandler: requireAdmin, schema: { querystring: reportQuery } }, async (request) => {
    const rows = await loadReport(request.db, request.query)
    const sum = (key: 'entries' | 'worked_minutes' | 'break_minutes' | 'overtime_minutes' | 'late_arrivals') =>
      rows.reduce((total, row) => total + row[key], 0)
    return {
      rows,
      totals: {
        entries: sum('entries'),
        worked_minutes: sum('worked_minutes'),
        break_minutes: sum('break_minutes'),
        overtime_minutes: sum('overtime_minutes'),
        late_arrivals: sum('late_arrivals'),
      },
    }
  })

  app.get('/reports/export', { preHandler: requireAdmin, schema: { querystring: reportQuery } }, async (request, reply) => {
    const { from, to, group_by } = request.query
    const hours = (minutes: number) => (minutes / 60).toFixed(2)
    const csv = toCsv([
      [group_by === 'day' ? 'Day' : `${group_by === 'week' ? 'Week' : 'Month'} starting`,
        'Employee', 'Entries', 'Worked hours', 'Break hours', 'Overtime hours', 'Late arrivals'],
      ...(await loadReport(request.db, request.query)).map((row) => [
        row.period, row.employee_name, row.entries,
        hours(row.worked_minutes), hours(row.break_minutes), hours(row.overtime_minutes), row.late_arrivals,
      ]),
    ])

    const name = `report-${group_by}-${from}-to-${to}.csv`
    const { error } = await adminClient.storage.from('exports')
      .upload(`${request.user.id}/${randomUUID()}-${name}`, Buffer.from(csv), { contentType: 'text/csv' })
    if (error) throw error

    return reply.type('text/csv; charset=utf-8').header('content-disposition', `attachment; filename="${name}"`).send(csv)
  })
}
