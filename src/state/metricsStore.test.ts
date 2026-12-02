import { beforeEach, describe, expect, it } from 'vitest'
import { m } from '@/i18n/messages'
import { HISTORY_LENGTH, useMetricsStore } from './metricsStore'

const metric = (value: number) => [{ key: 'rps', label: m('metric.latencyAvg'), value }]

describe('metricsStore', () => {
  beforeEach(() => useMetricsStore.getState().clear())

  it('son metrikleri ve geçmişi tutar', () => {
    const { publish } = useMetricsStore.getState()
    publish(metric(1))
    publish(metric(2))
    const s = useMetricsStore.getState()
    expect(s.metrics[0].value).toBe(2)
    expect(s.history.rps).toEqual([1, 2])
  })

  it('geçmişi HISTORY_LENGTH ile sınırlar', () => {
    const { publish } = useMetricsStore.getState()
    for (let i = 0; i < HISTORY_LENGTH + 10; i++) publish(metric(i))
    const h = useMetricsStore.getState().history.rps
    expect(h).toHaveLength(HISTORY_LENGTH)
    expect(h[h.length - 1]).toBe(HISTORY_LENGTH + 9)
  })

  it('reset geçmişi sıfırlar ama yeni değeri yazar', () => {
    const { publish } = useMetricsStore.getState()
    publish(metric(5))
    publish(metric(0), true)
    expect(useMetricsStore.getState().history.rps).toEqual([0])
  })
})
