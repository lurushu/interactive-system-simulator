import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from './config'
import { SkipListSim } from './SkipListSim'
import type { SkipListConfig } from './types'

const make = (over: Partial<SkipListConfig> = {}) => new SkipListSim({ ...DEFAULT_CONFIG, insertRate: 0, searchRate: 0, ...over })
const keys = (sim: SkipListSim) => sim.getSnapshot().nodes.map((n) => n.key)

describe('SkipListSim', () => {
  it('anahtarlar her zaman sıralı ve benzersizdir', () => {
    const sim = make({ initialKeys: 0 })
    for (const key of [50, 10, 30, 20, 40, 10, 50]) sim.dispatch({ type: 'insert', key })
    expect(keys(sim)).toEqual([10, 20, 30, 40, 50])
  })

  it('silme düğümü kaldırır, olmayan anahtar listeyi değiştirmez', () => {
    const sim = make({ initialKeys: 0 })
    for (const key of [1, 2, 3]) sim.dispatch({ type: 'insert', key })
    sim.dispatch({ type: 'delete', key: 2 })
    sim.dispatch({ type: 'delete', key: 99 })
    expect(keys(sim)).toEqual([1, 3])
  })

  it('arama mevcut anahtarı bulur, olmayanı bulamaz', () => {
    const sim = make({ initialKeys: 0 })
    for (const key of [5, 15, 25]) sim.dispatch({ type: 'insert', key })
    sim.dispatch({ type: 'search', key: 15 })
    expect(sim.getSnapshot().lastOp).toMatchObject({ kind: 'search', key: 15, found: true })
    sim.dispatch({ type: 'search', key: 16 })
    expect(sim.getSnapshot().lastOp).toMatchObject({ found: false })
  })

  it('arama yolu baş sentinel ile başlar ve taban seviyede biter', () => {
    const sim = make({ initialKeys: 0 })
    for (const key of [10, 20, 30]) sim.dispatch({ type: 'insert', key })
    sim.dispatch({ type: 'search', key: 30 })
    const path = sim.getSnapshot().lastOp!.path
    expect(path[0]).toEqual({ index: -1, level: 7 })
    expect(path[path.length - 1].level).toBe(0)
  })

  it('karşılaştırma sayısı doğrusal değil logaritmik büyür', () => {
    const sim = make({ initialKeys: 0, searchRate: 20, promoteProbability: 0.5 })
    sim.dispatch({ type: 'insertRandom', count: 60 })
    for (let i = 0; i < 60 * 40; i++) sim.tick(1 / 60)
    const s = sim.getSnapshot()
    expect(s.nodes.length).toBe(60)
    expect(s.avgComparisons).toBeGreaterThan(1)
    // 60 elemanlı bağlı listede ortalama ~30 karşılaştırma gerekirdi.
    expect(s.avgComparisons).toBeLessThan(20)
  })

  it('kule yüksekliği MAX_LEVEL\'ı aşmaz ve olasılık arttıkça kuleler uzar', () => {
    const low = make({ initialKeys: 0, promoteProbability: 0.2 })
    const high = make({ initialKeys: 0, promoteProbability: 0.8 })
    low.dispatch({ type: 'insertRandom', count: 50 })
    high.dispatch({ type: 'insertRandom', count: 50 })
    expect(high.getSnapshot().totalPointers).toBeGreaterThan(low.getSnapshot().totalPointers)
    expect(Math.max(...high.getSnapshot().nodes.map((n) => n.height))).toBeLessThanOrEqual(high.getSnapshot().maxLevel)
  })

  it('otomatik ekleme sınırda durur', () => {
    const sim = make({ initialKeys: 0, insertRate: 20 })
    for (let i = 0; i < 60 * 30; i++) sim.tick(1 / 60)
    expect(sim.getSnapshot().nodes.length).toBe(30)
  })

  it('geçersiz değerleri reddeder', () => {
    const sim = make()
    expect(() => sim.dispatch({ type: 'insert', key: 0 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'insert', key: 1.5 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setPromoteProbability', value: 1 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'insertRandom', count: 0 })).toThrow(RangeError)
  })
})
