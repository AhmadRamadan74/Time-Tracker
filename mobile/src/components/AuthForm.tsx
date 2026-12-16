import { Ionicons } from '@expo/vector-icons'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { radius, space, useTheme } from '../lib/theme'
import { Screen, TextLink, Txt } from './ui'

export const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value.trim())

type Props = { title: string; subtitle: string; children: ReactNode; footer: { text: string; link: string; onPress: () => void } }

export const AuthForm = ({ title, subtitle, children, footer }: Props) => {
  const theme = useTheme()
  return (
    <Screen>
      <View style={styles.form}>
        <View style={[styles.logo, { backgroundColor: theme.primary }]}>
          <Ionicons name="time" size={30} color={theme.onPrimary} />
        </View>
        <View style={{ gap: space.xs }}>
          <Txt variant="title" accessibilityRole="header">{title}</Txt>
          <Txt color="muted">{subtitle}</Txt>
        </View>
        {children}
        <View style={styles.footer}>
          <Txt color="muted">{footer.text}</Txt>
          <TextLink label={footer.link} onPress={footer.onPress} />
        </View>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  form: { flex: 1, justifyContent: 'center', gap: space.xl },
  logo: { width: 56, height: 56, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
})
