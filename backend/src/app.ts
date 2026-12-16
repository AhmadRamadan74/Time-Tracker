import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import Fastify, { type FastifyServerOptions } from 'fastify'
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod'
import { config } from './config.js'
import { registerErrorHandling } from './errors.js'
import { authRoutes } from './routes/auth.js'
import { employeeRoutes } from './routes/employees.js'
import { reportRoutes } from './routes/reports.js'
import { shiftRoutes } from './routes/shifts.js'
import { timeEntryRoutes } from './routes/time-entries.js'

export const buildApp = async (options: FastifyServerOptions = {}) => {
  const app = Fastify(options)
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)
  registerErrorHandling(app)

  await app.register(cors, { origin: config.CORS_ORIGINS, methods: ['GET', 'POST', 'PATCH', 'PUT'] })
  await app.register(rateLimit, { global: false })

  app.get('/health', async () => ({ status: 'ok' }))
  await app.register(authRoutes)
  await app.register(employeeRoutes)
  await app.register(shiftRoutes)
  await app.register(timeEntryRoutes)
  await app.register(reportRoutes)
  return app
}
