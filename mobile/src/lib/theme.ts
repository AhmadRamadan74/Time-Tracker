import { useColorScheme } from 'react-native'

const light = {
  background: '#F2F6F4',
  surface: '#FFFFFF',
  line: '#DCE5E0',
  text: '#13211B',
  muted: '#566860',
  primary: '#0F5C45',
  onPrimary: '#FFFFFF',
  primarySoft: '#DDEEE6',
  warning: '#8F5207',
  warningSoft: '#FCEBD2',
  danger: '#A93226',
  dangerSoft: '#FBE4E0',
  info: '#2A5490',
  infoSoft: '#E1EBF8',
}

const dark: typeof light = {
  background: '#0C1411',
  surface: '#15201B',
  line: '#26352E',
  text: '#E9F1ED',
  muted: '#97A9A1',
  primary: '#4CC197',
  onPrimary: '#05231A',
  primarySoft: '#17382C',
  warning: '#F0B05F',
  warningSoft: '#3A2A12',
  danger: '#F2897C',
  dangerSoft: '#3D1D19',
  info: '#8DB6EE',
  infoSoft: '#1A2B43',
}

export type Color = keyof typeof light

/** Follows the light / dark setting of the phone. */
export const useTheme = () => (useColorScheme() === 'dark' ? dark : light)

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 }
export const radius = { sm: 10, md: 16, lg: 24 }
