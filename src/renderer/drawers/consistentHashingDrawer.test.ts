import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '@/core/modules/consistent-hashing/config'
import { ConsistentHashingSim } from '@/core/modules/consistent-hashing/ConsistentHashingSim'
import { fakeContext, testTheme, testT } from '../testUtils'
import { consistentHashingDrawer } from './consistentHashingDrawer'

const view = { width: 900, height: 600, theme: testTheme, t: testT }

describe('consistentHashingDrawer', () => {
  it('çemberi, düğümleri ve anahtarları çizer', () => {
    const { ctx, calls } = fakeContext()
    consistentHashingDrawer.draw(ctx, new ConsistentHashingSim(DEFAULT_CONFIG).getSnapshot(), view)
    expect(calls).toContain('arc')
    expect(calls).toContain('rect')
    expect(calls).toContain('fillText')
  })

  it('taşınan anahtar varken kesikli bağlantı çizgisi de çizer', () => {
    const sim = new ConsistentHashingSim(DEFAULT_CONFIG)
    const quiet = fakeContext()
    consistentHashingDrawer.draw(quiet.ctx, sim.getSnapshot(), view)
    sim.dispatch({ type: 'addServer' })
    const busy = fakeContext()
    consistentHashingDrawer.draw(busy.ctx, sim.getSnapshot(), view)
    expect(busy.calls.filter((c) => c === 'setLineDash').length).toBeGreaterThan(quiet.calls.filter((c) => c === 'setLineDash').length)
  })

  it('sabit bilgi overlay\'de, sınırlar sabit', () => {
    const snap = new ConsistentHashingSim(DEFAULT_CONFIG).getSnapshot()
    const { ctx, calls } = fakeContext()
    consistentHashingDrawer.drawOverlay!(ctx, snap, view)
    expect(calls).toContain('fillText')
    expect(consistentHashingDrawer.getBounds!(snap, view)).toEqual(
      consistentHashingDrawer.getBounds!(snap, { ...view, width: 100, height: 100 }),
    )
  })
})
