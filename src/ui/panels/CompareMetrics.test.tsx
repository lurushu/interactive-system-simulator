import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { m } from '@/i18n/messages'
import { CompareMetricsTable } from './CompareMetrics'

describe('CompareMetricsTable', () => {
  it('her metrik için A ve B değerini yan yana gösterir', () => {
    const html = renderToString(
      <CompareMetricsTable
        nameA="Token Bucket"
        nameB="Leaky Bucket"
        a={[{ key: 'passed', label: m('metric.rl.passed'), value: 10.04, unit: m('unit.rps') }, { key: 'rejectPct', label: m('metric.rl.rejectPct'), value: 33.3, unit: m('unit.percent') }]}
        b={[{ key: 'passed', label: m('metric.rl.passed'), value: 9.5, unit: m('unit.rps') }, { key: 'rejectPct', label: m('metric.rl.rejectPct'), value: 12, unit: m('unit.percent') }]}
      />,
    )
    expect(html).toContain('Geçen')
    expect(html).toContain('10.0 istek/sn')
    expect(html).toContain('9.5 istek/sn')
    expect(html).toContain('33.3 %')
    expect(html).toContain('12.0 %')
  })

  it('B tarafında karşılığı olmayan metrik için tire gösterir', () => {
    const html = renderToString(
      <CompareMetricsTable nameA="A" nameB="B" a={[{ key: 'queueDepth', label: m('metric.rl.queueDepth'), value: 4 }]} b={[]} />,
    )
    expect(html).toContain('–')
  })
})
