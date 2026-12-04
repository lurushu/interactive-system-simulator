import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from './config'
import { LsmSim } from './LsmSim'
import type { LsmConfig } from './types'

function run(sim: LsmSim, seconds: number): void {
  for (let i = 0; i < seconds * 60; i++) sim.tick(1 / 60)
}
const metric = (sim: LsmSim, key: string) => sim.getMetrics().find((x) => x.key === key)!.value
const make = (over: Partial<LsmConfig> = {}) => new LsmSim({ ...DEFAULT_CONFIG, ...over })

describe('LsmSim', () => {
  it('memtable dolunca L0\'a flush edilir', () => {
    const sim = make({ readRate: 0 })
    run(sim, 5)
    const s = sim.getSnapshot()
    expect(s.levels[0].tables.length + s.totals.compactions).toBeGreaterThan(0)
    expect(s.memtable.size).toBeLessThanOrEqual(s.memtable.capacity)
  })

  it('compaction tabloları birleştirir ve yinelenen anahtarları eler (küçük anahtar uzayı)', () => {
    const sim = make({ keySpace: 30, readRate: 0 })
    run(sim, 30)
    const s = sim.getSnapshot()
    expect(s.totals.compactions).toBeGreaterThan(0)
    const stored = s.levels.flatMap((l) => l.tables).reduce((n, t) => n + t.size, 0)
    expect(stored).toBeLessThan(s.totals.diskWrites)
  })

  it('yazma yükseltgemesi 1\'den büyüktür ve tiered, leveled\'dan düşüktür', () => {
    const leveled = make({ strategy: 'leveled', readRate: 0, writeRate: 40 })
    const tiered = make({ strategy: 'tiered', readRate: 0, writeRate: 40 })
    run(leveled, 60)
    run(tiered, 60)
    expect(metric(leveled, 'writeAmp')).toBeGreaterThan(1)
    expect(metric(tiered, 'writeAmp')).toBeLessThan(metric(leveled, 'writeAmp'))
  })

  it('tiered, leveled\'dan daha çok tablo okur (okuma yükseltgemesi)', () => {
    const base = { readRate: 40, writeRate: 40, bloomFilters: false }
    const leveled = make({ ...base, strategy: 'leveled' })
    const tiered = make({ ...base, strategy: 'tiered' })
    run(leveled, 60)
    run(tiered, 60)
    expect(metric(tiered, 'readAmp')).toBeGreaterThan(metric(leveled, 'readAmp'))
  })

  it('bloom filter gereksiz tablo okumalarını azaltır', () => {
    const base = { strategy: 'tiered' as const, readRate: 40, writeRate: 40 }
    const on = make({ ...base, bloomFilters: true })
    const off = make({ ...base, bloomFilters: false })
    run(on, 60)
    run(off, 60)
    expect(metric(on, 'readAmp')).toBeLessThan(metric(off, 'readAmp'))
  })

  it('compaction yavaşsa write stall olur', () => {
    const sim = make({ writeRate: 90, compactionRate: 15, readRate: 0 })
    run(sim, 40)
    expect(sim.getSnapshot().totals.stalls).toBeGreaterThan(0)
  })

  it('hızlı compaction ile stall olmaz', () => {
    const sim = make({ writeRate: 30, compactionRate: 200, readRate: 0 })
    run(sim, 40)
    expect(sim.getSnapshot().totals.stalls).toBe(0)
  })

  it('strateji değişince başa sarar', () => {
    const sim = make()
    run(sim, 10)
    sim.dispatch({ type: 'setStrategy', strategy: 'tiered' })
    expect(sim.getSnapshot().totals.userWrites).toBe(0)
    expect(sim.getSnapshot().strategy).toBe('tiered')
  })

  it('geçersiz değerleri reddeder', () => {
    const sim = make()
    expect(() => sim.dispatch({ type: 'setCompactionRate', value: 0 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setMemtableSize', value: 1 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setWriteRate', value: -1 })).toThrow(RangeError)
  })
})
