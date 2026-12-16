import { useState, type FormEvent } from 'react'
import { useSaveShift } from '../lib/queries.ts'
import { addDays, formatClock, fromLocalInput } from '../lib/time.ts'
import type { Employee, Shift } from '../lib/types.ts'
import { Button, Dialog, Field, Input, Notice, Select } from './ui.tsx'

export type ShiftDraft = { shift?: Shift; userId: string; date: string }
type Props = { draft: ShiftDraft; employees: Employee[]; locations: string[]; onClose: () => void }

export const ShiftDialog = ({ draft, employees, locations, onClose }: Props) => {
  const { shift } = draft
  const [userId, setUserId] = useState(draft.userId)
  const [date, setDate] = useState(draft.date)
  const [start, setStart] = useState(shift ? formatClock(shift.planned_start) : '09:00')
  const [end, setEnd] = useState(shift ? formatClock(shift.planned_end) : '17:30')
  const [location, setLocation] = useState(shift?.location ?? locations[0] ?? '')
  const save = useSaveShift()
  const isCancelled = shift?.status === 'cancelled'
  const endsNextDay = end <= start

  const submit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate({
      id: shift?.id,
      user_id: userId,
      planned_start: fromLocalInput(`${date}T${start}`),
      planned_end: fromLocalInput(`${endsNextDay ? addDays(date, 1) : date}T${end}`),
      location: location.trim(),
      ...(isCancelled && { status: 'planned' as const }),
    }, { onSuccess: onClose })
  }

  return (
    <Dialog title={shift ? 'Edit shift' : 'Plan a shift'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        {isCancelled && <Notice tone="warning">This shift is cancelled. Saving plans it again.</Notice>}
        <Field label="Employee">
          <Select required value={userId} onChange={(event) => setUserId(event.target.value)}>
            <option value="" disabled>Choose an employee</option>
            {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
          </Select>
        </Field>
        <Field label="Date"><Input type="date" required value={date} onChange={(event) => setDate(event.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Start"><Input type="time" required value={start} onChange={(event) => setStart(event.target.value)} /></Field>
          <Field label={endsNextDay ? 'End (next day)' : 'End'}><Input type="time" required value={end} onChange={(event) => setEnd(event.target.value)} /></Field>
        </div>
        <Field label="Location">
          <Input required maxLength={120} list="locations" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Cairo HQ" />
          <datalist id="locations">{locations.map((item) => <option key={item} value={item} />)}</datalist>
        </Field>
        {save.error && <Notice tone="danger">{save.error.message}</Notice>}
        <div className="flex flex-wrap justify-end gap-3">
          {shift && !isCancelled && (
            <Button kind="danger" className="mr-auto" disabled={save.isPending} onClick={() => save.mutate({ id: shift.id, status: 'cancelled' }, { onSuccess: onClose })}>
              Cancel shift
            </Button>
          )}
          <Button kind="secondary" onClick={onClose}>Close</Button>
          <Button type="submit" loading={save.isPending}>{shift ? 'Save' : 'Plan shift'}</Button>
        </div>
      </form>
    </Dialog>
  )
}
