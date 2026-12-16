// Recreates the demo accounts with two full weeks of history plus this and next week's shifts.
// Safe to run again: it only deletes and recreates the accounts listed here.
import { APP_TIMEZONE, localDate } from '../src/config.js'
import type { TablesInsert } from '../src/database.types.js'
import { unwrap } from '../src/errors.js'
import { adminClient as db } from '../src/supabase.js'

const password = process.env.SEED_PASSWORD
if (!password) throw new Error('Set SEED_PASSWORD in .env first')

const ADMIN = { email: 'admin@timetracker.demo', name: 'Mona Hassan' }
const EMPLOYEES = [
  { email: 'employee@timetracker.demo', name: 'Ahmed Ali', location: 'Cairo HQ' },
  { email: 'sara@timetracker.demo', name: 'Sara Mahmoud', location: 'Cairo HQ' },
  { email: 'omar@timetracker.demo', name: 'Omar Khaled', location: 'Giza Warehouse' },
  { email: 'nour@timetracker.demo', name: 'Nour Ibrahim', location: 'Giza Warehouse' },
  { email: 'youssef@timetracker.demo', name: 'Youssef Adel', location: 'Alexandria Branch' },
]

const DAY_MS = 86_400_000
const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10)

/** Local company time -> UTC timestamp, daylight saving included. */
const at = (date: string, minutesAfterMidnight: number) => {
  const offset = new Intl.DateTimeFormat('en', { timeZone: APP_TIMEZONE, timeZoneName: 'longOffset' })
    .formatToParts(new Date(`${date}T12:00:00Z`)).find((part) => part.type === 'timeZoneName')!.value.slice(3) || '+00:00'
  return new Date(Date.parse(`${date}T00:00:00${offset}`) + minutesAfterMidnight * 60_000).toISOString()
}
const time = (hours: number, minutes = 0) => hours * 60 + minutes

const createAccount = async ({ email, name }: { email: string; name: string }) => {
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } })
  if (error) throw error
  return data.user.id
}

const { data: existing, error } = await db.auth.admin.listUsers({ perPage: 1000 })
if (error) throw error
// The admin goes last: corrected entries of the employees still point to that account.
for (const { email } of [...EMPLOYEES, ADMIN]) {
  const user = existing.users.find((candidate) => candidate.email === email)
  if (!user) continue
  const { error } = await db.auth.admin.deleteUser(user.id)
  if (error) throw error
}

const adminId = await createAccount(ADMIN)
unwrap(await db.from('profiles').update({ role: 'admin' }).eq('id', adminId))

const today = localDate(new Date())
const thisMonday = addDays(today, -((new Date(today).getUTCDay() + 6) % 7))
const workdays = [-2, -1, 0, 1].flatMap((week) => [0, 1, 2, 3, 4].map((day) => addDays(thisMonday, week * 7 + day)))

const shifts: (TablesInsert<'shifts'> & { id: string })[] = []
const entries: (TablesInsert<'time_entries'> & { id: string })[] = []
const breaks: TablesInsert<'breaks'>[] = []

for (const [person, employee] of EMPLOYEES.entries()) {
  const userId = await createAccount(employee)
  // Keep a shift today for the demo employee, even when recording on a weekend.
  const days = person === 0 && !workdays.includes(today) ? [...workdays, today] : workdays

  for (const [index, date] of days.entries()) {
    const shiftId = crypto.randomUUID()
    shifts.push({
      id: shiftId, user_id: userId, location: employee.location,
      planned_start: at(date, time(9)), planned_end: at(date, time(17, 30)),
    })
    if (date >= today) continue

    const entryId = crypto.randomUUID()
    const isLate = (index + person) % 6 === 2
    const staysLong = person === 2 ? index % 2 === 0 : (index + person) % 9 === 4
    const shortBreak = (index + person) % 8 === 5
    const clockIn = time(9) + (isLate ? 18 + person * 4 : -(index % 4) * 2)
    const clockOut = time(17, 30) + (staysLong ? 105 : (index + person) % 5)
    const isCorrected = index % 10 === 3 && person % 2 === 0

    entries.push({
      id: entryId, user_id: userId, shift_id: shiftId,
      clock_in: at(date, clockIn), clock_out: at(date, clockOut),
      status: isCorrected ? 'corrected' : date < addDays(thisMonday, -4) ? 'approved' : 'pending',
      corrected_by: isCorrected ? adminId : null,
      correction_note: isCorrected ? 'Forgot to clock out, confirmed with the team lead' : null,
    })
    breaks.push({
      time_entry_id: entryId,
      start_at: at(date, time(13)), end_at: at(date, time(13, shortBreak ? 15 : 30)),
    })
  }
}

unwrap(await db.from('shifts').insert(shifts))
unwrap(await db.from('time_entries').insert(entries))
unwrap(await db.from('breaks').insert(breaks))

console.log(`Seeded ${EMPLOYEES.length} employees, ${shifts.length} shifts and ${entries.length} time entries.`)
console.log(`Admin: ${ADMIN.email} · Employee: ${EMPLOYEES[0]!.email} · Password: SEED_PASSWORD from .env`)
