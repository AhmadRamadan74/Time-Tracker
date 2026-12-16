export type Profile = {
  id: string
  name: string
  email: string
  role: 'employee' | 'manager' | 'admin'
  weekly_target_hours: number
  avatar_url: string | null
}

export type Shift = {
  id: string
  planned_start: string
  planned_end: string
  shift_date: string
  location: string
  status: 'planned' | 'cancelled'
}

export type Break = { id: string; start_at: string; end_at: string | null }

export type TimeEntry = {
  id: string
  clock_in: string
  clock_out: string | null
  work_date: string
  status: 'pending' | 'approved' | 'corrected'
  correction_note: string | null
  planned_start: string | null
  planned_end: string | null
  location: string | null
  breaks: Break[]
  break_minutes: number
  /** null while the entry is still open */
  worked_minutes: number | null
  late_minutes: number
  overtime_minutes: number
  missing_break_minutes: number
}

export type BreakRule = { id: string; min_work_minutes: number; required_break_minutes: number }

export type Page<T> = { data: T[]; page: number; limit: number; total: number }
