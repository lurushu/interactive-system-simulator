import { describe, expect, it } from 'vitest'
import type { LogEvent } from '@/core/engine/types'
import { DEFAULT_CONFIG } from './config'
import { CacheSim } from './CacheSim'
import type { CacheConfig } from './types'

const STEP = 1 / 60
const run = (sim: CacheSim, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) sim.tick(STEP)
}
const quiet = (patch: Partial<CacheConfig> = {}) => new CacheSim({ ...DEFAULT_CONFIG, rps: 0, ...patch })
const metric = (sim: CacheSim, key: string) => sim.getMetrics().find((m) => m.key === key)!.value

describe('Cache-Aside akışı', () => {
  it('ilk istek miss: veritabanına gider, önbelleğe yazılır ve istemciye döner', () => {
    const sim = quiet()
    sim.dispatch({ type: 'request', key: 7 })
    run(sim, 5)
    const s = sim.getSnapshot()
    expect(s.totals).toMatchObject({ requests: 1, hits: 0, misses: 1 })
    expect(s.slots.map((x) => x.key)).toEqual([7])
    expect(s.packets).toHaveLength(0)
  })

  it('aynı anahtarın ikinci isteği hit olur ve miss\'ten çok daha hızlıdır', () => {
    const miss = quiet()
    miss.dispatch({ type: 'request', key: 3 })
    run(miss, 5)
    const missLatency = metric(miss, 'latencyAvg')

    const sim = quiet()
    sim.dispatch({ type: 'request', key: 3 })
    run(sim, 5)
    sim.dispatch({ type: 'request', key: 3 })
    run(sim, 5)
    expect(sim.getSnapshot().totals).toMatchObject({ hits: 1, misses: 1 })
    // Ortalama = (miss + hit) / 2; hit = 2 bacak, miss = 4 bacak + veritabanı süresi.
    const { travelTime, dbTime } = DEFAULT_CONFIG
    const hitLatency = 2 * travelTime * 1000
    expect(missLatency).toBeCloseTo((4 * travelTime + dbTime) * 1000, -1)
    expect(metric(sim, 'latencyAvg')).toBeCloseTo((missLatency + hitLatency) / 2, -1)
    expect(hitLatency).toBeLessThan(missLatency / 2)
  })

  it('kapasite dolunca yeni anahtar kurbanı atar ve atılan listede görünür, sonra silinir', () => {
    const sim = quiet({ capacity: 2, policy: 'lru' })
    for (const key of [1, 2]) {
      sim.dispatch({ type: 'request', key })
      run(sim, 4)
    }
    sim.dispatch({ type: 'request', key: 3 })
    run(sim, 2.2) // tahliye ~1,85 sn'de olur; atılan kayıt ekranda ~1,6 sn kalır
    const s = sim.getSnapshot()
    expect(s.totals.evictions).toBe(1)
    expect(s.slots.map((x) => x.key).sort()).toEqual([2, 3])
    expect(s.evicted.map((e) => e.key)).toEqual([1])
    run(sim, 3)
    expect(sim.getSnapshot().evicted).toHaveLength(0)
  })

  it('LFU, sık istenen anahtarı atmaz', () => {
    const sim = quiet({ capacity: 2, policy: 'lfu' })
    for (const key of [1, 1, 1, 2, 3]) {
      sim.dispatch({ type: 'request', key })
      run(sim, 4)
    }
    const keys = sim.getSnapshot().slots.map((s) => s.key)
    expect(keys).toContain(1)
    expect(keys).not.toContain(2)
  })

  it('slotlar tahliye sırasında gelir ve rank 0 bir sonraki kurbandır', () => {
    const sim = quiet({ capacity: 3 })
    for (const key of [1, 2, 3]) {
      sim.dispatch({ type: 'request', key })
      run(sim, 4)
    }
    expect(sim.getSnapshot().slots.map((s) => [s.key, s.rank])).toEqual([[1, 0], [2, 1], [3, 2]])
  })
})

