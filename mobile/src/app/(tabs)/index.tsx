import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { ClockDial } from '../../components/ClockDial'
import { Sheet } from '../../components/Sheet'
import { Badge, Button, Card, ErrorState, Notice, Screen, Skeleton, Txt } from '../../components/ui'
import { missingBreak } from '../../lib/break-rules'
import { useBreakRules, useClockActions, useEntries, useOpenEntry, useProfile, useUpcomingShifts } from '../../lib/queries'
import { space, useTheme } from '../../lib/theme'
import { formatClock, formatDate, formatDuration, formatMinutes, formatTimer, localDate, secondsBetween } from '../../lib/time'
import type { BreakRule, TimeEntry } from '../../lib/types'

const DEFAULT_SHIFT_MINUTES = 8 * 60

const useNow = () => {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}

const breakSecondsOf = (entry: TimeEntry, now: number) =>
  entry.breaks.reduce((total, item) => total + secondsBetween(item.start_at, item.end_at ?? now), 0)

export default function ClockScreen() {
  const now = useNow()
  const today = localDate(now)
  const open = useOpenEntry()
  const entries = useEntries(today, today)
  const shifts = useUpcomingShifts(today)
  const rules = useBreakRules()
  const profile = useProfile()
  const { clockIn, clockOut, startBreak, endBreak } = useClockActions()
  const [isConfirming, setIsConfirming] = useState(false)

  const queries = [open, entries, shifts, rules, profile]
  const refetchAll = () => Promise.all(queries.map((query) => query.refetch()))
  const header = {
    title: profile.data ? `Hi, ${profile.data.name.split(' ')[0]}` : 'Time clock',
    subtitle: formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' }),
    onRefresh: refetchAll,
  }

  if (open.data === undefined || !entries.data || !shifts.data || !rules.data) {
    const failed = queries.find((query) => query.error)
    return (
      <Screen {...header}>
        {failed?.error ? <ErrorState error={failed.error} onRetry={refetchAll} /> : (
          <>
            <View style={{ alignItems: 'center' }}><Skeleton height={268} width={268} /></View>
            <Skeleton height={66} />
            <Skeleton height={120} />
          </>
        )}
      </Screen>
    )
  }

  const entry = open.data
  const runningBreak = entry?.breaks.find((item) => !item.end_at)
  const breakSeconds = entry ? breakSecondsOf(entry, now) : 0
  const workedSeconds = entry ? Math.max(0, secondsBetween(entry.clock_in, now) - breakSeconds) : 0
  const finishedMinutes = entries.data.reduce((total, item) => total + (item.worked_minutes ?? 0), 0)
  const hasWorked = entries.data.length > 0
  const totalMinutes = finishedMinutes + workedSeconds / 60

  const todaysShifts = shifts.data.filter((shift) => shift.shift_date === today && shift.status === 'planned')
  const shift = todaysShifts.find((item) => Date.parse(item.planned_end) > now) ?? todaysShifts.at(-1)
  const plannedMinutes = shift ? secondsBetween(shift.planned_start, shift.planned_end) / 60 : 0
  // Entries come newest first.
  const firstEntry = entries.data.at(-1) ?? entry
  const lastEntry = entry ?? entries.data[0]
  const lateMinutes = Math.max(0, ...entries.data.map((item) => item.late_minutes))

  const missing = missingBreak(rules.data, workedSeconds / 60, breakSeconds / 60)
  const isForgotten = entry !== null && entry.work_date < today
  const actionError = [clockIn, clockOut, startBreak, endBreak].find((action) => action.error)?.error
  const run = (action: () => void) => {
    for (const mutation of [clockIn, clockOut, startBreak, endBreak]) mutation.reset()
    action()
  }

  return (
    <Screen {...header}>
      {isForgotten && (
        <Notice tone="warning">
          {`You’re still clocked in since ${formatDate(entry.work_date, { weekday: 'long' })}. Clock out now and ask your manager to correct the time.`}
        </Notice>
      )}

      <ClockDial
        state={!entry ? (hasWorked ? 'Done for now' : 'Not clocked in') : runningBreak ? 'On break' : 'Working'}
        timer={formatTimer(runningBreak ? secondsBetween(runningBreak.start_at, now) : entry ? workedSeconds : finishedMinutes * 60)}
        caption={
          runningBreak ? `${formatDuration(workedSeconds / 60)} worked`
            : entry ? `since ${formatClock(entry.clock_in)}`
              : hasWorked ? 'worked today'
                : shift ? `Shift ${Date.parse(shift.planned_start) > now ? 'starts' : 'started'} ${formatClock(shift.planned_start)}`
                  : 'No shift planned today'
        }
        progress={totalMinutes / (plannedMinutes || DEFAULT_SHIFT_MINUTES)}
        color={runningBreak ? 'warning' : entry || hasWorked ? 'primary' : 'muted'}
      />

      <View style={{ gap: space.md }}>
        {actionError && <Notice tone="danger">{actionError.message}</Notice>}
        {!entry ? (
          <Button label="Clock in" icon="play" size="large" loading={clockIn.isPending} onPress={() => run(() => clockIn.mutate())} />
        ) : (
          <>
            {runningBreak ? (
              <Button label="End break" icon="play" size="large" loading={endBreak.isPending} onPress={() => run(() => endBreak.mutate(runningBreak.id))} />
            ) : (
              <Button label="Clock out" icon="stop" size="large" onPress={() => run(() => setIsConfirming(true))} />
            )}
            {runningBreak ? (
              <Button label="Clock out" icon="stop" kind="secondary" onPress={() => run(() => setIsConfirming(true))} />
            ) : (
              <Button label="Start break" icon="cafe-outline" kind="secondary" loading={startBreak.isPending} onPress={() => run(() => startBreak.mutate(entry.id))} />
            )}
          </>
        )}
      </View>

      {entry && <BreakRuleNotice rules={rules.data} takenMinutes={breakSeconds / 60} missing={missing} />}

      <Card style={styles.compare}>
        <Column
          label="Planned"
          value={shift ? `${formatClock(shift.planned_start)} – ${formatClock(shift.planned_end)}` : 'No shift'}
          detail={shift ? `${formatDuration(plannedMinutes)} · ${shift.location}` : 'You can still clock in'}
        />
        <Divider />
        <Column
          label="Actual"
          value={firstEntry ? `${formatClock(firstEntry.clock_in)} – ${lastEntry?.clock_out ? formatClock(lastEntry.clock_out) : 'now'}` : 'Not started'}
          detail={firstEntry ? `${formatDuration(totalMinutes)} worked` : '0h 00m worked'}
          badge={lateMinutes > 0 ? <Badge tone="warning" label={`${formatMinutes(lateMinutes)} late`} /> : undefined}
        />
      </Card>

      <Sheet title="Clock out?" isOpen={isConfirming} onClose={() => setIsConfirming(false)}>
        <Txt color="muted">
          {`You worked ${formatDuration(workedSeconds / 60)} with ${formatDuration(breakSeconds / 60)} of break. Your manager reviews the entry next.`}
        </Txt>
        {missing > 0 && <Notice tone="warning">{`${missing} min of your required break is missing. It will show on the entry.`}</Notice>}
        <Button
          label="Clock out"
          size="large"
          loading={clockOut.isPending}
          onPress={() => clockOut.mutate(undefined, { onSettled: () => setIsConfirming(false) })}
        />
        <Button label="Keep working" kind="secondary" onPress={() => setIsConfirming(false)} />
      </Sheet>
    </Screen>
  )
}

