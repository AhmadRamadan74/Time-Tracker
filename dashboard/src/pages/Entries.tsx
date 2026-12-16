import { Check, ChevronLeft, ChevronRight, Pencil, SearchX } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { CorrectEntryDialog } from '../components/CorrectEntryDialog.tsx'
import { Badge, Button, Card, EmptyState, EntryStatusBadge, ErrorState, Field, IconButton, Input, PageHeader, Select, Skeleton } from '../components/ui.tsx'
import { useApproveEntry, useEmployees, useEntries } from '../lib/queries.ts'
import { formatClock, formatDate, formatDuration, formatMinutes } from '../lib/time.ts'
import type { TimeEntry } from '../lib/types.ts'

const PAGE_SIZE = 15

export const EntriesPage = () => {
  // The filters live in the URL, so a filtered list survives a reload and can be shared.
  const [params, setParams] = useSearchParams()
  const filter = (key: string) => params.get(key) ?? ''
  const page = Number(params.get('page')) || 1
  const [correcting, setCorrecting] = useState<TimeEntry | null>(null)
  const employees = useEmployees()
  const { data, error, refetch, isPlaceholderData } = useEntries({
    user_id: filter('user_id'), from: filter('from'), to: filter('to'), status: filter('status'), page, limit: PAGE_SIZE,
  })

  const update = (key: string, value: string) => setParams((current) => {
    const next = new URLSearchParams(current)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    return next
  }, { replace: true })

  const hasFilters = ['user_id', 'from', 'to', 'status'].some(filter)
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1

  return (
    <>
      <PageHeader title="Time entries" subtitle="Approve finished entries or correct their times." />
      <Card className="flex flex-wrap items-end gap-4 p-5">
        <Field label="Employee" className="min-w-44 flex-1">
          <Select value={filter('user_id')} onChange={(event) => update('user_id', event.target.value)}>
            <option value="">Everyone</option>
            {employees.data?.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
          </Select>
        </Field>
        <Field label="Status" className="min-w-40 flex-1">
          <Select value={filter('status')} onChange={(event) => update('status', event.target.value)}>
            <option value="">Any status</option>
            <option value="open">Working now</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="corrected">Corrected</option>
          </Select>
        </Field>
        <Field label="From" className="min-w-36 flex-1"><Input type="date" max={filter('to')} value={filter('from')} onChange={(event) => update('from', event.target.value)} /></Field>
        <Field label="To" className="min-w-36 flex-1"><Input type="date" min={filter('from')} value={filter('to')} onChange={(event) => update('to', event.target.value)} /></Field>
        <Button kind="secondary" disabled={!hasFilters} onClick={() => setParams({}, { replace: true })}>Clear</Button>
      </Card>

      <Card className="overflow-hidden">
        {error && !data ? <ErrorState error={error} onRetry={refetch} />
          : !data ? <div className="grid gap-3 p-5">{Array.from({ length: 8 }, (_, key) => <Skeleton key={key} className="h-11" />)}</div>
            : data.data.length === 0 ? <EmptyState icon={SearchX} title="No entries found" text={hasFilters ? 'Try a wider date range or another status.' : 'Entries appear here once employees clock in.'} />
              : (
                <>
                  <div className={`overflow-x-auto transition ${isPlaceholderData ? 'opacity-60' : ''}`}>
                    <EntriesTable entries={data.data} onCorrect={setCorrecting} />
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-3 text-sm text-muted">
                    <span>{data.total} {data.total === 1 ? 'entry' : 'entries'}</span>
                    <div className="flex items-center gap-3">
                      <span>Page {page} of {pages}</span>
                      <IconButton label="Previous page" icon={ChevronLeft} disabled={page <= 1} onClick={() => update('page', String(page - 1))} />
                      <IconButton label="Next page" icon={ChevronRight} disabled={page >= pages} onClick={() => update('page', String(page + 1))} />
                    </div>
                  </div>
                </>
              )}
      </Card>
      {correcting && <CorrectEntryDialog entry={correcting} onClose={() => setCorrecting(null)} />}
    </>
  )
}

const EntriesTable = ({ entries, onCorrect }: { entries: TimeEntry[]; onCorrect: (entry: TimeEntry) => void }) => {
  const approve = useApproveEntry()
  return (
    <table className="w-full min-w-[900px] text-left">
      <thead className="border-b border-line text-sm text-muted">
        <tr>
          {['Employee', 'Date', 'In – out', 'Break', 'Worked', 'Notes', 'Status'].map((label) => <th key={label} scope="col" className="px-3 py-3 font-medium first:pl-5">{label}</th>)}
          <th scope="col" className="py-3 pr-5 pl-3"><span className="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {entries.map((entry) => (
          <tr key={entry.id} className="hover:bg-canvas/60">
            <td className="py-3 pr-3 pl-5 font-medium whitespace-nowrap">{entry.employee_name}</td>
            <td className="px-3 py-3 whitespace-nowrap">{formatDate(entry.work_date, { weekday: 'short', day: 'numeric', month: 'short' })}</td>
            <td className="px-3 py-3 whitespace-nowrap tabular-nums">{formatClock(entry.clock_in)} – {entry.clock_out ? formatClock(entry.clock_out) : 'now'}</td>
            <td className="px-3 py-3 whitespace-nowrap tabular-nums">{entry.break_minutes} min</td>
            <td className="px-3 py-3 font-semibold whitespace-nowrap tabular-nums">{entry.worked_minutes === null ? '–' : formatDuration(entry.worked_minutes)}</td>
            <td className="px-3 py-3">
              <div className="flex flex-wrap gap-1.5">
                {entry.overtime_minutes > 0 && <Badge tone="success">+{formatMinutes(entry.overtime_minutes)} overtime</Badge>}
                {entry.late_minutes > 0 && <Badge tone="warning">{formatMinutes(entry.late_minutes)} late</Badge>}
                {entry.missing_break_minutes > 0 && <Badge tone="danger">Break {entry.missing_break_minutes} min short</Badge>}
              </div>
              {entry.correction_note && <p className="mt-1 max-w-64 text-sm text-muted">{entry.correction_note}</p>}
            </td>
            <td className="px-3 py-3"><EntryStatusBadge entry={entry} /></td>
            <td className="py-3 pr-5 pl-3">
              <div className="flex justify-end gap-2">
                {entry.status === 'pending' && entry.clock_out && (
                  <Button size="sm" icon={Check} loading={approve.isPending && approve.variables.id === entry.id} onClick={() => approve.mutate(entry)}>Approve</Button>
                )}
                <Button size="sm" kind="secondary" icon={Pencil} onClick={() => onCorrect(entry)}>Correct</Button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
