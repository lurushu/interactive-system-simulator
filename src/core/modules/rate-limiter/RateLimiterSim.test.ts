import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from './config'
import { RateLimiterSim } from './RateLimiterSim'
import type { RateLimiterConfig } from './types'

const STEP = 1 / 60

function run(sim: RateLimiterSim, seconds: number): void {
  for (let i = 0; i < Math.round(seconds / STEP); i++) sim.tick(STEP)
}

const config = (patch: Partial<RateLimiterConfig> = {}): RateLimiterConfig => ({ ...DEFAULT_CONFIG, ...patch })

describe('RateLimiterSim', () => {
  it('aynı seed aynı sonucu üretir (deterministik)', () => {
    const a = new RateLimiterSim(config())
    const b = new RateLimiterSim(config())
    run(a, 20)
    run(b, 20)
    expect(JSON.stringify(a.getSnapshot())).toBe(JSON.stringify(b.getSnapshot()))
  })

  it.each(['token-bucket', 'leaky-bucket', 'fixed-window', 'sliding-window'] as const)(
    "%s: istekler kaybolmaz (üretilen = geçen + reddedilen + kuyrukta + limiter'a yolda)",
    (algorithm) => {
      const sim = new RateLimiterSim(config({ algorithm, rps: 40 }))
      run(sim, 20)
      const { totals, packets } = sim.getSnapshot()
      const queued = packets.filter((p) => p.status === 'queued').length
      const toLimiter = packets.filter((p) => p.leg === 'toLimiter' && p.status === 'moving').length
      expect(totals.rejected).toBeGreaterThan(0)
      expect(totals.sent).toBe(totals.passed + totals.rejected + queued + toLimiter)
      expect(totals.delivered).toBeLessThanOrEqual(totals.passed)
    },
  )

  it('Token Bucket uzun vadede ≈ rate × süre + burst istek geçirir', () => {
    const sim = new RateLimiterSim(config({ algorithm: 'token-bucket', rps: 50, rate: 10, burst: 10 }))
    run(sim, 60)
    expect(sim.getSnapshot().totals.passed).toBeGreaterThan(560)
    expect(sim.getSnapshot().totals.passed).toBeLessThan(640)
  })

  it("Leaky Bucket kuyruğu burst'ü aşmaz ve çıkış hızı rate'i aşmaz", () => {
    const sim = new RateLimiterSim(config({ algorithm: 'leaky-bucket', rps: 50, rate: 10, burst: 5 }))
    let maxQueue = 0
    for (let i = 0; i < 60 * 30; i++) {
      sim.tick(STEP)
      maxQueue = Math.max(maxQueue, sim.getSnapshot().limiter.level)
    }
    expect(maxQueue).toBeLessThanOrEqual(5)
    expect(sim.getSnapshot().totals.passed).toBeLessThanOrEqual(10 * 30 + 2)
  })

  it('sendBurst: dolu Token Bucket tüm ani yükü geçirir', () => {
    const sim = new RateLimiterSim(config({ rps: 0, rate: 5, burst: 20 }))
    sim.dispatch({ type: 'sendBurst', count: 20 })
    run(sim, 2)
    expect(sim.getSnapshot().totals).toMatchObject({ sent: 20, passed: 20, rejected: 0 })
  })

  it('sendBurst: burst kapasitesinden fazlası reddedilir', () => {
    const sim = new RateLimiterSim(config({ rps: 0, rate: 5, burst: 10 }))
    sim.dispatch({ type: 'sendBurst', count: 20 })
    run(sim, 2)
    const { totals } = sim.getSnapshot()
    expect(totals.sent).toBe(20)
    expect(totals.passed).toBeGreaterThanOrEqual(10)
    expect(totals.passed).toBeLessThanOrEqual(11) // 2 sn içinde ≤ 1 jeton daha dolabilir
    expect(totals.passed + totals.rejected).toBe(20)
  })

  it('algoritma değişince kuyruktakiler reddedilir ve tutarlılık bozulmaz', () => {
    const sim = new RateLimiterSim(config({ algorithm: 'leaky-bucket', rps: 40, rate: 5, burst: 15 }))
    run(sim, 5)
    expect(sim.getSnapshot().packets.some((p) => p.status === 'queued')).toBe(true)
    sim.dispatch({ type: 'setAlgorithm', algorithm: 'token-bucket' })
    const { totals, packets } = sim.getSnapshot()
    const toLimiter = packets.filter((p) => p.leg === 'toLimiter' && p.status === 'moving').length
    expect(packets.some((p) => p.status === 'queued')).toBe(false)
    expect(totals.sent).toBe(totals.passed + totals.rejected + toLimiter)
  })

  it("kuyruktaki paketlerin sırası 0'dan başlayıp ardışık gider", () => {
    const sim = new RateLimiterSim(config({ algorithm: 'leaky-bucket', rps: 40, rate: 5, burst: 15 }))
    run(sim, 5)
    const positions = sim
      .getSnapshot()
      .packets.filter((p) => p.status === 'queued')
      .map((p) => p.queuePosition)
      .sort((a, b) => a! - b!)
    expect(positions).toEqual(positions.map((_, i) => i))
  })

  it('RPS 0 olunca akış durur ve ekran temizlenir', () => {
    const sim = new RateLimiterSim(config())
    run(sim, 5)
    sim.dispatch({ type: 'setRps', value: 0 })
    run(sim, 5)
    expect(sim.getSnapshot().packets.filter((p) => p.status !== 'queued')).toHaveLength(0)
  })

  it('reset akışı sıfırlar ama kullanıcı ayarlarını korur', () => {
    const sim = new RateLimiterSim(config())
    sim.dispatch({ type: 'setRps', value: 33 })
    sim.dispatch({ type: 'setAlgorithm', algorithm: 'sliding-window' })
    sim.dispatch({ type: 'setRate', value: 7 })
    sim.dispatch({ type: 'setBurst', value: 9 })
    run(sim, 10)
    sim.reset()
    const s = sim.getSnapshot()
    expect(s.time).toBe(0)
    expect(s.packets).toHaveLength(0)
    expect(s.totals).toEqual({ sent: 0, passed: 0, rejected: 0, delivered: 0 })
    expect([s.rps, s.algorithm, s.rate, s.burst]).toEqual([33, 'sliding-window', 7, 9])
  })

  it("kuyruk metriği yalnızca Leaky Bucket'ta görünür", () => {
    const has = (a: RateLimiterConfig['algorithm']) =>
      new RateLimiterSim(config({ algorithm: a })).getMetrics().some((m) => m.key === 'queueDepth')
    expect(has('leaky-bucket')).toBe(true)
    expect(has('token-bucket')).toBe(false)
  })

  it('geçersiz komutları reddeder', () => {
    const sim = new RateLimiterSim(config())
    expect(() => sim.dispatch({ type: 'setRps', value: -1 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setRate', value: 0 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setBurst', value: 0 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'sendBurst', count: 0 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'sendBurst', count: 1.5 })).toThrow(RangeError)
  })
})
