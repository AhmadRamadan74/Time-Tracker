// End-to-end checks against the Supabase project in .env. Creates throwaway users and deletes them afterwards.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import type { InjectOptions } from 'fastify'
import { buildApp } from '../src/build-app.js'
import { localDate } from '../src/config.js'
import { toCsv } from '../src/csv.js'
import { adminClient, createUserClient } from '../src/supabase.js'

const app = await buildApp()
const password = crypto.randomUUID()
const hoursFromNow = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString()

const createUser = async (name: string, role?: 'admin') => {
  const email = `test-${crypto.randomUUID()}@timetracker.demo`
  const { data, error } = await adminClient.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { name, role: 'admin' }, // a self-declared role must be ignored
  })
  if (error) throw error
  if (role) await adminClient.from('profiles').update({ role }).eq('id', data.user.id).throwOnError()
  const login = await app.inject({ method: 'POST', url: '/auth/login', payload: { email, password } })
  assert.equal(login.statusCode, 200, login.body)
  return { id: data.user.id, email, token: login.json().access_token as string }
}
type User = Awaited<ReturnType<typeof createUser>>

const call = async (user: User, method: InjectOptions['method'], url: string, payload?: object) => {
  const response = await app.inject({ method, url, payload, headers: { authorization: `Bearer ${user.token}` } })
  return { status: response.statusCode, body: response.json() }
}

let employee: User, colleague: User, admin: User

before(async () => {
  employee = await createUser('Test Employee')
  colleague = await createUser('Test Colleague')
  admin = await createUser('Test Admin', 'admin')
})

after(async () => {
  for (const user of [employee, colleague, admin]) if (user) await adminClient.auth.admin.deleteUser(user.id)
  await app.close()
})

test('errors share one format', async () => {
  const noToken = await app.inject({ url: '/auth/me' })
  assert.deepEqual(noToken.json(), { statusCode: 401, error: 'Unauthorized', message: 'Missing access token' })

  const badToken = await app.inject({ url: '/auth/me', headers: { authorization: 'Bearer nope' } })
  assert.equal(badToken.statusCode, 401)

  const invalid = await app.inject({ method: 'POST', url: '/auth/login', payload: { email: 'nope' } })
  assert.equal(invalid.statusCode, 400)
  assert.deepEqual(Object.keys(invalid.json()), ['statusCode', 'error', 'message'])

  const wrongPassword = await app.inject({ method: 'POST', url: '/auth/login', payload: { email: employee.email, password: 'x' } })
  assert.equal(wrongPassword.statusCode, 401)
})

test('roles: sign-up metadata cannot grant admin, employees are kept out of admin routes', async () => {
  assert.equal((await call(employee, 'GET', '/auth/me')).body.role, 'employee')
  assert.equal((await call(admin, 'GET', '/auth/me')).body.role, 'admin')
  for (const url of ['/shifts', '/time-entries', '/employees', '/reports/summary?from=2026-01-01&to=2026-01-31']) {
    assert.equal((await call(employee, 'GET', url)).status, 403, url)
  }
})

test('RLS: an employee talking to Supabase directly cannot write or read others', async () => {
  const db = createUserClient(employee.token)
  assert.equal((await db.from('time_entries').insert({ user_id: employee.id })).error?.code, '42501')
  assert.ok((await db.from('profiles').update({ role: 'admin' }).eq('id', employee.id)).error)
  assert.deepEqual((await db.from('profiles').select('id')).data, [{ id: employee.id }])
})

