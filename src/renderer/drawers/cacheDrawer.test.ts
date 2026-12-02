import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '@/core/modules/cache/config'
import { CacheSim } from '@/core/modules/cache/CacheSim'
import { fakeContext, testTheme, testT } from '../testUtils'
import { cacheDrawer } from './cacheDrawer'

const view = { width: 900, height: 500, theme: testTheme, t: testT }

function warmedSim(capacity = 6) {
  const sim = new CacheSim({ ...DEFAULT_CONFIG, capacity, rps: 0 })
  for (const key of [1, 2, 3]) {
    sim.dispatch({ type: 'request', key })
    for (let i = 0; i < 60 * 4; i++) sim.tick(1 / 60)
  }
  return sim
}

describe('cacheDrawer', () => {
  it('slotları, anahtar numaralarını ve sayaçları çizer', () => {
    const { ctx, calls } = fakeContext()
    cacheDrawer.draw(ctx, warmedSim().getSnapshot(), view)
    expect(calls).toContain('roundRect')
    expect(calls).toContain('fillText')
  })

  it('kapasite 16 iken de çizim hatasız çalışır', () => {
    const { ctx } = fakeContext()
    expect(() => cacheDrawer.draw(ctx, warmedSim(16).getSnapshot(), view)).not.toThrow()
  })

  it('uçuştaki paket varsa daha fazla çizim yapılır', () => {
    const sim = new CacheSim({ ...DEFAULT_CONFIG, rps: 0 })
    const idle = fakeContext()
    cacheDrawer.draw(idle.ctx, sim.getSnapshot(), view)
    sim.dispatch({ type: 'request', key: 5 })
    sim.tick(0.1)
    const busy = fakeContext()
    cacheDrawer.draw(busy.ctx, sim.getSnapshot(), view)
    expect(busy.calls.filter((c) => c === 'arc').length).toBeGreaterThan(idle.calls.filter((c) => c === 'arc').length)
  })

  it('sabit bilgi overlay\'de, sınırlar canvas boyutundan bağımsız', () => {
    const snap = warmedSim().getSnapshot()
    const { ctx, calls } = fakeContext()
    cacheDrawer.drawOverlay!(ctx, snap, view)
    expect(calls).toContain('fillText')
    expect(cacheDrawer.getBounds!(snap, view)).toEqual(cacheDrawer.getBounds!(snap, { ...view, width: 50, height: 50 }))
  })
})
