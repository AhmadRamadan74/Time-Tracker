import { useState, type FormEvent } from 'react'
import { useCorrectEntry } from '../lib/queries.ts'   
import { formatDate, fromLocalInput, toLocalInput } from '../lib/time.ts'
import type { TimeEntry } from '../lib/types.ts'
import { Button, Dialog, Field, Input, Notice, Textarea } from './ui.tsx'

export const CorrectEntryDialog = ({ entry, onClose }: { entry: TimeEntry; onClose: () => void }) => {
  const original = { clockIn: toLocalInput(entry.clock_in), clockOut: entry.clock_out ? toLocalInput(entry.clock_out) : '' }
  const [clockIn, setClockIn] = useState(original.clockIn)
  const [clockOut, setClockOut] = useState(original.clockOut)
  const [note, setNote] = useState('')
  const correct = useCorrectEntry()
  const hasChanged = clockIn !== original.clockIn || clockOut !== original.clockOut
  const latest = toLocalInput(Date.now())

  const submit = (event: FormEvent) => {
    event.preventDefault()
    correct.mutate({
      id: entry.id,
      note: note.trim(),
      // Send only what changed: the inputs have no seconds, so the other time would lose its own.
      clock_in: clockIn !== original.clockIn ? fromLocalInput(clockIn) : undefined,
      clock_out: clockOut !== original.clockOut ? fromLocalInput(clockOut) : undefined,
    }, { onSuccess: onClose })
  }

  return (
    <Dialog title="Correct time entry" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        <p className="text-muted">
          {entry.employee_name} · {formatDate(entry.work_date, { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        {!entry.clock_out && <Notice tone="info">Still clocked in. Set a clock-out time to close this entry.</Notice>}
        <Field label="Clock in"><Input type="datetime-local" required max={latest} value={clockIn} onChange={(event) => setClockIn(event.target.value)} /></Field>
        <Field label="Clock out"><Input type="datetime-local" required min={clockIn} max={latest} value={clockOut} onChange={(event) => setClockOut(event.target.value)} /></Field>
        <Field label="Reason (the employee sees this)">
          <Textarea required minLength={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Forgot to clock out" />
        </Field>
        {correct.error && <Notice tone="danger">{correct.error.message}</Notice>}
        <div className="flex justify-end gap-3">
          <Button kind="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={correct.isPending} disabled={!hasChanged || note.trim().length < 3}>Save correction</Button>
        </div>
      </form>
    </Dialog>
  )
}
