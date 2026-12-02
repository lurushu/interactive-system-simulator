import { useMetricsStore } from '@/state/metricsStore'
import { useT } from '../hooks/useT'
import { formatValue } from './formatValue'

/** Son değerlerin küçük çizgi grafiği. */
function Sparkline({ values }: { values: readonly number[] }) {
  if (values.length < 2) return <div className="mt-1 h-5" />
  const max = Math.max(...values, 1e-9)
  const points = values
    .map((v, i) => `${(i / (values.length - 1)) * 100},${24 - (v / max) * 22 - 1}`)
    .join(' ')
  return (
    <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="mt-1 h-5 w-full opacity-80">
      <polyline
        points={points}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.25"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

export function MetricsPanel() {
  const t = useT()
  const metrics = useMetricsStore((s) => s.metrics)
  const history = useMetricsStore((s) => s.history)

  if (metrics.length === 0) return <p className="text-sm text-slate-500">{t('metrics.waiting')}</p>

  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-5">
      {metrics.map((metric) => (
        <li key={metric.key} className="min-w-0">
          <div className="truncate text-[11px] text-slate-500" title={t(metric.label)}>{t(metric.label)}</div>
          <div className="mt-0.5 flex items-baseline gap-1 tabular-nums">
            <span className="text-xl font-semibold tracking-tight text-slate-50">{formatValue(metric.value, metric.unit)}</span>
            {metric.unit && <span className="truncate text-[11px] text-slate-500">{t(metric.unit)}</span>}
          </div>
          <Sparkline values={history[metric.key] ?? []} />
        </li>
      ))}
    </ul>
  )
}
