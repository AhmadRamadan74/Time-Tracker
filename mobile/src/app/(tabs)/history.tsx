import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Badge, Card, EmptyState, EntryStatus, ErrorState, Screen, Skeleton, Txt, type IconName } from '../../components/ui'
import { useEntries, useProfile } from '../../lib/queries'
import { space, useTheme } from '../../lib/theme'
import { addDays, formatClock, formatDate, formatDuration, formatMinutes, localDate, weekStart } from '../../lib/time'
import type { TimeEntry } from '../../lib/types'

export default function HistoryScreen() {
  const currentWeek = weekStart(localDate(Date.now()))
  const [monday, setMonday] = useState(currentWeek)
  const sunday = addDays(monday, 6)
  const { data, error, refetch } = useEntries(monday, sunday)
  const { data: profile } = useProfile()
  const short = (date: string) => formatDate(date, { day: 'numeric', month: 'short' })

  return (
    <Screen title="History" onRefresh={refetch}>
      <View style={styles.weekPicker}>
        <ArrowButton icon="chevron-back" label="Previous week" onPress={() => setMonday(addDays(monday, -7))} />
        <View style={{ alignItems: 'center' }}>
          <Txt variant="heading">{monday === currentWeek ? 'This week' : `${short(monday)} – ${short(sunday)}`}</Txt>
          {monday === currentWeek && <Txt variant="label" color="muted">{`${short(monday)} – ${short(sunday)}`}</Txt>}
        </View>
        <ArrowButton icon="chevron-forward" label="Next week" disabled={monday >= currentWeek} onPress={() => setMonday(addDays(monday, 7))} />
      </View>

      {error && !data ? <ErrorState error={error} onRetry={refetch} />
        : !data ? [150, 92, 92, 92].map((height, index) => <Skeleton key={index} height={height} />)
          : data.length === 0 ? <EmptyState icon="time-outline" title="Nothing recorded" text="You have no time entries in this week." />
            : (
              <>
                <WeekSummary entries={data} targetMinutes={(profile?.weekly_target_hours ?? 0) * 60} />
                <View style={{ gap: space.md }}>{data.map((entry) => <EntryCard key={entry.id} entry={entry} />)}</View>
              </>
            )}
    </Screen>
  )
}

const ArrowButton = ({ icon, label, disabled, onPress }: { icon: IconName; label: string; disabled?: boolean; onPress: () => void }) => {
  const theme = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.arrow, { backgroundColor: theme.surface, borderColor: theme.line, opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }]}
    >
      <Ionicons name={icon} size={20} color={theme.text} />
    </Pressable>
  )
}

const WeekSummary = ({ entries, targetMinutes }: { entries: TimeEntry[]; targetMinutes: number }) => {
  const theme = useTheme()
  const sum = (pick: (entry: TimeEntry) => number) => entries.reduce((total, entry) => total + pick(entry), 0)
  const worked = sum((entry) => entry.worked_minutes ?? 0)
  const progress = targetMinutes ? Math.min(1, worked / targetMinutes) : 0
  return (
    <Card style={{ gap: space.md }}>
      <View style={styles.row}>
        <Txt variant="title">{formatDuration(worked)}</Txt>
        {targetMinutes > 0 && <Txt color="muted">{`of ${targetMinutes / 60} h`}</Txt>}
      </View>
      <View style={[styles.track, { backgroundColor: theme.primarySoft }]}>
        <View style={{ height: '100%', width: `${progress * 100}%`, borderRadius: 5, backgroundColor: theme.primary }} />
      </View>
      <View style={styles.row}>
        <Stat label="Overtime" value={formatDuration(sum((entry) => entry.overtime_minutes))} />
        <Stat label="Breaks" value={formatDuration(sum((entry) => entry.break_minutes))} />
        <Stat label="Late" value={`${entries.filter((entry) => entry.late_minutes > 0).length}×`} />
      </View>
    </Card>
  )
}

const Stat = ({ label, value }: { label: string; value: string }) => (
  <View>
    <Txt variant="label" color="muted">{label}</Txt>
    <Txt variant="heading" style={{ fontVariant: ['tabular-nums'] }}>{value}</Txt>
  </View>
)

const EntryCard = ({ entry }: { entry: TimeEntry }) => (
  <Card style={{ gap: space.sm }}>
    <View style={styles.row}>
      <Txt variant="heading">{formatDate(entry.work_date, { weekday: 'long', day: 'numeric', month: 'short' })}</Txt>
      <EntryStatus entry={entry} />
    </View>
    <View style={styles.row}>
      <Txt color="muted" style={{ fontVariant: ['tabular-nums'] }}>
        {`${formatClock(entry.clock_in)} – ${entry.clock_out ? formatClock(entry.clock_out) : 'now'} · ${entry.break_minutes} min break`}
      </Txt>
      {entry.worked_minutes !== null && <Txt variant="heading" style={{ fontVariant: ['tabular-nums'] }}>{formatDuration(entry.worked_minutes)}</Txt>}
    </View>
    {(entry.late_minutes > 0 || entry.overtime_minutes > 0 || entry.missing_break_minutes > 0) && (
      <View style={styles.flags}>
        {entry.overtime_minutes > 0 && <Badge tone="success" label={`+${formatMinutes(entry.overtime_minutes)} overtime`} />}
        {entry.late_minutes > 0 && <Badge tone="warning" label={`${formatMinutes(entry.late_minutes)} late`} />}
        {entry.missing_break_minutes > 0 && <Badge tone="danger" label={`Break ${entry.missing_break_minutes} min short`} />}
      </View>
    )}
    {entry.correction_note && <Txt variant="label" color="info">{`Manager’s note: ${entry.correction_note}`}</Txt>}
  </Card>
)

const styles = StyleSheet.create({
  weekPicker: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  flags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
})
