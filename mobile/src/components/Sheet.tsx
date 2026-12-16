import type { ReactNode } from 'react'
import { Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { space, useTheme } from '../lib/theme'
import { Txt } from './ui'

type Props = { title: string; isOpen: boolean; onClose: () => void; children: ReactNode }

export const Sheet = ({ title, isOpen, onClose, children }: Props) => {
  const theme = useTheme()
  const { bottom } = useSafeAreaInsets()
  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable accessibilityLabel="Close" style={styles.backdrop} onPress={onClose} />
      <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: theme.surface, paddingBottom: bottom + space.xl }]}>
        <Txt variant="title" style={{ fontSize: 23 }}>{title}</Txt>
        {children}
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(6, 16, 12, 0.55)' },
  sheet: {
    width: '100%', maxWidth: 560, alignSelf: 'center', gap: space.lg, padding: space.xl,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
  },
})
