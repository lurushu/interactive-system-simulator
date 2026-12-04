import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from './config'
import { ReplicationSim } from './ReplicationSim'

function run(sim: ReplicationSim, seconds: number): void {
  for (let i = 0; i < seconds * 60; i++) sim.tick(1 / 60)
}

describe('ReplicationSim', () => {
  it('async: replikasyon gecikirse replikadan bayat okuma görülür', () => {
    const sim = new ReplicationSim({ ...DEFAULT_CONFIG, mode: 'async', replicationDelay: 1.5 })
    run(sim, 30)
    expect(sim.getSnapshot().totals.staleReads).toBeGreaterThan(0)
  })

  it('yalnızca primary\'den okuyunca bayat okuma olmaz', () => {
    const sim = new ReplicationSim({ ...DEFAULT_CONFIG, replicationDelay: 1.5, readFromReplicas: false })
    run(sim, 30)
    expect(sim.getSnapshot().totals.staleReads).toBe(0)
  })

  it('sync: onay gecikmesi async\'ten yüksektir ama bayat okuma yoktur', () => {
    const a = new ReplicationSim({ ...DEFAULT_CONFIG, mode: 'async', replicationDelay: 1 })
    const s = new ReplicationSim({ ...DEFAULT_CONFIG, mode: 'sync', replicationDelay: 1 })
    run(a, 30)
    run(s, 30)
    const latency = (sim: ReplicationSim) => sim.getMetrics().find((x) => x.key === 'ackLatency')!.value
    expect(latency(s)).toBeGreaterThan(latency(a))
    expect(s.getSnapshot().totals.staleReads).toBe(0)
  })

  it('async: primary çökünce onaylanmış yazmalar kaybolabilir', () => {
    const sim = new ReplicationSim({ ...DEFAULT_CONFIG, mode: 'async', replicationDelay: 2, writeRate: 15 })
    run(sim, 10)
    sim.dispatch({ type: 'crashPrimary' })
    run(sim, 6)
    expect(sim.getSnapshot().totals.lostWrites).toBeGreaterThan(0)
  })

  it('sync: failover veri kaybı olmaz', () => {
    const sim = new ReplicationSim({ ...DEFAULT_CONFIG, mode: 'sync', replicationDelay: 1, writeRate: 15 })
    run(sim, 10)
    sim.dispatch({ type: 'crashPrimary' })
    run(sim, 6)
    expect(sim.getSnapshot().totals.lostWrites).toBe(0)
  })

  it('failover sırasında yazmalar başarısız olur, sonra yeni primary seçilir', () => {
    const sim = new ReplicationSim(DEFAULT_CONFIG)
    run(sim, 5)
    sim.dispatch({ type: 'crashPrimary' })
    const failedBefore = sim.getSnapshot().totals.failedWrites
    run(sim, 1)
    expect(sim.getSnapshot().failoverRemaining).toBeGreaterThan(0)
    expect(sim.getSnapshot().totals.failedWrites).toBeGreaterThan(failedBefore)
    run(sim, 3)
    const s = sim.getSnapshot()
    expect(s.failoverRemaining).toBe(0)
    expect(s.nodes.find((n) => n.role === 'primary')!.id).not.toBe(0)
  })

  it('geçersiz değerleri reddeder', () => {
    const sim = new ReplicationSim(DEFAULT_CONFIG)
    expect(() => sim.dispatch({ type: 'setReplicationDelay', value: 0 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'crashNode', nodeId: 99 })).toThrow(RangeError)
  })
})
