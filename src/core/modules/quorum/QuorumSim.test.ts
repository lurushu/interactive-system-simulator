import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from './config'
import { QuorumSim } from './QuorumSim'

function run(sim: QuorumSim, seconds: number): void {
  for (let i = 0; i < seconds * 60; i++) sim.tick(1 / 60)
}

describe('QuorumSim', () => {
  it('R+W>N, bölünme yokken: bayat okuma olmaz', () => {
    const sim = new QuorumSim({ ...DEFAULT_CONFIG, writeQuorum: 3, readQuorum: 3 })
    run(sim, 40)
    const s = sim.getSnapshot()
    expect(s.strong).toBe(true)
    expect(s.totals.reads).toBeGreaterThan(0)
    expect(s.totals.stale).toBe(0)
  })

  it('R+W<=N: bayat okuma görülebilir', () => {
    const sim = new QuorumSim({ ...DEFAULT_CONFIG, writeQuorum: 1, readQuorum: 1, writeRate: 8, readRate: 20, antiEntropyInterval: 100 })
    run(sim, 40)
    expect(sim.getSnapshot().strong).toBe(false)
    expect(sim.getSnapshot().totals.stale).toBeGreaterThan(0)
  })

  it('CP: azınlık tarafı bölünmede kullanılamaz olur', () => {
    const sim = new QuorumSim({ ...DEFAULT_CONFIG, writerSide: 'A', readerSide: 'A' })
    sim.dispatch({ type: 'setPartition', active: true })
    run(sim, 20)
    const s = sim.getSnapshot()
    expect(s.totals.unavailable).toBeGreaterThan(0)
    expect(s.ackedVersion).toBe(0)
  })

  it('CP: çoğunluk tarafı bölünmede çalışmaya devam eder', () => {
    const sim = new QuorumSim({ ...DEFAULT_CONFIG, writerSide: 'B', readerSide: 'B' })
    sim.dispatch({ type: 'setPartition', active: true })
    run(sim, 20)
    const s = sim.getSnapshot()
    expect(s.ackedVersion).toBeGreaterThan(0)
    expect(s.totals.unavailable).toBe(0)
  })

  it('AP: bölünmede her iki taraf da yanıt verir ama karşı taraf bayat okur', () => {
    const sim = new QuorumSim({ ...DEFAULT_CONFIG, mode: 'ap', writeQuorum: 1, readQuorum: 1, writerSide: 'A', readerSide: 'B' })
    sim.dispatch({ type: 'setPartition', active: true })
    run(sim, 20)
    const s = sim.getSnapshot()
    expect(s.totals.unavailable).toBe(0)
    expect(s.totals.stale).toBeGreaterThan(0)
  })

  it('bölünme iyileşince düğümler aynı sürüme yakınsar', () => {
    const sim = new QuorumSim({ ...DEFAULT_CONFIG, mode: 'ap', writeQuorum: 1, readQuorum: 1, writerSide: 'A', readerSide: 'B' })
    sim.dispatch({ type: 'setPartition', active: true })
    run(sim, 10)
    sim.dispatch({ type: 'setPartition', active: false })
    sim.dispatch({ type: 'setWriteRate', value: 0 })
    run(sim, 5)
    const versions = new Set(sim.getSnapshot().nodes.map((n) => n.version))
    expect(versions.size).toBe(1)
  })

  it('geçersiz değerleri reddeder', () => {
    const sim = new QuorumSim(DEFAULT_CONFIG)
    expect(() => sim.dispatch({ type: 'setWriteQuorum', value: 0 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setReadQuorum', value: 9 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'crashNode', nodeId: 99 })).toThrow(RangeError)
  })
})
