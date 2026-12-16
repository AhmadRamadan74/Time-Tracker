import { useMutation } from '@tanstack/react-query'
import { ChartColumn, Download } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { HoursChart } from '../components/HoursChart.tsx'
import { Button, Card, EmptyState, ErrorState, Field, Input, PageHeader, Select, Skeleton } from '../components/ui.tsx'
import { downloadFile } from '../lib/api.ts'
import { useEmployees, useReport, type ReportFilters } from '../lib/queries.ts'
import { addDays, formatDuration, formatPeriod, localDate, weekStart } from '../lib/time.ts'
import type { GroupBy, Report } from '../lib/types.ts'

const presets = (today: string) => {
  const monday = weekStart(today)
  return [
    { label: 'This week', from: monday, to: addDays(monday, 6), group_by: 'day' },
    { label: 'Last week', from: addDays(monday, -7), to: addDays(monday, -1), group_by: 'day' },
    { label: 'Last 4 weeks', from: addDays(monday, -21), to: addDays(monday, 6), group_by: 'week' },
    { label: 'This year', from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31`, group_by: 'month' },
  ] as const
}

export const ReportsPage = () => {
  const options = presets(localDate(Date.now()))
  const [filters, setFilters] = useState<ReportFilters>(() => {
    const { from, to, group_by } = options[0]
    return { from, to, group_by }
  })
  const employees = useEmployees()
  const report = useReport(filters)
  const exportCsv = useMutation({
    mutationFn: () => downloadFile('/reports/export', filters, `report-${filters.group_by}-${filters.from}-to-${filters.to}.csv`),
    onSuccess: () => toast.success('Report downloaded'),
  })
  const update = (change: Partial<ReportFilters>) => setFilters({ ...filters, ...change })

  return (
    <>
      <PageHeader title="Reports" subtitle="Hours, overtime and late arrivals.">
        <Button icon={Download} loading={exportCsv.isPending} disabled={!report.data?.rows.length} onClick={() => exportCsv.mutate()}>Export CSV</Button>
      </PageHeader>
      <Card className="grid gap-4 p-5">
        <div className="flex flex-wrap gap-2">
          {options.map(({ label, ...range }) => {
            const isActive = range.from === filters.from && range.to === filters.to && range.group_by === filters.group_by
            return (
              <button
                key={label}
                type="button"
                aria-pressed={isActive}
                onClick={() => update(range)}
                className={`h-9 rounded-full px-4 text-sm font-medium transition ${isActive ? 'bg-primary text-on-primary' : 'border border-line hover:bg-canvas'}`}
              >
                {label}
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap gap-4">
          {/* An emptied date field keeps the last valid date: the report needs both ends. */}
          <Field label="From" className="min-w-36 flex-1"><Input type="date" max={filters.to} value={filters.from} onChange={(event) => event.target.value && update({ from: event.target.value })} /></Field>
          <Field label="To" className="min-w-36 flex-1"><Input type="date" min={filters.from} value={filters.to} onChange={(event) => event.target.value && update({ to: event.target.value })} /></Field>
          <Field label="Group by" className="min-w-32 flex-1">
            <Select value={filters.group_by} onChange={(event) => update({ group_by: event.target.value as GroupBy })}>
              <option value="day">Day</option>
              <option value="week">Week</option>
              <option value="month">Month</option>
            </Select>
          </Field>
          <Field label="Employee" className="min-w-44 flex-1">
            <Select value={filters.user_id ?? ''} onChange={(event) => update({ user_id: event.target.value || undefined })}>
              <option value="">Everyone</option>
              {employees.data?.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
            </Select>
          </Field>
        </div>
      </Card>
      {report.error && !report.isPlaceholderData ? <Card><ErrorState error={report.error} onRetry={report.refetch} /></Card>
        : !report.data ? <><Skeleton className="h-24" /><Skeleton className="h-80" /><Skeleton className="h-64" /></>
          : report.data.rows.length === 0 ? <Card><EmptyState icon={ChartColumn} title="No hours in this period" text="Pick another period or employee." /></Card>
            : <div className={`grid gap-6 transition ${report.isPlaceholderData ? 'opacity-60' : ''}`}><ReportContent report={report.data} filters={filters} /></div>}
    </>
  )
}

const ReportContent = ({ report: { rows, totals }, filters }: { report: Report; filters: ReportFilters }) => (
  <>
    <Card className="grid grid-cols-2 gap-y-5 p-5 md:grid-cols-4">
      {[
        ['Worked', formatDuration(totals.worked_minutes)],
        ['Overtime', formatDuration(totals.overtime_minutes)],
        ['Breaks', formatDuration(totals.break_minutes)],
        ['Late arrivals', totals.late_arrivals],
      ].map(([label, value]) => (
        <div key={label}>
          <p className="text-sm text-muted">{label}</p>
          <p className="text-2xl font-bold tracking-tight">{value}</p>
        </div>
      ))}
    </Card>
    <Card className="p-5"><HoursChart rows={rows} from={filters.from} to={filters.to} groupBy={filters.group_by} /></Card>
    <Card className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left">
        <thead className="border-b border-line text-sm text-muted">
          <tr>
            <th scope="col" className="px-5 py-3 font-medium capitalize">{filters.group_by}</th>
            <th scope="col" className="px-3 py-3 font-medium">Employee</th>
            {['Entries', 'Worked', 'Breaks', 'Overtime', 'Late'].map((label) => <th key={label} scope="col" className="px-3 py-3 text-right font-medium last:pr-5">{label}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-line tabular-nums">
          {rows.map((row) => (
            <tr key={`${row.period}-${row.user_id}`} className="hover:bg-canvas/60">
              <td className="px-5 py-3 whitespace-nowrap">{formatPeriod(row.period, filters.group_by)}</td>
              <td className="px-3 py-3 font-medium whitespace-nowrap">{row.employee_name}</td>
              <td className="px-3 py-3 text-right">{row.entries}</td>
              <td className="px-3 py-3 text-right font-semibold">{formatDuration(row.worked_minutes)}</td>
              <td className="px-3 py-3 text-right">{formatDuration(row.break_minutes)}</td>
              <td className="px-3 py-3 text-right">{row.overtime_minutes ? formatDuration(row.overtime_minutes) : '–'}</td>
              <td className="py-3 pr-5 pl-3 text-right">{row.late_arrivals || '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  </>
)
