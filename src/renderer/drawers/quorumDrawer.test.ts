import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '@/core/modules/quorum/config'
import { QuorumSim } from '@/core/modules/quorum/QuorumSim'
import { fakeContext, testTheme, testT } from '../testUtils'
import { quorumDrawer } from './quorumDrawer'

const view = { width: 900, height: 500, theme: testTheme, t: testT }

describe('quorumDrawer', () => {
  it('bölünme, AP modu ve çökme sırasında hata vermeden çizer', () => {
    const sim = new QuorumSim({ ...DEFAULT_CONFIG, mode: 'ap', writeQuorum: 1, readQuorum: 1, writerSide: 'A', readerSide: 'B' })
    const { ctx, calls } = fakeContext()
    for (let i = 0; i < 900; i++) {
      if (i === 200) sim.dispatch({ type: 'setPartition', active: true })
      if (i === 500) sim.dispatch({ type: 'crashNode', nodeId: 3 })
      if (i === 700) sim.dispatch({ type: 'setPartition', active: false })
      sim.tick(1 / 60)
      quorumDrawer.draw(ctx, sim.getSnapshot(), view)
    }
    expect(calls).toContain('strokeRect')
    expect(calls).toContain('setLineDash')
  })
})
