import { useMetricsStore } from '@/state/metricsStore'
import { useT } from '../hooks/useT'
import { formatValue } from './formatValue'

/** Son değerlerin küçük çizgi grafiği. */
function Sparkline({ values }: { values: readonly number[] }) {
  if (values.length < 2) return <div className="h-6" />
  const max = Math.max(...values, 1e-9)
  const points = values
    .map((v, i) => `${(i / (values.length - 1)) * 100},${24 - (v / max) * 22 - 1}`)
    .join(' ')
  return (
    <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="h-6 w-full">
      <polyline
        points={points}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.5"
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
    <ul className="flex flex-col gap-3">
      {metrics.map((metric) => (
        <li key={metric.key} className="rounded-md border border-slate-800 bg-slate-950/50 p-3">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-slate-400">{t(metric.label)}</span>
            <span className="tabular-nums text-lg text-slate-100">
              {formatValue(metric.value, metric.unit)}
              {metric.unit && <span className="ml-1 text-xs text-slate-500">{t(metric.unit)}</span>}
            </span>
          </div>
          <Sparkline values={history[metric.key] ?? []} />
        </li>
      ))}
    </ul>
  )
}
