export type Profile = {
  id: string
  name: string
  email: string
  role: 'employee' | 'manager' | 'admin'
  avatar_url: string | null
}

export type Employee = Omit<Profile, 'email'> & { weekly_target_hours: number }

export type Shift = {
  id: string
  user_id: string
  planned_start: string
  planned_end: string
  shift_date: string
  location: string
  status: 'planned' | 'cancelled'
}

export type EntryStatus = 'pending' | 'approved' | 'corrected'

export type TimeEntry = {
  id: string
  user_id: string
  employee_name: string
  clock_in: string
  clock_out: string | null
  work_date: string
  status: EntryStatus
  correction_note: string | null
  location: string | null
  breaks: { id: string; start_at: string; end_at: string | null }[]
  break_minutes: number
  /** null while the employee is still clocked in */
  worked_minutes: number | null
  late_minutes: number
  overtime_minutes: number
  missing_break_minutes: number
}

export type GroupBy = 'day' | 'week' | 'month'

export type ReportRow = {
  period: string
  user_id: string
  employee_name: string
  entries: number
  worked_minutes: number
  break_minutes: number
  overtime_minutes: number
  late_arrivals: number
}

export type Report = {
  rows: ReportRow[]
  totals: Pick<ReportRow, 'entries' | 'worked_minutes' | 'break_minutes' | 'overtime_minutes' | 'late_arrivals'>
}

export type Page<T> = { data: T[]; page: number; limit: number; total: number }
