import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '@/core/modules/raft/config'
import { RaftSim } from '@/core/modules/raft/RaftSim'
import { fakeContext, testTheme, testT } from '../testUtils'
import { raftDrawer } from './raftDrawer'

const view = { width: 900, height: 520, theme: testTheme, t: testT }

describe('raftDrawer', () => {
  it('seçim, çökme ve log çoğaltma sırasında hata vermeden çizer', () => {
    const sim = new RaftSim({ ...DEFAULT_CONFIG, packetLoss: 0.2 })
    const { ctx, calls } = fakeContext()
    for (let i = 0; i < 1200; i++) {
      if (i === 500) sim.dispatch({ type: 'clientRequest' })
      if (i === 700) sim.dispatch({ type: 'crashLeader' })
      sim.tick(1 / 60)
      raftDrawer.draw(ctx, sim.getSnapshot(), view)
    }
    expect(calls).toContain('arc')
    expect(calls).toContain('strokeRect')
  })
})