const Divider = () => {
  const theme = useTheme()
  return <View style={{ width: 1, backgroundColor: theme.line }} />
}

type ColumnProps = { label: string; value: string; detail: string; badge?: React.ReactNode }
const Column = ({ label, value, detail, badge }: ColumnProps) => (
  <View style={{ flex: 1, gap: space.xs }}>
    <Txt variant="label" color="muted">{label}</Txt>
    <Txt variant="figure" style={{ fontSize: 18 }}>{value}</Txt>
    <Txt variant="label" color="muted">{detail}</Txt>
    {badge && <View style={{ alignItems: 'flex-start' }}>{badge}</View>}
  </View>
)

type BreakRuleNoticeProps = { rules: BreakRule[]; takenMinutes: number; missing: number }
const BreakRuleNotice = ({ rules, takenMinutes, missing }: BreakRuleNoticeProps) => {
  if (missing > 0) return <Notice tone="warning">{`Break needed: take ${missing} more min. You’re past the limit for working without one.`}</Notice>
  const next = rules.find((rule) => rule.required_break_minutes > takenMinutes)
  if (!next) return <Notice tone="success">{`Break rule met: ${Math.floor(takenMinutes)} min taken.`}</Notice>
  return (
    <Notice tone="info">
      {`${next.required_break_minutes} min break required after ${next.min_work_minutes / 60} h of work. You’ve taken ${Math.floor(takenMinutes)} min.`}
    </Notice>
  )
}

const styles = StyleSheet.create({ compare: { flexDirection: 'row', gap: space.lg } })
