// Vercel only accepts an entry file that imports fastify itself.
import 'fastify'
import { buildApp } from './build-app.js'
import { config } from './config.js'

const app = await buildApp({ logger: true })
// 0.0.0.0 so a phone on the same Wi-Fi can reach it. Not awaited: on Vercel the promise never settles and the function would hang.
app.listen({ port: config.PORT, host: '0.0.0.0' })
