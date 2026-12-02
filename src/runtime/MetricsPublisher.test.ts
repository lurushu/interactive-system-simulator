import { describe, expect, it } from 'vitest'
import { Clock } from '@/core/engine/Clock'
import { startMetricsPublisher } from './MetricsPublisher'

function setup() {
  const clock = new Clock()
  const listeners = new Set<() => void>()
  const runner = {
    clock,
    onFrame: (l: () => void) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
  }
  const frame = () => listeners.forEach((l) => l())
  const published: boolean[] = []
  let time = 0
  const stop = startMetricsPublisher(
    runner,
    { getMetrics: () => [] },
    (_m, reset) => published.push(reset),
    { intervalMs: 250, now: () => time },
  )
  return { clock, frame, published, stop, setTime: (t: number) => (time = t), listeners }
}

describe('startMetricsPublisher', () => {
  it('ilk kareyi hemen yayınlar', () => {
    const { frame, published } = setup()
    frame()
    expect(published).toEqual([false])
  })

  it('aralık dolmadan yeniden yayınlamaz, dolunca yayınlar', () => {
    const { frame, published, setTime } = setup()
    frame()
    setTime(100)
    frame()
    expect(published).toHaveLength(1)
    setTime(260)
    frame()
    expect(published).toHaveLength(2)
  })

  it('sanal zaman geri gidince (reset) beklemeden reset=true ile yayınlar', () => {
    const { clock, frame, published, setTime } = setup()
    clock.time = 10
    frame()
    setTime(10) // aralık dolmadı
    clock.time = 0
    frame()
    expect(published).toEqual([false, true])
  })

  it('abonelik iptal edilebilir', () => {
    const { frame, published, stop, listeners } = setup()
    stop()
    frame()
    expect(published).toHaveLength(0)
    expect(listeners.size).toBe(0)
  })
})
