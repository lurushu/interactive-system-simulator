import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '@/core/modules/lsm-tree/config'
import { LsmSim } from '@/core/modules/lsm-tree/LsmSim'
import { fakeContext, testTheme, testT } from '../testUtils'
import { lsmDrawer } from './lsmDrawer'

const view = { width: 900, height: 500, theme: testTheme, t: testT }

describe('lsmDrawer', () => {
  it.each(['leveled', 'tiered'] as const)('%s: flush, compaction ve stall sırasında hata vermeden çizer', (strategy) => {
    const sim = new LsmSim({ ...DEFAULT_CONFIG, strategy, writeRate: 90, compactionRate: 20 })
    const { ctx, calls } = fakeContext()
    let sawCompaction = false
    for (let i = 0; i < 1500; i++) {
      sim.tick(1 / 60)
      const snapshot = sim.getSnapshot()
      sawCompaction ||= snapshot.compaction !== null
      lsmDrawer.draw(ctx, snapshot, view)
    }
    expect(sawCompaction).toBe(true)
    expect(calls).toContain('fillRect')
    expect(lsmDrawer.getBounds!(sim.getSnapshot(), view)?.height).toBeGreaterThan(0)
  })
})