test('clock in, break, clock out, correct, approve', async () => {
  const shift = await call(admin, 'POST', '/shifts', {
    user_id: employee.id, planned_start: hoursFromNow(-1), planned_end: hoursFromNow(7), location: 'Cairo HQ',
  })
  assert.equal(shift.status, 201, JSON.stringify(shift.body))
  const overlapping = await call(admin, 'POST', '/shifts', {
    user_id: employee.id, planned_start: hoursFromNow(1), planned_end: hoursFromNow(2), location: 'Cairo HQ',
  })
  assert.equal(overlapping.status, 409)

  const started = await call(employee, 'POST', '/time-entries/clock-in')
  assert.equal(started.status, 201, JSON.stringify(started.body))
  assert.equal(started.body.shift_id, shift.body.id)
  assert.ok(started.body.late_minutes >= 60)
  const entryUrl = `/time-entries/${started.body.id}`
  assert.equal((await call(employee, 'POST', '/time-entries/clock-in')).status, 409)
  assert.equal((await call(admin, 'PATCH', `${entryUrl}/approve`)).status, 409, 'open entries cannot be approved')

  const pause = await call(employee, 'POST', `${entryUrl}/breaks`)
  assert.equal(pause.status, 201)
  assert.equal((await call(employee, 'POST', `${entryUrl}/breaks`)).status, 409)
  assert.equal((await call(colleague, 'POST', `${entryUrl}/breaks`)).status, 404)
  assert.equal((await call(colleague, 'PATCH', `/breaks/${pause.body.id}/end`)).status, 404)
  assert.equal((await call(employee, 'PATCH', `/breaks/${pause.body.id}/end`)).status, 200)
  assert.equal((await call(employee, 'PATCH', `/breaks/${pause.body.id}/end`)).status, 409)

  await call(employee, 'POST', `${entryUrl}/breaks`) // left running: clock-out has to end it
  const closed = await call(employee, 'POST', '/time-entries/clock-out')
  assert.equal(closed.status, 200)
  assert.equal(closed.body.status, 'pending')
  assert.ok(closed.body.breaks.every((item: { end_at: string | null }) => item.end_at))
  assert.equal((await call(employee, 'POST', '/time-entries/clock-out')).status, 409)

  assert.equal((await call(employee, 'PATCH', entryUrl, { clock_in: hoursFromNow(-9), note: 'please' })).status, 403)
  assert.equal((await call(admin, 'PATCH', entryUrl, { clock_in: hoursFromNow(-9) })).status, 400, 'the note is mandatory')
  const corrected = await call(admin, 'PATCH', entryUrl, { clock_in: hoursFromNow(-9), note: 'Phone was offline' })
  assert.equal(corrected.status, 200, JSON.stringify(corrected.body))
  assert.equal(corrected.body.status, 'corrected')
  assert.equal(corrected.body.worked_minutes, 540)
  assert.equal(corrected.body.missing_break_minutes, 30)
  assert.equal(corrected.body.late_minutes, 0)
  assert.equal((await call(admin, 'PATCH', `${entryUrl}/approve`)).status, 409)
  assert.equal((await call(employee, 'GET', '/time-entries/my?status=corrected')).body.total, 1)
  assert.equal((await call(colleague, 'GET', '/time-entries/my')).body.total, 0)
})

test('overtime is what exceeds the weekly target, and the report adds up', async () => {
  await adminClient.from('time_entries').insert([0, 1, 2, 3, 4].map((day) => ({
    user_id: colleague.id, // Monday to Friday, 9 hours each = 45 h against a 40 h target
    clock_in: `2026-03-0${2 + day}T07:00:00Z`,
    clock_out: `2026-03-0${2 + day}T16:00:00Z`,
  }))).throwOnError()

  const report = (groupBy: string) =>
    call(admin, 'GET', `/reports/summary?from=2026-03-01&to=2026-03-31&group_by=${groupBy}&user_id=${colleague.id}`)
  const week = await report('week')
  assert.equal(week.body.rows.length, 1)
  assert.equal(week.body.rows[0].period, '2026-03-02')
  assert.equal(week.body.totals.worked_minutes, 45 * 60)
  assert.equal(week.body.totals.overtime_minutes, 5 * 60)
  const day = await report('day')
  assert.deepEqual(day.body.rows.map((row: { overtime_minutes: number }) => row.overtime_minutes), [0, 0, 0, 0, 300])
  assert.equal((await report('year')).status, 400)

  const exported = await app.inject({
    url: `/reports/export?from=2026-03-01&to=2026-03-31&group_by=month&user_id=${colleague.id}`,
    headers: { authorization: `Bearer ${admin.token}` },
  })
  assert.match(exported.body, /2026-03-01,Test Colleague,5,45\.00,0\.00,5\.00,0/)
  const { data: files } = await adminClient.storage.from('exports').list(admin.id)
  assert.equal(files?.length, 1)
  await adminClient.storage.from('exports').remove(files!.map((file) => `${admin.id}/${file.name}`))
})

test('pure helpers: company timezone and CSV escaping', () => {
  assert.equal(localDate(new Date('2026-01-01T22:30:00Z')), '2026-01-02')
  assert.equal(toCsv([['=1+1', 'a,"b"', -5]]), '﻿\'=1+1,"a,""b""",-5\r\n')
})
