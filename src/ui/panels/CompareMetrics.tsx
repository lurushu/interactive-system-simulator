import type { Metric } from '@/core/engine/types'
import { useT } from '../hooks/useT'
import { formatValue } from './formatValue'

interface CompareMetricsProps {
  a: readonly Metric[]
  b: readonly Metric[]
  nameA: string
  nameB: string
}

/** İki tarafın canlı metriklerini yan yana, satır satır gösterir. */
export function CompareMetricsTable({ a, b, nameA, nameB }: CompareMetricsProps) {
  const t = useT()
  const bByKey = new Map(b.map((metric) => [metric.key, metric]))
  const format = (metric: Metric) => {
    const value = formatValue(metric.value, metric.unit)
    return metric.unit ? `${value} ${t(metric.unit)}` : value
  }
  return (
    <table className="w-full text-xs" aria-label={t('cmp.aria')}>
      <thead>
        <tr className="text-left text-slate-500">
          <th className="pb-1 font-medium">{t('cmp.metric')}</th>
          <th className="pb-1 font-medium text-sky-300" title={nameA}>A</th>
          <th className="pb-1 font-medium text-amber-300" title={nameB}>B</th>
        </tr>
      </thead>
      <tbody>
        {a.map((metric) => {
          const other = bByKey.get(metric.key)
          return (
            <tr key={metric.key} className="border-t border-slate-800">
              <th scope="row" className="py-1 pr-2 text-left font-normal text-slate-400">{t(metric.label)}</th>
              <td className="py-1 tabular-nums text-slate-200">{format(metric)}</td>
              <td className="py-1 tabular-nums text-slate-200">{other ? format(other) : '–'}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
