import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '@/core/modules/skip-list/config'
import { SkipListSim } from '@/core/modules/skip-list/SkipListSim'
import { fakeContext, testTheme, testT } from '../testUtils'
import { skipListDrawer } from './skipListDrawer'

const view = { width: 900, height: 500, theme: testTheme, t: testT }

describe('skipListDrawer', () => {
  it('ekleme, arama, silme ve boş liste durumlarında hata vermeden çizer', () => {
    const sim = new SkipListSim({ ...DEFAULT_CONFIG, searchRate: 5, insertRate: 5 })
    const { ctx, calls } = fakeContext()
    for (let i = 0; i < 600; i++) {
      if (i === 200) sim.dispatch({ type: 'delete', key: sim.getSnapshot().nodes[0].key })
      sim.tick(1 / 60)
      skipListDrawer.draw(ctx, sim.getSnapshot(), view)
    }
    sim.dispatch({ type: 'clear' })
    expect(() => skipListDrawer.draw(ctx, sim.getSnapshot(), view)).not.toThrow()
    expect(calls).toContain('strokeRect')
  })

  it('sınırlar eleman sayısıyla büyür', () => {
    const small = new SkipListSim({ ...DEFAULT_CONFIG, initialKeys: 2 })
    const large = new SkipListSim({ ...DEFAULT_CONFIG, initialKeys: 40 })
    const w = (s: SkipListSim) => skipListDrawer.getBounds!(s.getSnapshot(), view)!.width
    expect(w(large)).toBeGreaterThan(w(small))
  })
})