describe('trafik ve metrikler', () => {
  it('sıcak anahtarlar düz trafikten çok daha yüksek hit oranı verir', () => {
    const ratio = (skew: number) => {
      const sim = new CacheSim({ ...DEFAULT_CONFIG, skew, rps: 30 })
      run(sim, 60)
      return metric(sim, 'hitRatio')
    }
    expect(ratio(1.5)).toBeGreaterThan(ratio(0) + 20)
  })

  it('büyük önbellek küçüğünden daha yüksek hit oranı verir', () => {
    const ratio = (capacity: number) => {
      const sim = new CacheSim({ ...DEFAULT_CONFIG, capacity, rps: 30 })
      run(sim, 60)
      return metric(sim, 'hitRatio')
    }
    expect(ratio(16)).toBeGreaterThan(ratio(2))
  })

  it('aynı tohum aynı sonucu verir (deterministik)', () => {
    const totals = () => {
      const sim = new CacheSim({ ...DEFAULT_CONFIG, rps: 20 })
      run(sim, 20)
      return sim.getSnapshot().totals
    }
    expect(totals()).toEqual(totals())
  })

  it('sendScan sıralı anahtarlar ister; bol tahliye olur', () => {
    const sim = quiet({ capacity: 4 })
    sim.dispatch({ type: 'sendScan', count: 20 })
    run(sim, 10)
    expect(sim.getSnapshot().totals.requests).toBe(20)
    expect(sim.getSnapshot().totals.evictions).toBeGreaterThan(10)
  })

  it('doluluk metriği slot sayısını gösterir', () => {
    const sim = quiet({ capacity: 5 })
    sim.dispatch({ type: 'request', key: 1 })
    run(sim, 4)
    const fill = sim.getMetrics().find((m) => m.key === 'fill')!
    expect(fill.value).toBe(1)
    expect(fill.unit).toEqual({ key: 'unit.slotsOf', params: { cap: 5 } })
  })
})

describe('komutlar', () => {
  it('politika değişince önbellek boşalır; kapasite küçülünce kurbanlar atılır', () => {
    const sim = quiet({ capacity: 4 })
    for (const key of [1, 2, 3, 4]) {
      sim.dispatch({ type: 'request', key })
      run(sim, 4)
    }
    sim.dispatch({ type: 'setCapacity', value: 2 })
    expect(sim.getSnapshot().slots).toHaveLength(2)
    expect(sim.getSnapshot().totals.evictions).toBe(2)
    sim.dispatch({ type: 'setPolicy', policy: 'lfu' })
    expect(sim.getSnapshot().slots).toHaveLength(0)
    expect(sim.getSnapshot().policy).toBe('lfu')
  })

  it('geçersiz girdileri reddeder', () => {
    const sim = quiet()
    expect(() => sim.dispatch({ type: 'setCapacity', value: 0 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setCapacity', value: 99 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setSkew', value: -1 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'request', key: 999 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'sendScan', count: 0 })).toThrow(RangeError)
  })

  it('reset önbelleği ve sayaçları sıfırlar, ayarları korur', () => {
    const sim = quiet({ capacity: 5 })
    sim.dispatch({ type: 'setPolicy', policy: 'lfu' })
    sim.dispatch({ type: 'request', key: 1 })
    run(sim, 4)
    sim.reset()
    const s = sim.getSnapshot()
    expect(s.slots).toHaveLength(0)
    expect(s.totals).toEqual({ requests: 0, hits: 0, misses: 0, evictions: 0 })
    expect(s.policy).toBe('lfu')
    expect(s.capacity).toBe(5)
  })

  it('olay günlüğü: dolma ve tahliye dönemi yazılır, her tahliye ayrı satır olmaz', () => {
    const sim = new CacheSim({ ...DEFAULT_CONFIG, rps: 40, skew: 0, capacity: 3 })
    const events: LogEvent[] = []
    sim.onEvent((e) => events.push(e))
    run(sim, 20)
    const evictions = sim.getSnapshot().totals.evictions
    expect(evictions).toBeGreaterThan(50)
    expect(events.some((e) => e.message.key === 'cache.log.full')).toBe(true)
    expect(events.some((e) => e.message.key === 'cache.log.evictStart')).toBe(true)
    expect(events.length).toBeLessThan(evictions / 5)
  })
})
