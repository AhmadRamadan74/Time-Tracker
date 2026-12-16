import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react'
import {
  ActivityIndicator, Animated, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
  type DimensionValue, type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { radius, space, useTheme, type Color } from '../lib/theme'
import type { TimeEntry } from '../lib/types'

export type IconName = ComponentProps<typeof Ionicons>['name']

const variants = StyleSheet.create({
  title: { fontFamily: 'Figtree_700Bold', fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
  heading: { fontFamily: 'Figtree_600SemiBold', fontSize: 17, lineHeight: 23 },
  body: { fontFamily: 'Figtree_400Regular', fontSize: 15, lineHeight: 21 },
  label: { fontFamily: 'Figtree_500Medium', fontSize: 13, lineHeight: 18 },
  figure: { fontFamily: 'Figtree_600SemiBold', fontSize: 21, lineHeight: 27, fontVariant: ['tabular-nums'] },
})

type TxtProps = TextProps & { variant?: keyof typeof variants; color?: Color }
export const Txt = ({ variant = 'body', color = 'text', style, ...props }: TxtProps) => {
  const theme = useTheme()
  return <Text style={[variants[variant], { color: theme[color] }, style]} {...props} />
}

type ScreenProps = { title?: string; subtitle?: string; onRefresh?: () => Promise<unknown>; children: ReactNode }
export const Screen = ({ title, subtitle, onRefresh, children }: ScreenProps) => {
  const theme = useTheme()
  const [isRefreshing, setIsRefreshing] = useState(false)
  const refresh = async () => {
    setIsRefreshing(true)
    await onRefresh?.()
    setIsRefreshing(false)
  }
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        contentContainerStyle={styles.screen}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        refreshControl={onRefresh && (
          <RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={theme.primary} colors={[theme.primary]} progressBackgroundColor={theme.surface} />
        )}
      >
        {title && (
          <View style={{ gap: 2 }}>
            <Txt variant="title" accessibilityRole="header">{title}</Txt>
            {subtitle && <Txt color="muted">{subtitle}</Txt>}
          </View>
        )}
        {children}
      </ScrollView>
    </SafeAreaView>
  )
}

export const Card = ({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) => {
  const theme = useTheme()
  return <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }, style]}>{children}</View>
}

type ButtonProps = {
  label: string
  onPress: () => void
  icon?: IconName
  kind?: 'primary' | 'secondary' | 'danger'
  size?: 'regular' | 'large'
  loading?: boolean
  disabled?: boolean
}
export const Button = ({ label, onPress, icon, kind = 'primary', size = 'regular', loading, disabled }: ButtonProps) => {
  const theme = useTheme()
  const [background, foreground] = {
    primary: [theme.primary, theme.onPrimary],
    secondary: [theme.primarySoft, theme.primary],
    danger: [theme.dangerSoft, theme.danger],
  }[kind]
  const inactive = disabled || loading
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        size === 'large' && styles.buttonLarge,
        { backgroundColor: background, opacity: inactive ? 0.55 : pressed ? 0.85 : 1 },
      ]}
    >
      {loading
        ? <ActivityIndicator color={foreground} />
        : icon && <Ionicons name={icon} size={size === 'large' ? 24 : 19} color={foreground} />}
      <Txt variant="heading" style={{ color: foreground, fontSize: size === 'large' ? 19 : 16 }}>{label}</Txt>
    </Pressable>
  )
}

export const TextLink = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="link" onPress={onPress} hitSlop={12} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
    <Txt variant="heading" color="primary" style={{ fontSize: 15 }}>{label}</Txt>
  </Pressable>
)

type FieldProps = TextInputProps & { label: string; error?: string }
export const Field = ({ label, error, secureTextEntry, ...props }: FieldProps) => {
  const theme = useTheme()
  const [isFocused, setIsFocused] = useState(false)
  const [isRevealed, setIsRevealed] = useState(false)
  const borderColor = error ? theme.danger : isFocused ? theme.primary : theme.line
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="label">{label}</Txt>
      <View style={[styles.field, { backgroundColor: theme.surface, borderColor }]}>
        <TextInput
          accessibilityLabel={label}
          autoCapitalize="none"
          placeholderTextColor={theme.muted}
          selectionColor={theme.primary}
          secureTextEntry={secureTextEntry && !isRevealed}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={[variants.body, styles.input, { color: theme.text }]}
          {...props}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isRevealed ? 'Hide password' : 'Show password'}
            onPress={() => setIsRevealed(!isRevealed)}
            hitSlop={12}
          >
            <Ionicons name={isRevealed ? 'eye-off-outline' : 'eye-outline'} size={21} color={theme.muted} />
          </Pressable>
        )}
      </View>
      {error && <Txt variant="label" color="danger" accessibilityLiveRegion="polite">{error}</Txt>}
    </View>
  )
}

