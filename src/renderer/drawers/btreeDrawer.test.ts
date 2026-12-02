import { describe, expect, it } from 'vitest'
import { BTreeSim } from '@/core/modules/btree/BTreeSim'
import { DEFAULT_CONFIG } from '@/core/modules/btree/config'
import { fakeContext, testTheme, testT } from '../testUtils'
import { btreeDrawer } from './btreeDrawer'

const view = { width: 900, height: 500, theme: testTheme, t: testT }

describe('btreeDrawer', () => {
  it('hazır ağacı hata vermeden çizer', () => {
    const sim = new BTreeSim(DEFAULT_CONFIG)
    const { ctx, calls } = fakeContext()
    btreeDrawer.draw(ctx, sim.getSnapshot(), view)
    expect(calls).toContain('roundRect')
    expect(calls).toContain('fillText')
  })

  it('ekleme, silme ve arama izlerinin her karesini çizer (taşma/eksik anahtar dahil)', () => {
    const { ctx } = fakeContext()
    for (const order of [3, 4, 7]) {
      const sim = new BTreeSim({ ...DEFAULT_CONFIG, order, autoPlay: false })
      sim.dispatch({ type: 'insertRandom', count: 30 })
      for (const command of [
        { type: 'insert', key: 55 },
        { type: 'delete', key: 55 },
        { type: 'delete', key: 10 },
        { type: 'search', key: 12 },
      ] as const) {
        sim.dispatch(command)
        const count = sim.getSnapshot().frameCount
        for (let i = 0; i < count; i++) {
          sim.dispatch({ type: 'seek', index: i })
          btreeDrawer.draw(ctx, sim.getSnapshot(), view)
        }
      }
    }
  })

  it('boş ağacı ve çok küçük sahneyi çizer', () => {
    const sim = new BTreeSim(DEFAULT_CONFIG)
    const { ctx } = fakeContext()
    sim.dispatch({ type: 'clear' })
    expect(() => btreeDrawer.draw(ctx, sim.getSnapshot(), view)).not.toThrow()
    sim.reset()
    expect(() => btreeDrawer.draw(ctx, sim.getSnapshot(), { ...view, width: 10, height: 10 })).not.toThrow()
  })
})
