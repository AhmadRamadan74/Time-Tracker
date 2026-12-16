import { Ionicons } from '@expo/vector-icons'
import { Tabs } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { IconName } from '../../components/ui'
import { useTheme } from '../../lib/theme'

const TABS: { name: string; title: string; icon: IconName; activeIcon: IconName }[] = [
  { name: 'index', title: 'Clock', icon: 'time-outline', activeIcon: 'time' },
  { name: 'shifts', title: 'Shifts', icon: 'calendar-outline', activeIcon: 'calendar' },
  { name: 'history', title: 'History', icon: 'list-outline', activeIcon: 'list' },
  { name: 'profile', title: 'Profile', icon: 'person-outline', activeIcon: 'person' },
]

export default function TabsLayout() {
  const theme = useTheme()
  const { bottom } = useSafeAreaInsets()
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.line, height: 62 + bottom, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: 'Figtree_500Medium', fontSize: 12 },
        sceneStyle: { backgroundColor: theme.background },
      }}
    >
      {TABS.map(({ name, title, icon, activeIcon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ focused, size }) => (
              <Ionicons name={focused ? activeIcon : icon} size={size} color={focused ? theme.primary : theme.muted} />
            ),
          }}
        />
      ))}
    </Tabs>
  )
}
