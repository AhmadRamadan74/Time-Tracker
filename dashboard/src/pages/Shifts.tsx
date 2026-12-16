import { ChevronLeft, ChevronRight, Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { ShiftDialog, type ShiftDraft } from '../components/ShiftDialog.tsx'
import { Avatar, Button, Card, EmptyState, ErrorState, IconButton, PageHeader, Skeleton } from '../components/ui.tsx'
import { useEmployees, useShifts } from '../lib/queries.ts'
import { addDays, formatClock, formatDate, formatDuration, formatWeek, localDate, weekStart } from '../lib/time.ts'
import type { Employee, Shift } from '../lib/types.ts'

export const ShiftsPage = () => {
  const today = localDate(Date.now())
  const [monday, setMonday] = useState(weekStart(today))
  const [draft, setDraft] = useState<ShiftDraft | null>(null)
  const employees = useEmployees()
  const shifts = useShifts(monday, addDays(monday, 6))
  const error = employees.error ?? shifts.error
  // Admins run the planner; everyone else can be planned.
  const staff = employees.data?.filter((employee) => employee.role !== 'admin')
  const locations = [...new Set(shifts.data?.map((shift) => shift.location))]

  return (
    <>
      <PageHeader title="Shifts" subtitle={formatWeek(monday)}>
        <div className="flex gap-2">
          <IconButton label="Previous week" icon={ChevronLeft} onClick={() => setMonday(addDays(monday, -7))} />
          <Button kind="secondary" className="h-10" onClick={() => setMonday(weekStart(today))}>This week</Button>
          <IconButton label="Next week" icon={ChevronRight} onClick={() => setMonday(addDays(monday, 7))} />
        </div>
        <Button icon={Plus} disabled={!staff?.length} onClick={() => setDraft({ userId: '', date: today > monday ? today : monday })}>Plan shift</Button>
      </PageHeader>
      <Card className="overflow-hidden">
        {error && !(staff && shifts.data) ? <ErrorState error={error} onRetry={() => { void employees.refetch(); void shifts.refetch() }} />
          : !staff || !shifts.data ? <div className="grid gap-3 p-5">{Array.from({ length: 5 }, (_, key) => <Skeleton key={key} className="h-16" />)}</div>
            : staff.length === 0 ? <EmptyState icon={Users} title="No employees yet" text="Employees appear here after they register in the mobile app." />
              : <div className="overflow-x-auto"><Planner monday={monday} today={today} staff={staff} shifts={shifts.data} onOpen={setDraft} /></div>}
      </Card>
      {draft && staff && <ShiftDialog draft={draft} employees={staff} locations={locations} onClose={() => setDraft(null)} />}
    </>
  )
}

type PlannerProps = { monday: string; today: string; staff: Employee[]; shifts: Shift[]; onOpen: (draft: ShiftDraft) => void }
const Planner = ({ monday, today, staff, shifts, onOpen }: PlannerProps) => {
  const days = [0, 1, 2, 3, 4, 5, 6].map((index) => addDays(monday, index))
  const plannedMinutes = (userId: string) => shifts
    .filter((shift) => shift.user_id === userId && shift.status === 'planned')
    .reduce((total, shift) => total + (Date.parse(shift.planned_end) - Date.parse(shift.planned_start)) / 60_000, 0)

  return (
    <table className="w-full min-w-[1040px] table-fixed text-left">
      <thead className="border-b border-line text-sm">
        <tr>
          <th scope="col" className="w-52 px-5 py-3 font-medium text-muted">Employee</th>
          {days.map((day) => (
            <th key={day} scope="col" className={`px-2 py-3 font-medium ${day === today ? 'text-primary' : 'text-muted'}`}>
              {formatDate(day, { weekday: 'short', day: 'numeric' })}{day === today && ' · today'}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {staff.map((employee) => (
          <tr key={employee.id}>
            <th scope="row" className="px-5 py-3 font-medium">
              <div className="flex items-center gap-3">
                <Avatar name={employee.name} url={employee.avatar_url} />
                <div className="min-w-0">
                  <p className="truncate">{employee.name}</p>
                  <p className="text-[13px] font-normal text-muted">{formatDuration(plannedMinutes(employee.id))}</p>
                </div>
              </div>
            </th>
            {days.map((day) => (
              <td key={day} className="h-20 p-1.5 align-top">
                <div className="grid h-full grid-cols-1 gap-1.5">
                  {shifts.filter((shift) => shift.user_id === employee.id && shift.shift_date === day).map((shift) => (
                    <ShiftChip key={shift.id} shift={shift} onClick={() => onOpen({ shift, userId: employee.id, date: day })} />
                  ))}
                  {!shifts.some((shift) => shift.user_id === employee.id && shift.shift_date === day && shift.status === 'planned') && (
                    <button
                      type="button"
                      aria-label={`Plan a shift for ${employee.name} on ${formatDate(day, { weekday: 'long' })}`}
                      onClick={() => onOpen({ userId: employee.id, date: day })}
                      className="grid min-h-8 place-items-center rounded-xl border border-dashed border-line text-muted opacity-60 transition hover:border-primary hover:text-primary hover:opacity-100 focus-visible:opacity-100"
                    >
                      <Plus className="size-4" aria-hidden />
                    </button>
                  )}
                </div>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const ShiftChip = ({ shift, onClick }: { shift: Shift; onClick: () => void }) => {
  const isCancelled = shift.status === 'cancelled'
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${shift.location}${isCancelled ? ' (cancelled)' : ''}`}
      className={`rounded-xl px-2.5 py-2 text-left text-[13px] transition hover:brightness-95 ${isCancelled ? 'bg-danger-soft text-danger' : 'bg-primary-soft text-primary'}`}
    >
      <span className={`block font-semibold whitespace-nowrap tabular-nums ${isCancelled ? 'line-through' : ''}`}>{formatClock(shift.planned_start)}–{formatClock(shift.planned_end)}</span>
      <span className="block truncate">{isCancelled ? 'Cancelled' : shift.location}</span>
    </button>
  )
}
