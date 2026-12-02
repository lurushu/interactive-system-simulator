import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CompareMetricsTable } from './CompareMetrics'

describe('CompareMetricsTable', () => {
  it('her metrik için A ve B değerini yan yana gösterir', () => {
    const html = renderToString(
      <CompareMetricsTable
        nameA="Token Bucket"
        nameB="Leaky Bucket"
        a={[{ key: 'passed', label: 'Geçen', value: 10.04, unit: 'istek/sn' }, { key: 'rejectPct', label: 'Red oranı', value: 33.3, unit: '%' }]}
        b={[{ key: 'passed', label: 'Geçen', value: 9.5, unit: 'istek/sn' }, { key: 'rejectPct', label: 'Red oranı', value: 12, unit: '%' }]}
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
      <CompareMetricsTable nameA="A" nameB="B" a={[{ key: 'queueDepth', label: 'Kuyrukta bekleyen', value: 4 }]} b={[]} />,
    )
    expect(html).toContain('–')
  })
})
