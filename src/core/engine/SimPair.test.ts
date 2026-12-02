import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG as LB } from '@/core/modules/load-balancer/config'
import { LoadBalancerSim } from '@/core/modules/load-balancer/LoadBalancerSim'
import type { LoadBalancerCommand } from '@/core/modules/load-balancer/types'
import { DEFAULT_CONFIG as RL } from '@/core/modules/rate-limiter/config'
import { RateLimiterSim } from '@/core/modules/rate-limiter/RateLimiterSim'
import type { RateLimiterCommand } from '@/core/modules/rate-limiter/types'
import { SimPair } from './SimPair'

const rlPerSide = (c: RateLimiterCommand) => c.type === 'setAlgorithm'
const lbPerSide = (c: LoadBalancerCommand) => c.type === 'setStrategy'

function rlPair() {
  const pair = new SimPair(new RateLimiterSim(RL), new RateLimiterSim(RL), rlPerSide)
  pair.side('b').dispatch({ type: 'setAlgorithm', algorithm: 'leaky-bucket' })
  return pair
}

describe('SimPair', () => {
  it('tick ve reset iki tarafa da uygulanır (tek sanal saat)', () => {
    const pair = rlPair()
    for (let i = 0; i < 120; i++) pair.tick(1 / 60)
    expect(pair.a.getSnapshot().time).toBeCloseTo(2)
    expect(pair.b.getSnapshot().time).toBeCloseTo(2)
    pair.reset()
    expect(pair.a.getSnapshot().time).toBe(0)
    expect(pair.b.getSnapshot().time).toBe(0)
  })

  it('algoritma seçimi yalnızca kendi tarafını değiştirir', () => {
    const pair = rlPair()
    expect(pair.a.getSnapshot().algorithm).toBe('token-bucket')
    expect(pair.b.getSnapshot().algorithm).toBe('leaky-bucket')
    pair.side('a').dispatch({ type: 'setAlgorithm', algorithm: 'fixed-window' })
    expect(pair.a.getSnapshot().algorithm).toBe('fixed-window')
    expect(pair.b.getSnapshot().algorithm).toBe('leaky-bucket')
  })

  it('trafik komutları hangi taraftan gelirse gelsin iki tarafa gider', () => {
    const pair = rlPair()
    pair.side('b').dispatch({ type: 'setRps', value: 42 })
    expect(pair.a.getSnapshot().rps).toBe(42)
    expect(pair.b.getSnapshot().rps).toBe(42)
    pair.side('a').dispatch({ type: 'setRate', value: 7 })
    expect(pair.b.getSnapshot().rate).toBe(7)
  })

  it('Rate Limiter: farklı algoritmalara aynı sayıda istek gelir', () => {
    const pair = rlPair()
    pair.side('a').dispatch({ type: 'sendBurst', count: 80 })
    for (let i = 0; i < 60 * 20; i++) pair.tick(1 / 60)
    const a = pair.a.getSnapshot().totals
    const b = pair.b.getSnapshot().totals
    expect(a.sent).toBe(b.sent)
    expect(a.sent).toBeGreaterThan(100)
    // Algoritmalar gerçekten farklı davranıyor.
    expect([a.rejected, a.passed]).not.toEqual([b.rejected, b.passed])
  })

  it('Load Balancer: strateji farklı olsa da gelen trafik birebir aynıdır', () => {
    const pair = new SimPair(new LoadBalancerSim(LB), new LoadBalancerSim(LB), lbPerSide)
    pair.side('b').dispatch({ type: 'setStrategy', strategy: 'weighted-round-robin' })
    pair.side('a').dispatch({ type: 'setRps', value: 40 })
    for (let i = 0; i < 60 * 30; i++) pair.tick(1 / 60)
    expect(pair.a.getSnapshot().totals.spawned).toBe(pair.b.getSnapshot().totals.spawned)
    expect(pair.a.getSnapshot().totals.dropped).not.toBe(pair.b.getSnapshot().totals.dropped)
  })

  it('görünüm olayları ve metrikleri kendi tarafından verir', () => {
    const pair = rlPair()
    let aEvents = 0
    pair.side('a').onEvent(() => aEvents++)
    pair.side('b').dispatch({ type: 'setAlgorithm', algorithm: 'sliding-window' })
    expect(aEvents).toBe(0)
    pair.side('a').dispatch({ type: 'setAlgorithm', algorithm: 'sliding-window' })
    expect(aEvents).toBe(1)
    expect(pair.side('b').getMetrics().length).toBeGreaterThan(0)
  })
})
