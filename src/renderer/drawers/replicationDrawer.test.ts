import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '@/core/modules/replication/config'
import { ReplicationSim } from '@/core/modules/replication/ReplicationSim'
import { fakeContext, testTheme, testT } from '../testUtils'
import { replicationDrawer } from './replicationDrawer'

const view = { width: 900, height: 400, theme: testTheme, t: testT }

describe('replicationDrawer', () => {
  it('yazma, okuma, çökme ve failover sırasında hata vermeden çizer', () => {
    const sim = new ReplicationSim({ ...DEFAULT_CONFIG, replicationDelay: 1.5 })
    const { ctx, calls } = fakeContext()
    for (let i = 0; i < 900; i++) {
      if (i === 400) sim.dispatch({ type: 'crashPrimary' })
      if (i === 700) sim.dispatch({ type: 'reviveNode', nodeId: 0 })
      sim.tick(1 / 60)
      replicationDrawer.draw(ctx, sim.getSnapshot(), view)
    }
    expect(calls).toContain('roundRect')
    expect(calls).toContain('arc')
  })
})
