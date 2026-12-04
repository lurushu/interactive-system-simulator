import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '@/core/modules/bloom-filter/config'
import { BloomSim } from '@/core/modules/bloom-filter/BloomSim'
import { fakeContext, testTheme, testT } from '../testUtils'
import { bloomFilterDrawer } from './bloomFilterDrawer'

const view = { width: 900, height: 600, theme: testTheme, t: testT }

describe('bloomFilterDrawer', () => {
  it('doygun filtreyi hata vermeden çizer ve sınır bildirir', () => {
    const sim = new BloomSim({ ...DEFAULT_CONFIG, bits: 64, insertRate: 10, queryRate: 20 })
    const { ctx, calls } = fakeContext()
    for (let i = 0; i < 600; i++) {
      sim.tick(1 / 60)
      bloomFilterDrawer.draw(ctx, sim.getSnapshot(), view)
    }
    expect(calls).toContain('fillRect')
    const bounds = bloomFilterDrawer.getBounds!(sim.getSnapshot(), view)
    expect(bounds?.height).toBeGreaterThan(0)
  })
})
