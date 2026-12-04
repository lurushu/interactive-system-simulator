import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from './config'
import { bloomIndices } from './hash'
import { BloomSim } from './BloomSim'

function run(sim: BloomSim, seconds: number): void {
  for (let i = 0; i < seconds * 60; i++) sim.tick(1 / 60)
}

describe('bloomIndices', () => {
  it('deterministiktir ve aralık içindedir', () => {
    const a = bloomIndices('x', 5, 100)
    expect(a).toEqual(bloomIndices('x', 5, 100))
    expect(a).toHaveLength(5)
    expect(a.every((i) => i >= 0 && i < 100)).toBe(true)
  })
})

describe('BloomSim', () => {
  it('eklenen elemanlar için asla yanlış negatif vermez (üye sorguları hep pozitif)', () => {
    const sim = new BloomSim({ ...DEFAULT_CONFIG, memberQueryShare: 1, insertRate: 0, queryRate: 20 })
    sim.dispatch({ type: 'insertBatch', count: 30 })
    run(sim, 10)
    const s = sim.getSnapshot()
    expect(s.queries.truePositive).toBeGreaterThan(0)
    expect(s.queries.negative).toBe(0)
    expect(s.queries.falsePositive).toBe(0)
  })

  it('doldukça yanlış pozitif oranı artar', () => {
    const sim = new BloomSim({ ...DEFAULT_CONFIG, bits: 64, insertRate: 0, queryRate: 0 })
    const low = sim.getSnapshot().theoreticalFpRate
    sim.dispatch({ type: 'insertBatch', count: 40 })
    expect(sim.getSnapshot().theoreticalFpRate).toBeGreaterThan(low)
    expect(sim.getSnapshot().fillRatio).toBeGreaterThan(0.5)
  })

  it('ölçülen yanlış pozitif oranı kurama yakındır', () => {
    const sim = new BloomSim({ ...DEFAULT_CONFIG, bits: 256, hashes: 3, insertRate: 0, queryRate: 100, memberQueryShare: 0 })
    sim.dispatch({ type: 'insertBatch', count: 60 })
    run(sim, 60)
    const s = sim.getSnapshot()
    expect(Math.abs(s.observedFpRate - s.theoreticalFpRate)).toBeLessThan(0.05)
  })

  it('bit sayısı değişince filtre sıfırlanır', () => {
    const sim = new BloomSim(DEFAULT_CONFIG)
    sim.dispatch({ type: 'insertBatch', count: 10 })
    sim.dispatch({ type: 'setBits', value: 64 })
    const s = sim.getSnapshot()
    expect(s.inserted).toBe(0)
    expect(s.bits).toHaveLength(64)
  })

  it('geçersiz değerleri reddeder', () => {
    const sim = new BloomSim(DEFAULT_CONFIG)
    expect(() => sim.dispatch({ type: 'setHashes', value: 0 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setBits', value: 4 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'insertBatch', count: 0 })).toThrow(RangeError)
  })
})
