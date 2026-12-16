import type { FastifyPluginAsync } from 'fastify'
import { authenticate, requireAdmin } from '../auth.js'
import { unwrap } from '../errors.js'

export const employeeRoutes: FastifyPluginAsync = async (app) => {
  // For the dashboard's employee filters and the shift planner.
  app.get('/employees', { preHandler: requireAdmin }, async (request) =>
    unwrap(await request.db.from('profiles').select('id, name, role, weekly_target_hours, avatar_url').order('name')))

  // Shown in the mobile app next to the running timer.
  app.get('/break-rules', { preHandler: authenticate }, async (request) =>
    unwrap(await request.db.from('break_rules').select().order('min_work_minutes')))
}
