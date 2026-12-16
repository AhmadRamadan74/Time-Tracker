import { StyleSheet, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { useTheme, type Color } from '../lib/theme'
import { Txt } from './ui'

const SIZE = 268
const STROKE = 14
const RADIUS = (SIZE - STROKE) / 2
const LENGTH = 2 * Math.PI * RADIUS

type Props = {
  state: string
  timer: string
  caption: string
  /** 0 to 1: how much of the planned shift is done */
  progress: number
  color: Color
}

export const ClockDial = ({ state, timer, caption, progress, color }: Props) => {
  const theme = useTheme()
  const ring = { cx: SIZE / 2, cy: SIZE / 2, r: RADIUS, strokeWidth: STROKE, fill: 'none' }
  return (
    <View style={styles.dial}>
      <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
        <Circle {...ring} stroke={theme.line} />
        {progress > 0 && (
          <Circle
            {...ring}
            stroke={theme[color]}
            strokeLinecap="round"
            strokeDasharray={[LENGTH, LENGTH]}
            strokeDashoffset={LENGTH * (1 - Math.min(1, progress))}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        )}
      </Svg>
      <Txt variant="heading" color={color}>{state}</Txt>
      <Txt accessibilityRole="timer" style={styles.timer}>{timer}</Txt>
      <Txt color="muted">{caption}</Txt>
    </View>
  )
}

const styles = StyleSheet.create({
  dial: { width: SIZE, height: SIZE, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', gap: 2 },
  timer: { fontFamily: 'Figtree_700Bold', fontSize: 47, lineHeight: 56, letterSpacing: -1, fontVariant: ['tabular-nums'] },
})
