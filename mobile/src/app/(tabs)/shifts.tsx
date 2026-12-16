import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, View } from 'react-native'
import { Badge, Card, EmptyState, ErrorState, Screen, Skeleton, Txt } from '../../components/ui'
import { useUpcomingShifts } from '../../lib/queries'
import { radius, space, useTheme } from '../../lib/theme'
import { addDays, formatClock, formatDate, formatDuration, localDate, secondsBetween, weekStart } from '../../lib/time'
import type { Shift } from '../../lib/types'

export default function ShiftsScreen() {
  const today = localDate(Date.now())
  const { data, error, refetch } = useUpcomingShifts(today)
  return (
    <Screen title="Shifts" subtitle="Your next four weeks" onRefresh={refetch}>
      {data ? <ShiftList shifts={data} today={today} />
        : error ? <ErrorState error={error} onRetry={refetch} />
          : [0, 1, 2, 3].map((key) => <Skeleton key={key} height={84} />)}
    </Screen>
  )
}

const weekLabel = (monday: string, today: string) => {
  const current = weekStart(today)
  if (monday === current) return 'This week'
  if (monday === addDays(current, 7)) return 'Next week'
  return `Week of ${formatDate(monday, { day: 'numeric', month: 'long' })}`
}

const ShiftList = ({ shifts, today }: { shifts: Shift[]; today: string }) => {
  if (shifts.length === 0) {
    return <EmptyState icon="calendar-outline" title="No shifts planned" text="New shifts show up here as soon as your manager plans them." />
  }
  const mondays = [...new Set(shifts.map((shift) => weekStart(shift.shift_date)))]
  return mondays.map((monday) => (
    <View key={monday} style={{ gap: space.md }}>
      <Txt variant="heading">{weekLabel(monday, today)}</Txt>
      {shifts.filter((shift) => weekStart(shift.shift_date) === monday)
        .map((shift) => <ShiftCard key={shift.id} shift={shift} isToday={shift.shift_date === today} />)}
    </View>
  ))
}

const ShiftCard = ({ shift, isToday }: { shift: Shift; isToday: boolean }) => {
  const theme = useTheme()
  const isCancelled = shift.status === 'cancelled'
  return (
    <Card style={styles.card}>
      <View style={[styles.date, { backgroundColor: isToday ? theme.primary : theme.primarySoft }]}>
        <Txt variant="label" color={isToday ? 'onPrimary' : 'primary'}>{formatDate(shift.shift_date, { weekday: 'short' })}</Txt>
        <Txt variant="figure" color={isToday ? 'onPrimary' : 'primary'}>{formatDate(shift.shift_date, { day: 'numeric' })}</Txt>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Txt variant="heading" color={isCancelled ? 'muted' : 'text'} style={isCancelled && styles.cancelled}>
          {`${formatClock(shift.planned_start)} – ${formatClock(shift.planned_end)}`}
        </Txt>
        <View style={styles.location}>
          <Ionicons name="location-outline" size={15} color={theme.muted} />
          <Txt variant="label" color="muted" numberOfLines={1} style={{ flexShrink: 1 }}>{shift.location}</Txt>
        </View>
      </View>
      {isCancelled ? <Badge tone="danger" label="Cancelled" />
        : isToday ? <Badge tone="success" label="Today" />
          : <Txt variant="label" color="muted">{formatDuration(secondsBetween(shift.planned_start, shift.planned_end) / 60)}</Txt>}
    </Card>
  )
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.lg, padding: space.md },
  date: { width: 58, paddingVertical: space.sm, borderRadius: radius.md, alignItems: 'center' },
  location: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  cancelled: { textDecorationLine: 'line-through' },
})
