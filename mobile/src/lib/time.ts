// The API cuts days and weeks in the company timezone, so the app shows times in it too.
const TIMEZONE = 'Africa/Cairo'
const DAY_MS = 86_400_000

const clockFormat = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit' })
const dateParts = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' })

/** "09:15" */
export const formatClock = (moment: string) => clockFormat.format(new Date(moment))

/** Calendar date (YYYY-MM-DD) of a moment in the company timezone. */
export const localDate = (moment: number) => {
  const parts = Object.fromEntries(dateParts.formatToParts(moment).map((part) => [part.type, part.value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10)

/** Monday of the week a date falls in. */
export const weekStart = (date: string) => addDays(date, -((new Date(date).getUTCDay() + 6) % 7))

/** Formats a calendar date. Dates are parsed as UTC, so they are printed as UTC too. */
export const formatDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(new Date(date))

/** "7h 05m" */
export const formatDuration = (minutes: number) =>
  `${Math.floor(minutes / 60)}h ${String(Math.floor(minutes % 60)).padStart(2, '0')}m`

/** "18 min", or "2h 05m" from one hour on */
export const formatMinutes = (minutes: number) => (minutes < 60 ? `${minutes} min` : formatDuration(minutes))

/** "07:05:09" */
export const formatTimer = (seconds: number) =>
  [seconds / 3600, (seconds / 60) % 60, seconds % 60].map((part) => String(Math.floor(part)).padStart(2, '0')).join(':')

/** Seconds between two moments. Never negative: the phone's clock can run slightly behind the server's. */
export const secondsBetween = (start: string, end: string | number) =>
  Math.max(0, (new Date(end).getTime() - Date.parse(start)) / 1000)
