import { useState } from 'react'
import { formatDate, formatDuration, formatPeriod, periodsBetween } from '../lib/time.ts'
import type { GroupBy, ReportRow } from '../lib/types.ts'

const PLOT_HEIGHT = 220
const STEPS = [1, 2, 4, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000]

type Bar = { period: string; regular: number; overtime: number }
type Props = { rows: ReportRow[]; from: string; to: string; groupBy: GroupBy }

/** Regular hours and overtime stacked per period. The table below the chart holds the same numbers. */
export const HoursChart = ({ rows, from, to, groupBy }: Props) => {
  const [active, setActive] = useState<{ bar: Bar; x: number; y: number } | null>(null)

  const bars = new Map(periodsBetween(from, to, groupBy).map((period) => [period, { period, regular: 0, overtime: 0 }]))
  for (const row of rows) {
    const bar = bars.get(row.period)
    if (!bar) continue
    bar.regular += row.worked_minutes - row.overtime_minutes
    bar.overtime += row.overtime_minutes
  }
  const maxHours = Math.max(1, ...[...bars.values()].map((bar) => (bar.regular + bar.overtime) / 60))
  const step = STEPS.find((candidate) => maxHours / candidate <= 4) ?? Math.ceil(maxHours / 4)
  const top = Math.ceil(maxHours / step) * step
  const ticks = Array.from({ length: top / step + 1 }, (_, index) => index * step)
  const toPixels = (minutes: number) => (minutes / 60 / top) * PLOT_HEIGHT
  const axisLabel = (period: string) =>
    groupBy === 'month' ? formatDate(period, { month: 'short' }) : formatDate(period, { day: 'numeric', month: 'short' })

  const show = (bar: Bar, column: HTMLElement) => {
    const { left, width, top: columnTop } = column.getBoundingClientRect()
    setActive({ bar, x: left + width / 2, y: columnTop + PLOT_HEIGHT - toPixels(bar.regular + bar.overtime) - 8 })
  }

  return (
    <figure className="grid gap-4">
      <figcaption className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-semibold">Hours per {groupBy}</span>
        <span className="flex gap-4 text-sm text-muted">
          <span className="flex items-center gap-2"><i className="size-3 rounded-sm bg-chart-regular" />Regular</span>
          <span className="flex items-center gap-2"><i className="size-3 rounded-sm bg-chart-overtime" />Overtime</span>
        </span>
      </figcaption>
      <div className="flex gap-3">
        <div className="relative w-12 shrink-0 text-right text-[13px] text-muted tabular-nums" style={{ height: PLOT_HEIGHT }} aria-hidden>
          {ticks.map((tick) => <span key={tick} className="absolute right-0 translate-y-1/2" style={{ bottom: toPixels(tick * 60) }}>{tick} h</span>)}
        </div>
        <div className="min-w-0 flex-1 overflow-x-auto pt-3 -mt-3" onScroll={() => setActive(null)}>
          <div className="relative" style={{ minWidth: bars.size * 46 }}>
            {ticks.map((tick) => <span key={tick} aria-hidden className="absolute inset-x-0 border-t border-line" style={{ top: PLOT_HEIGHT - toPixels(tick * 60) }} />)}
            <div className="relative flex">
              {[...bars.values()].map((bar) => (
                <button
                  key={bar.period}
                  type="button"
                  aria-label={`${formatPeriod(bar.period, groupBy)}: ${formatDuration(bar.regular)} regular, ${formatDuration(bar.overtime)} overtime`}
                  className="group min-w-0 flex-1 cursor-default! rounded-lg"
                  onMouseLeave={() => setActive(null)}
                  onBlur={() => setActive(null)}
                  onMouseEnter={(event) => show(bar, event.currentTarget)}
                  onFocus={(event) => show(bar, event.currentTarget)}
                >
                  <span className="flex flex-col items-center justify-end gap-0.5" style={{ height: PLOT_HEIGHT }}>
                    {bar.overtime > 0 && <i className="w-6 rounded-t bg-chart-overtime transition group-hover:brightness-110" style={{ height: toPixels(bar.overtime) }} />}
                    {bar.regular > 0 && <i className={`w-6 bg-chart-regular transition group-hover:brightness-110 ${bar.overtime > 0 ? '' : 'rounded-t'}`} style={{ height: toPixels(bar.regular) }} />}
                  </span>
                  <span className="mt-2 block text-[13px] whitespace-nowrap text-muted">{axisLabel(bar.period)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      {active && (
        <div role="tooltip" className="pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-full rounded-xl border border-line bg-surface px-3 py-2 text-sm shadow-lg" style={{ left: active.x, top: active.y }}>
          <p className="font-semibold">{formatPeriod(active.bar.period, groupBy)}</p>
          <p className="text-muted">Regular <b className="text-ink tabular-nums">{formatDuration(active.bar.regular)}</b></p>
          <p className="text-muted">Overtime <b className="text-ink tabular-nums">{formatDuration(active.bar.overtime)}</b></p>
        </div>
      )}
    </figure>
  )
}
