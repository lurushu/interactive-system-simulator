import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '@/core/modules/load-balancer/config'
import { LoadBalancerSim } from '@/core/modules/load-balancer/LoadBalancerSim'
import { fakeContext, testTheme as theme, testT } from '../testUtils'
import { loadBalancerDrawer } from './loadBalancerDrawer'

const view = { width: 900, height: 500, theme, t: testT }

describe('loadBalancerDrawer', () => {
  it('çalışan bir simülasyonu hata vermeden çizer ve paketleri çizer', () => {
    const sim = new LoadBalancerSim(DEFAULT_CONFIG)
    const { ctx, calls } = fakeContext()
    for (let i = 0; i < 300; i++) {
      sim.tick(1 / 60)
      loadBalancerDrawer.draw(ctx, sim.getSnapshot(), view)
    }
    expect(sim.getSnapshot().packets.length).toBeGreaterThan(0)
    expect(calls).toContain('arc')
    expect(calls).toContain('roundRect')
  })

  it('sağlıksız sunucu ve reddedilen paketlerle de çizer', () => {
    const sim = new LoadBalancerSim(DEFAULT_CONFIG)
    for (const id of ['s1', 's2', 's3', 's4']) {
      sim.dispatch({ type: 'setServerHealthy', serverId: id, healthy: false })
    }
    const { ctx } = fakeContext()
    for (let i = 0; i < 120; i++) {
      sim.tick(1 / 60)
      loadBalancerDrawer.draw(ctx, sim.getSnapshot(), view)
    }
    expect(sim.getSnapshot().packets.some((p) => p.status === 'dropped')).toBe(true)
  })

  it('çok küçük sahnede de hata vermez', () => {
    const sim = new LoadBalancerSim(DEFAULT_CONFIG)
    sim.tick(1)
    const { ctx } = fakeContext()
    expect(() => loadBalancerDrawer.draw(ctx, sim.getSnapshot(), { ...view, width: 10, height: 10 })).not.toThrow()
  })
})
