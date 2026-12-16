import { Ionicons } from '@expo/vector-icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { launchImageLibraryAsync } from 'expo-image-picker'
import { useState } from 'react'
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native'
import { Sheet } from '../../components/Sheet'
import { Button, Card, ErrorState, Notice, Screen, Skeleton, Txt, type IconName } from '../../components/ui'
import { api } from '../../lib/api'
import { useBreakRules, useProfile } from '../../lib/queries'
import { useSession } from '../../lib/session'
import { space, useTheme } from '../../lib/theme'
import type { Profile } from '../../lib/types'

const ROLE_LABELS = { employee: 'Employee', manager: 'Manager', admin: 'Admin' }

export default function ProfileScreen() {
  const profile = useProfile()
  const rules = useBreakRules()
  const { signOut } = useSession()
  const [isConfirming, setIsConfirming] = useState(false)
  const refetch = () => Promise.all([profile.refetch(), rules.refetch()])

  return (
    <Screen title="Profile" onRefresh={refetch}>
      {profile.data ? (
        <>
          <Identity profile={profile.data} />
          <Card style={{ gap: space.lg }}>
            <Row icon="briefcase-outline" label="Role" value={ROLE_LABELS[profile.data.role]} />
            <Row icon="flag-outline" label="Weekly target" value={`${profile.data.weekly_target_hours} h`} />
            {rules.data?.map((rule) => (
              <Row key={rule.id} icon="cafe-outline" label={`Break after ${rule.min_work_minutes / 60} h`} value={`${rule.required_break_minutes} min`} />
            ))}
          </Card>
        </>
      ) : profile.error ? <ErrorState error={profile.error} onRetry={refetch} />
        : <><Skeleton height={170} /><Skeleton height={140} /></>}

      <Button label="Log out" icon="log-out-outline" kind="danger" onPress={() => setIsConfirming(true)} />
      <Sheet title="Log out?" isOpen={isConfirming} onClose={() => setIsConfirming(false)}>
        <Txt color="muted">If you’re clocked in, your time keeps running until you log back in and clock out.</Txt>
        <Button label="Log out" kind="danger" onPress={signOut} />
        <Button label="Stay logged in" kind="secondary" onPress={() => setIsConfirming(false)} />
      </Sheet>
    </Screen>
  )
}

/** Lets the user pick a photo and returns it as a small square JPEG, or null when they cancel. */
const pickAvatar = async () => {
  const picked = await launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1] })
  const asset = picked.assets?.[0]
  if (!asset) return null
  const resized = await ImageManipulator.manipulate(asset.uri).resize({ width: 512 }).renderAsync()
  const { uri } = await resized.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 })
  return (await fetch(uri)).blob()
}

const Identity = ({ profile }: { profile: Profile }) => {
  const theme = useTheme()
  const queryClient = useQueryClient()
  const upload = useMutation({
    mutationFn: async () => {
      const image = await pickAvatar()
      if (image) await api('/auth/me/avatar', { method: 'PUT', image })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profile'] }),
  })
  const initials = profile.name.split(' ').slice(0, 2).map((word) => word[0]).join('').toUpperCase()

  return (
    <View style={styles.identity}>
      <Pressable accessibilityRole="button" accessibilityLabel="Change profile photo" disabled={upload.isPending} onPress={() => upload.mutate()}>
        {profile.avatar_url
          ? <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
          : (
            <View style={[styles.avatar, { backgroundColor: theme.primarySoft }]}>
              <Txt variant="title" color="primary">{initials}</Txt>
            </View>
          )}
        <View style={[styles.camera, { backgroundColor: theme.primary, borderColor: theme.background }]}>
          {upload.isPending
            ? <ActivityIndicator size="small" color={theme.onPrimary} />
            : <Ionicons name="camera" size={16} color={theme.onPrimary} />}
        </View>
      </Pressable>
      <View style={{ alignItems: 'center' }}>
        <Txt variant="title" style={{ fontSize: 23 }}>{profile.name}</Txt>
        <Txt color="muted">{profile.email}</Txt>
      </View>
      {upload.error && <Notice tone="danger">{upload.error.message}</Notice>}
    </View>
  )
}

const Row = ({ icon, label, value }: { icon: IconName; label: string; value: string }) => {
  const theme = useTheme()
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={20} color={theme.primary} />
      <Txt style={{ flex: 1 }}>{label}</Txt>
      <Txt variant="heading">{value}</Txt>
    </View>
  )
}

const styles = StyleSheet.create({
  identity: { alignItems: 'center', gap: space.md },
  avatar: { width: 104, height: 104, borderRadius: 52, alignItems: 'center', justifyContent: 'center' },
  camera: {
    position: 'absolute', right: -2, bottom: -2, width: 36, height: 36, borderRadius: 18, borderWidth: 3,
    alignItems: 'center', justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
})
