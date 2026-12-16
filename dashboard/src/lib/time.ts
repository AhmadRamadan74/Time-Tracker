import type { GroupBy } from './types.ts'

// The API cuts days and weeks in the company timezone, so the dashboard shows and edits times in it too.
const TIMEZONE = 'Africa/Cairo'
const DAY_MS = 86_400_000

const wallClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

/** A moment as company wall-clock time, in the format of <input type="datetime-local">: "2026-12-16T09:15" */
export const toLocalInput = (moment: string | number) => {
  const parts = Object.fromEntries(wallClock.formatToParts(new Date(moment)).map((part) => [part.type, part.value]))
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}

/** The reverse: company wall-clock time to a UTC timestamp, daylight saving included. */
export const fromLocalInput = (value: string) => {
  const wall = Date.parse(`${value}Z`)
  const offsetAt = (moment: number) => Date.parse(`${toLocalInput(moment)}Z`) - moment
  // The first guess can land on the wrong side of a clock change; the second one settles it.
  return new Date(wall - offsetAt(wall - offsetAt(wall))).toISOString()
}

export const localDate = (moment: number) => toLocalInput(moment).slice(0, 10)
export const formatClock = (moment: string) => toLocalInput(moment).slice(11)

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10)

/** Monday of the week a date falls in. */
export const weekStart = (date: string) => addDays(date, -((new Date(date).getUTCDay() + 6) % 7))

/** Formats a calendar date. Dates are parsed as UTC, so they are printed as UTC too. */
export const formatDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(new Date(date))

/** "14 Dec – 20 Dec" */
export const formatWeek = (monday: string) =>
  [monday, addDays(monday, 6)].map((date) => formatDate(date, { day: 'numeric', month: 'short' })).join(' – ')

/** "7h 05m" */
export const formatDuration = (minutes: number) =>
  `${Math.floor(minutes / 60)}h ${String(Math.floor(minutes % 60)).padStart(2, '0')}m`

/** "18 min", or "2h 05m" from one hour on */
export const formatMinutes = (minutes: number) => (minutes < 60 ? `${minutes} min` : formatDuration(minutes))

const periodStart = (date: string, groupBy: GroupBy) =>
  groupBy === 'day' ? date : groupBy === 'week' ? weekStart(date) : `${date.slice(0, 7)}-01`

/** First day of every period a report covers, so that periods without entries still show up as gaps. */
export const periodsBetween = (from: string, to: string, groupBy: GroupBy) => {
  const periods = new Set<string>()
  for (let date = from; date <= to; date = addDays(date, 1)) periods.add(periodStart(date, groupBy))
  return [...periods]
}

export const formatPeriod = (period: string, groupBy: GroupBy) =>
  groupBy === 'day' ? formatDate(period, { weekday: 'short', day: 'numeric', month: 'short' })
    : groupBy === 'week' ? formatWeek(period)
      : formatDate(period, { month: 'long', year: 'numeric' })
