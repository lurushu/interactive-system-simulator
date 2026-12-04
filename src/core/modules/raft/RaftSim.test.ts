import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from './config'
import { RaftSim } from './RaftSim'

function run(sim: RaftSim, seconds: number): void {
  for (let i = 0; i < seconds * 60; i++) sim.tick(1 / 60)
}

describe('RaftSim', () => {
  it('başlangıçta bir lider seçer', () => {
    const sim = new RaftSim(DEFAULT_CONFIG)
    run(sim, 8)
    const s = sim.getSnapshot()
    expect(s.leaderId).not.toBeNull()
    expect(s.nodes.filter((n) => n.role === 'leader')).toHaveLength(1)
  })

  it('lider çökünce yeni, daha yüksek dönemli bir lider seçilir', () => {
    const sim = new RaftSim(DEFAULT_CONFIG)
    run(sim, 8)
    const first = sim.getSnapshot()
    sim.dispatch({ type: 'crashLeader' })
    run(sim, 10)
    const second = sim.getSnapshot()
    expect(second.leaderId).not.toBeNull()
    expect(second.leaderId).not.toBe(first.leaderId)
    expect(second.nodes[second.leaderId!].term).toBeGreaterThan(first.nodes[first.leaderId!].term)
  })

  it('çoğunluk yokken lider seçilemez', () => {
    const sim = new RaftSim(DEFAULT_CONFIG)
    for (const nodeId of [2, 3, 4]) sim.dispatch({ type: 'crash', nodeId })
    run(sim, 15)
    expect(sim.getSnapshot().leaderId).toBeNull()
  })

  it('istemci isteği çoğunluğa çoğalınca commit edilir', () => {
    const sim = new RaftSim(DEFAULT_CONFIG)
    run(sim, 8)
    sim.dispatch({ type: 'clientRequest' })
    run(sim, 3)
    const s = sim.getSnapshot()
    expect(s.nodes[s.leaderId!].commitIndex).toBe(1)
    expect(s.nodes.filter((n) => n.log.length === 1).length).toBeGreaterThanOrEqual(3)
  })

  it('çöken düğüm geri gelince lideri tanır ve logu yakalar', () => {
    const sim = new RaftSim(DEFAULT_CONFIG)
    run(sim, 8)
    const leader = sim.getSnapshot().leaderId!
    const follower = (leader + 1) % 5
    sim.dispatch({ type: 'crash', nodeId: follower })
    sim.dispatch({ type: 'clientRequest' })
    run(sim, 3)
    sim.dispatch({ type: 'revive', nodeId: follower })
    run(sim, 3)
    expect(sim.getSnapshot().nodes[follower].log).toHaveLength(1)
  })

  it('deterministik: aynı seed aynı lideri seçer', () => {
    const a = new RaftSim(DEFAULT_CONFIG)
    const b = new RaftSim(DEFAULT_CONFIG)
    run(a, 8)
    run(b, 8)
    expect(a.getSnapshot().leaderId).toBe(b.getSnapshot().leaderId)
  })

  it('geçersiz değerleri reddeder', () => {
    const sim = new RaftSim(DEFAULT_CONFIG)
    expect(() => sim.dispatch({ type: 'setPacketLoss', value: 2 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'crash', nodeId: 99 })).toThrow(RangeError)
  })
})