const TONES = {
  success: ['primary', 'primarySoft', 'checkmark-circle'],
  warning: ['warning', 'warningSoft', 'alert-circle'],
  danger: ['danger', 'dangerSoft', 'close-circle'],
  info: ['info', 'infoSoft', 'information-circle'],
} as const satisfies Record<string, readonly [Color, Color, IconName]>

export const Notice = ({ tone, children }: { tone: keyof typeof TONES; children: string }) => {
  const theme = useTheme()
  const [color, background, icon] = TONES[tone]
  return (
    <View accessibilityLiveRegion="polite" style={[styles.notice, { backgroundColor: theme[background] }]}>
      <Ionicons name={icon} size={20} color={theme[color]} />
      <Txt color={color} style={{ flex: 1 }}>{children}</Txt>
    </View>
  )
}

export const Badge = ({ tone, label }: { tone: keyof typeof TONES; label: string }) => {
  const theme = useTheme()
  const [color, background] = TONES[tone]
  return (
    <View style={[styles.badge, { backgroundColor: theme[background] }]}>
      <Txt variant="label" color={color}>{label}</Txt>
    </View>
  )
}

export const EntryStatus = ({ entry }: { entry: TimeEntry }) => {
  if (!entry.clock_out) return <Badge tone="info" label="In progress" />
  return {
    pending: <Badge tone="warning" label="Pending" />,
    approved: <Badge tone="success" label="Approved" />,
    corrected: <Badge tone="info" label="Corrected" />,
  }[entry.status]
}

export const Skeleton = ({ height, width = '100%' }: { height: number; width?: DimensionValue }) => {
  const theme = useTheme()
  const [opacity] = useState(() => new Animated.Value(1))
  useEffect(() => {
    const fade = (toValue: number) =>
      Animated.timing(opacity, { toValue, duration: 700, useNativeDriver: Platform.OS !== 'web' })
    const pulse = Animated.loop(Animated.sequence([fade(0.45), fade(1)]))
    pulse.start()
    return () => pulse.stop()
  }, [opacity])
  return <Animated.View accessibilityLabel="Loading" style={{ height, width, opacity, borderRadius: radius.md, backgroundColor: theme.line }} />
}

type PlaceholderProps = { icon: IconName; title: string; text: string; action?: ReactNode }
export const EmptyState = ({ icon, title, text, action }: PlaceholderProps) => {
  const theme = useTheme()
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: theme.primarySoft }]}>
        <Ionicons name={icon} size={30} color={theme.primary} />
      </View>
      <Txt variant="heading">{title}</Txt>
      <Txt color="muted" style={{ textAlign: 'center', maxWidth: 280 }}>{text}</Txt>
      {action}
    </View>
  )
}

export const ErrorState = ({ error, onRetry }: { error: Error; onRetry: () => void }) => (
  <EmptyState
    icon="cloud-offline-outline"
    title="Couldn’t load this"
    text={error.message}
    action={<View style={{ marginTop: space.sm }}><Button label="Try again" icon="refresh" kind="secondary" onPress={onRetry} /></View>}
  />
)

const styles = StyleSheet.create({
  // maxWidth keeps the layout readable on tablets and in the browser preview.
  screen: { flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center', padding: 20, paddingBottom: 40, gap: space.xl },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: space.lg },
  button: {
    minHeight: 50, paddingHorizontal: 20, borderRadius: radius.md,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm,
  },
  buttonLarge: { minHeight: 66, borderRadius: 20 },
  field: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14 },
  input: { flex: 1, minWidth: 0, height: 50, lineHeight: undefined, outlineWidth: 0 },
  notice: { flexDirection: 'row', gap: 10, borderRadius: radius.md, padding: 14 },
  badge: { borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3 },
  empty: { flex: 1, minHeight: 320, alignItems: 'center', justifyContent: 'center', gap: space.sm },
  emptyIcon: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
})
