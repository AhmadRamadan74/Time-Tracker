import { AlarmClock, CircleCheck, Hourglass, TrendingUp, Users, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Avatar, Badge, Button, Card, EmptyState, ErrorState, PageHeader, Skeleton } from '../components/ui.tsx'
import { useApproveEntry, useEmployees, useEntries, useLiveEntries, useOpenEntries, useReport } from '../lib/queries.ts'
import { addDays, formatClock, formatDate, formatDuration, formatMinutes, localDate, weekStart } from '../lib/time.ts'
import type { TimeEntry } from '../lib/types.ts'

const useNow = (intervalMs: number) => {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])
  return now
}

export const OverviewPage = () => {
  const now = useNow(10_000)
  const today = localDate(now)
  const monday = weekStart(today)
  const isLive = useLiveEntries()
  const open = useOpenEntries()
  const week = useReport({ from: monday, to: addDays(monday, 6), group_by: 'week' })
  const day = useReport({ from: today, to: today, group_by: 'day' })

  return (
    <>
      <PageHeader title="Dashboard" subtitle={formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Users} label="Clocked in now" value={open.data?.length} error={open.error} />
        <Kpi icon={Hourglass} label="Hours this week" value={week.data && formatDuration(week.data.totals.worked_minutes)} error={week.error} />
        <Kpi icon={TrendingUp} label="Overtime this week" value={week.data && formatDuration(week.data.totals.overtime_minutes)} error={week.error} />
        <Kpi icon={AlarmClock} label="Late arrivals today" value={day.data?.totals.late_arrivals} error={day.error} />
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Panel title="Working now" aside={(
          <span className="flex items-center gap-2 text-sm text-muted">
            <i className={`size-2 rounded-full ${isLive ? 'bg-primary' : 'bg-line'}`} />{isLive ? 'Live' : 'Updates every 30 s'}
          </span>
        )}>
          {open.data ? <WorkingNow entries={open.data} now={now} />
            : open.error ? <ErrorState error={open.error} onRetry={open.refetch} /> : <ListSkeleton />}
        </Panel>
        <Panel title="Waiting for review" aside={<Link to="/entries?status=pending" className="text-sm font-semibold text-primary hover:underline">See all</Link>}>
          <WaitingForReview />
        </Panel>
      </div>
    </>
  )
}

type KpiProps = { icon: LucideIcon; label: string; value: string | number | undefined; error: Error | null }
const Kpi = ({ icon: Icon, label, value, error }: KpiProps) => (
  <Card className="flex items-center gap-4 p-5">
    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><Icon className="size-5" aria-hidden /></span>
    <div className="min-w-0 flex-1">
      <p className="text-sm text-muted">{label}</p>
      {value === undefined && !error
        ? <Skeleton className="mt-1 h-7 w-20 rounded-lg" />
        : <p className="text-2xl font-bold tracking-tight">{value ?? '–'}</p>}
    </div>
  </Card>
)

const Panel = ({ title, aside, children }: { title: string; aside: ReactNode; children: ReactNode }) => (
  <Card>
    <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
      <h2 className="font-semibold">{title}</h2>
      {aside}
    </div>
    {children}
  </Card>
)

const ListSkeleton = () => <div className="grid gap-3 p-5">{[0, 1, 2].map((key) => <Skeleton key={key} className="h-12" />)}</div>

const useAvatar = () => {
  const { data } = useEmployees()
  return (userId: string) => data?.find((employee) => employee.id === userId)?.avatar_url
}

const WorkingNow = ({ entries, now }: { entries: TimeEntry[]; now: number }) => {
  const avatarOf = useAvatar()
  if (entries.length === 0) return <EmptyState icon={Users} title="Nobody is clocked in" text="People appear here the moment they clock in on their phone." />
  return (
    <ul className="divide-y divide-line">
      {entries.map((entry) => {
        const isOnBreak = entry.breaks.some((item) => !item.end_at)
        return (
          <li key={entry.id} className="flex items-center gap-4 px-5 py-3">
            <Avatar name={entry.employee_name} url={avatarOf(entry.user_id)} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{entry.employee_name}</p>
              <p className="truncate text-sm text-muted">{entry.location ?? 'No shift planned'} · since {formatClock(entry.clock_in)}</p>
            </div>
            {entry.late_minutes > 0 && <Badge tone="warning">{formatMinutes(entry.late_minutes)} late</Badge>}
            {isOnBreak ? <Badge tone="info">On break</Badge>
              : <span className="font-semibold tabular-nums">{formatDuration(Math.max(0, (now - Date.parse(entry.clock_in)) / 60_000 - entry.break_minutes))}</span>}
          </li>
        )
      })}
    </ul>
  )
}

const WaitingForReview = () => {
  const { data, error, refetch } = useEntries({ status: 'pending', limit: 6 })
  const approve = useApproveEntry()
  const avatarOf = useAvatar()
  if (!data) return error ? <ErrorState error={error} onRetry={refetch} /> : <ListSkeleton />
  if (data.total === 0) return <EmptyState icon={CircleCheck} title="All caught up" text="Finished entries wait here until you approve or correct them." />
  return (
    <ul className="divide-y divide-line">
      {data.data.map((entry) => (
        <li key={entry.id} className="flex items-center gap-4 px-5 py-3">
          <Avatar name={entry.employee_name} url={avatarOf(entry.user_id)} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{entry.employee_name}</p>
            <p className="truncate text-sm text-muted">{formatDate(entry.work_date, { weekday: 'short', day: 'numeric', month: 'short' })} · {formatDuration(entry.worked_minutes ?? 0)}</p>
          </div>
          <Button size="sm" kind="secondary" loading={approve.isPending && approve.variables.id === entry.id} onClick={() => approve.mutate(entry)}>Approve</Button>
        </li>
      ))}
    </ul>
  )
}
