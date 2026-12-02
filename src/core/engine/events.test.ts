import { describe, expect, it } from 'vitest'
import { BTreeSim } from '@/core/modules/btree/BTreeSim'
import { DEFAULT_CONFIG as BTREE } from '@/core/modules/btree/config'
import { DEFAULT_CONFIG as LB } from '@/core/modules/load-balancer/config'
import { LoadBalancerSim } from '@/core/modules/load-balancer/LoadBalancerSim'
import { DEFAULT_CONFIG as RL } from '@/core/modules/rate-limiter/config'
import { RateLimiterSim } from '@/core/modules/rate-limiter/RateLimiterSim'
import type { LogEvent } from './types'

function collect(sim: { onEvent(l: (e: LogEvent) => void): () => void }): LogEvent[] {
  const events: LogEvent[] = []
  sim.onEvent((e) => events.push(e))
  return events
}

describe('Load Balancer olayları', () => {
  it('sunucu çökünce ve düzelince günlüğe yazar; aynı duruma tekrar geçişte yazmaz', () => {
    const sim = new LoadBalancerSim(LB)
    const events = collect(sim)
    sim.dispatch({ type: 'setServerHealthy', serverId: 's2', healthy: false })
    sim.dispatch({ type: 'setServerHealthy', serverId: 's2', healthy: false })
    sim.dispatch({ type: 'setServerHealthy', serverId: 's2', healthy: true })
    expect(events.map((e) => e.severity)).toEqual(['error', 'success'])
    expect(events[0].message).toContain('S2')
  })

  it('reddetmeleri tek tek değil, başlangıç ve bitiş olarak (dönem) yazar', () => {
    const sim = new LoadBalancerSim(LB)
    sim.dispatch({ type: 'setRps', value: 200 })
    const events = collect(sim)
    for (let i = 0; i < 60 * 20; i++) sim.tick(1 / 60)
    const drops = sim.getSnapshot().totals.dropped
    const starts = events.filter((e) => e.message.includes('reddedilmeye başladı'))
    expect(drops).toBeGreaterThan(50)
    // Yüzlerce red olsa da günlük satırları çok daha azdır.
    expect(events.length).toBeLessThan(drops / 5)
    expect(starts.length).toBeGreaterThan(0)
  })

  it('reddetme durunca "reddetme durdu" ve adedi yazılır', () => {
    const sim = new LoadBalancerSim(LB)
    sim.dispatch({ type: 'setRps', value: 200 })
    for (let i = 0; i < 60 * 10; i++) sim.tick(1 / 60)
    const events = collect(sim)
    sim.dispatch({ type: 'setRps', value: 0 })
    for (let i = 0; i < 60 * 20; i++) sim.tick(1 / 60)
    expect(events.some((e) => /reddetme durdu \(\d+ istek\)/.test(e.message))).toBe(true)
  })

  it('abonelik iptal edilebilir', () => {
    const sim = new LoadBalancerSim(LB)
    let n = 0
    const off = sim.onEvent(() => n++)
    off()
    sim.dispatch({ type: 'setStrategy', strategy: 'ip-hash' })
    expect(n).toBe(0)
  })
})

describe('Rate Limiter olayları', () => {
  it('ani yük ve reddetme başlangıcı/bitişi yazılır', () => {
    const sim = new RateLimiterSim(RL)
    const events = collect(sim)
    sim.dispatch({ type: 'sendBurst', count: 100 })
    for (let i = 0; i < 60 * 10; i++) sim.tick(1 / 60)
    sim.dispatch({ type: 'setRps', value: 0 })
    for (let i = 0; i < 60 * 10; i++) sim.tick(1 / 60)
    const messages = events.map((e) => e.message)
    expect(messages.some((m) => m.includes('ani yük'))).toBe(true)
    expect(messages.some((m) => m.includes('reddedilmeye başladı'))).toBe(true)
    expect(messages.some((m) => /Reddetme durdu \(\d+ istek\)/.test(m))).toBe(true)
  })
})

describe('B-Tree olayları', () => {
  it('işlemi ve yapısal değişiklikleri (bölünme) yazar', () => {
    const sim = new BTreeSim(BTREE)
    const events = collect(sim)
    for (const key of [40, 50, 60, 70, 80, 90]) sim.dispatch({ type: 'insert', key })
    const messages = events.map((e) => e.message)
    expect(messages.some((m) => m.startsWith('Ekleme: 40'))).toBe(true)
    expect(messages.some((m) => m.startsWith('Düğüm bölündü'))).toBe(true)
  })

  it('olmayan anahtarı silmek hata olayı üretir', () => {
    const sim = new BTreeSim(BTREE)
    const events = collect(sim)
    sim.dispatch({ type: 'delete', key: 999 })
    expect(events.some((e) => e.severity === 'error')).toBe(true)
  })
})
