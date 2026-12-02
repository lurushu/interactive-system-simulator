import type { Metric } from '@/core/engine/types'

function format(metric: Metric): string {
  const v = metric.unit === 'istek/sn' || metric.unit === '%' ? metric.value.toFixed(1) : metric.value.toFixed(0)
  return metric.unit ? `${v} ${metric.unit}` : v
}

interface CompareMetricsProps {
  a: readonly Metric[]
  b: readonly Metric[]
  nameA: string
  nameB: string
}

/** İki tarafın canlı metriklerini yan yana, satır satır gösterir. */
export function CompareMetricsTable({ a, b, nameA, nameB }: CompareMetricsProps) {
  const bByKey = new Map(b.map((m) => [m.key, m]))
  return (
    <table className="w-full text-xs" aria-label="Karşılaştırma metrikleri">
      <thead>
        <tr className="text-left text-slate-500">
          <th className="pb-1 font-medium">Metrik</th>
          <th className="pb-1 font-medium text-sky-300" title={nameA}>A</th>
          <th className="pb-1 font-medium text-amber-300" title={nameB}>B</th>
        </tr>
      </thead>
      <tbody>
        {a.map((m) => {
          const other = bByKey.get(m.key)
          return (
            <tr key={m.key} className="border-t border-slate-800">
              <th scope="row" className="py-1 pr-2 text-left font-normal text-slate-400">{m.label}</th>
              <td className="py-1 tabular-nums text-slate-200">{format(m)}</td>
              <td className="py-1 tabular-nums text-slate-200">{other ? format(other) : '–'}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
