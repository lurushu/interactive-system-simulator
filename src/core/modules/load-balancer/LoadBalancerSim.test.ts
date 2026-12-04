import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from './config'
import { LoadBalancerSim } from './LoadBalancerSim'
import type { LoadBalancerConfig } from './types'

const STEP = 1 / 60

function run(sim: LoadBalancerSim, seconds: number): void {
  for (let i = 0; i < Math.round(seconds / STEP); i++) sim.tick(STEP)
}

const config = (patch: Partial<LoadBalancerConfig> = {}): LoadBalancerConfig => ({
  ...DEFAULT_CONFIG,
  ...patch,
})

const servedBy = (sim: LoadBalancerSim) =>
  Object.fromEntries(sim.getSnapshot().servers.map((s) => [s.id, s.served]))

describe('LoadBalancerSim', () => {
  it('aynı seed aynı sonucu üretir (deterministik)', () => {
    const a = new LoadBalancerSim(config())
    const b = new LoadBalancerSim(config())
    run(a, 20)
    run(b, 20)
    expect(JSON.stringify(a.getSnapshot())).toBe(JSON.stringify(b.getSnapshot()))
  })

  it('istekler kaybolmaz: üretilen = biten + reddedilen + sistemde olan', () => {
    const sim = new LoadBalancerSim(config({ rps: 60 })) // aşırı yük: kayıp da olsun
    run(sim, 30)
    const snap = sim.getSnapshot()
    const moving = snap.packets.filter((p) => p.status === 'moving').length
    const inServers = snap.servers.reduce((n, s) => n + s.active + s.queued, 0)
    expect(snap.totals.dropped).toBeGreaterThan(0)
    expect(snap.totals.spawned).toBe(snap.totals.completed + snap.totals.dropped + moving + inServers)
  })

  it('Round Robin hafif yükte sunucuları eşit kullanır', () => {
    const sim = new LoadBalancerSim(config({ rps: 10, strategy: 'round-robin' }))
    run(sim, 60)
    const served = Object.values(servedBy(sim))
    expect(Math.max(...served) - Math.min(...served)).toBeLessThanOrEqual(3)
    expect(sim.getSnapshot().totals.dropped).toBe(0)
  })

  it('Weighted Round Robin yükü ağırlıkla orantılı dağıtır', () => {
    const sim = new LoadBalancerSim(config({ rps: 20, strategy: 'weighted-round-robin' }))
    run(sim, 60)
    const served = servedBy(sim)
    expect(Math.abs(served.s3 - 2 * served.s1)).toBeLessThanOrEqual(5)
    expect(Math.abs(served.s4 - 2 * served.s2)).toBeLessThanOrEqual(5)
  })

  it('Weighted RR, küçük sunucuları taşıran yükte Round Robin\'den az kayıp verir', () => {
    const loss = (strategy: LoadBalancerConfig['strategy']) => {
      const sim = new LoadBalancerSim(config({ rps: 30, strategy }))
      run(sim, 60)
      return sim.getSnapshot().totals.dropped
    }
    expect(loss('weighted-round-robin')).toBeLessThan(loss('round-robin'))
  })

  it('sağlıksız sunucuya yeni istek göndermez', () => {
    const sim = new LoadBalancerSim(config({ rps: 10 }))
    sim.dispatch({ type: 'setServerHealthy', serverId: 's2', healthy: false })
    run(sim, 30)
    expect(servedBy(sim).s2).toBe(0)
    expect(sim.getSnapshot().totals.dropped).toBe(0)
  })

  it('tüm sunucular sağlıksızsa her istek reddedilir', () => {
    const sim = new LoadBalancerSim(config({ rps: 10 }))
    for (const id of ['s1', 's2', 's3', 's4']) {
      sim.dispatch({ type: 'setServerHealthy', serverId: id, healthy: false })
    }
    run(sim, 20)
    const { totals } = sim.getSnapshot()
    expect(totals.completed).toBe(0)
    expect(totals.dropped).toBeGreaterThan(0)
    expect(sim.getMetrics().find((m) => m.key === 'dropRate')!.value).toBe(100)
  })

  it('RPS 0 olunca akış durur ve ekran temizlenir', () => {
    const sim = new LoadBalancerSim(config({ rps: 20 }))
    run(sim, 5)
    sim.dispatch({ type: 'setRps', value: 0 })
    run(sim, 5)
    expect(sim.getSnapshot().packets).toHaveLength(0)
  })

  it('gecikme, iki bacak süresinden kısa olamaz', () => {
    const sim = new LoadBalancerSim(config({ rps: 2 }))
    run(sim, 30)
    const avg = sim.getMetrics().find((m) => m.key === 'latencyAvg')!.value
    expect(avg).toBeGreaterThanOrEqual(2 * DEFAULT_CONFIG.travelTime * 1000 - 1)
  })

  it('strateji komutu etiketi değiştirir', () => {
    const sim = new LoadBalancerSim(config())
    sim.dispatch({ type: 'setStrategy', strategy: 'ip-hash' })
    expect(sim.getSnapshot().strategyLabel).toBe('IP Hash')
  })

  it('reset akışı sıfırlar ama kullanıcı ayarlarını korur', () => {
    const sim = new LoadBalancerSim(config())
    sim.dispatch({ type: 'setRps', value: 33 })
    sim.dispatch({ type: 'setStrategy', strategy: 'least-connections' })
    sim.dispatch({ type: 'setServerWeight', serverId: 's1', weight: 7 })
    run(sim, 10)
    sim.reset()
    const snap = sim.getSnapshot()
    expect(snap.time).toBe(0)
    expect(snap.packets).toHaveLength(0)
    expect(snap.totals).toEqual({ spawned: 0, completed: 0, dropped: 0 })
    expect(snap.rps).toBe(33)
    expect(snap.strategy).toBe('least-connections')
    expect(snap.servers[0].weight).toBe(7)
  })

  it('reset sonrası aynı akışı yeniden üretir', () => {
    const sim = new LoadBalancerSim(config())
    run(sim, 10)
    const first = JSON.stringify(sim.getSnapshot())
    sim.reset()
    run(sim, 10)
    expect(JSON.stringify(sim.getSnapshot())).toBe(first)
  })

  it('geçersiz komutları reddeder', () => {
    const sim = new LoadBalancerSim(config())
    expect(() => sim.dispatch({ type: 'setRps', value: -1 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setServerWeight', serverId: 's1', weight: 0 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setServerHealthy', serverId: 'yok', healthy: true })).toThrow()
  })

  it('DEFAULT_CONFIG komutlardan etkilenmez', () => {
    const sim = new LoadBalancerSim(DEFAULT_CONFIG)
    sim.dispatch({ type: 'setServerWeight', serverId: 's1', weight: 9 })
    expect(DEFAULT_CONFIG.servers[0].weight).toBe(1)
  })
})

describe('LoadBalancerSim gecikme yüzdelikleri', () => {
  it('p50 ≤ p95 ≤ p99 sırası korunur', () => {
    const sim = new LoadBalancerSim(DEFAULT_CONFIG)
    for (let i = 0; i < 60 * 20; i++) sim.tick(1 / 60)
    const v = (key: string) => sim.getMetrics().find((m) => m.key === key)!.value
    expect(v('latencyP50')).toBeGreaterThan(0)
    expect(v('latencyP50')).toBeLessThanOrEqual(v('latencyP95'))
    expect(v('latencyP95')).toBeLessThanOrEqual(v('latencyP99'))
  })
})
