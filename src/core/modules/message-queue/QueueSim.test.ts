import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from './config'
import { QueueSim } from './QueueSim'

function run(sim: QueueSim, seconds: number): void {
  for (let i = 0; i < seconds * 60; i++) sim.tick(1 / 60)
}

describe('QueueSim', () => {
  it('yeterli tüketiciyle gecikme (lag) sınırlı kalır', () => {
    const sim = new QueueSim({ ...DEFAULT_CONFIG, consumers: 4, producerRate: 20, consumerRate: 10 })
    run(sim, 30)
    expect(sim.getSnapshot().totalLag).toBeLessThan(20)
    expect(sim.getSnapshot().totals.rejected).toBe(0)
  })

  it('yetersiz tüketicide lag büyür ve geri basınçla mesaj reddedilir', () => {
    const sim = new QueueSim({ ...DEFAULT_CONFIG, consumers: 1, producerRate: 60, consumerRate: 5 })
    run(sim, 30)
    const s = sim.getSnapshot()
    expect(s.totalLag).toBeGreaterThan(50)
    expect(s.totals.rejected).toBeGreaterThan(0)
  })

  it('tüketici partition sayısından fazlaysa fazlalar boşta kalır', () => {
    const sim = new QueueSim({ ...DEFAULT_CONFIG, partitions: 2, consumers: 5 })
    const idle = sim.getSnapshot().consumers.filter((c) => c.state === 'idle')
    expect(idle).toHaveLength(3)
  })

  it('tüketici çökünce yeniden dengelenir ve partition\'lar kalanlara dağılır', () => {
    const sim = new QueueSim({ ...DEFAULT_CONFIG, partitions: 4, consumers: 2 })
    run(sim, 2)
    sim.dispatch({ type: 'crashConsumer', consumerId: 0 })
    expect(sim.getSnapshot().rebalanceRemaining).toBeGreaterThan(0)
    expect(sim.getSnapshot().partitions.every((p) => p.owner === null)).toBe(true)
    run(sim, 3)
    const s = sim.getSnapshot()
    expect(s.rebalanceRemaining).toBe(0)
    expect(s.partitions.every((p) => p.owner === 1)).toBe(true)
    expect(s.consumers[0].state).toBe('down')
  })

  it('sıcak anahtar: 0. partition diğerlerinden çok dolar', () => {
    const sim = new QueueSim({ ...DEFAULT_CONFIG, skew: 0.8, consumers: 4, consumerRate: 3, producerRate: 30 })
    run(sim, 20)
    const depths = sim.getSnapshot().partitions.map((p) => p.depth)
    expect(depths[0]).toBeGreaterThan(Math.max(...depths.slice(1)))
  })

  it('geçersiz değerleri reddeder', () => {
    const sim = new QueueSim(DEFAULT_CONFIG)
    expect(() => sim.dispatch({ type: 'setPartitions', value: 0 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setSkew', value: 2 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'crashConsumer', consumerId: 99 })).toThrow(RangeError)
  })
})
