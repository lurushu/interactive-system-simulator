import { describe, expect, it } from 'vitest'
import { BTreeSim } from '@/core/modules/btree/BTreeSim'
import { DEFAULT_CONFIG as BTREE } from '@/core/modules/btree/config'
import { DEFAULT_CONFIG as LB } from '@/core/modules/load-balancer/config'
import { LoadBalancerSim } from '@/core/modules/load-balancer/LoadBalancerSim'
import type { ServerConfig } from '@/core/modules/load-balancer/types'
import { DEFAULT_CONFIG as RL } from '@/core/modules/rate-limiter/config'
import { RateLimiterSim } from '@/core/modules/rate-limiter/RateLimiterSim'
import { testTheme, testT } from '../testUtils'
import { btreeDrawer } from './btreeDrawer'
import { loadBalancerDrawer } from './loadBalancerDrawer'
import { rateLimiterDrawer } from './rateLimiterDrawer'

const view = { width: 900, height: 500, theme: testTheme, t: testT }
const view2 = { width: 300, height: 200, theme: testTheme, t: testT }

describe('getBounds: sahne boyutundan bağımsız, sabit dünya yerleşimi', () => {
  it('Load Balancer: sınırlar canvas boyutuna bağlı değildir, sunucu sayısıyla büyür', () => {
    const snap = new LoadBalancerSim(LB).getSnapshot()
    expect(loadBalancerDrawer.getBounds!(snap, view)).toEqual(loadBalancerDrawer.getBounds!(snap, view2))

    const many: ServerConfig[] = Array.from({ length: 8 }, (_, i) => ({
      id: `s${i}`, label: `S${i}`, weight: 1, capacity: 2, queueLimit: 2, meanServiceTime: 0.5,
    }))
    const bigSnap = new LoadBalancerSim({ ...LB, servers: many }).getSnapshot()
    expect(loadBalancerDrawer.getBounds!(bigSnap, view)!.height).toBeGreaterThan(
      loadBalancerDrawer.getBounds!(snap, view)!.height,
    )
  })

  it('Rate Limiter: sabit sınır, canvas boyutundan bağımsız', () => {
    const snap = new RateLimiterSim(RL).getSnapshot()
    const bounds = rateLimiterDrawer.getBounds!(snap, view)
    expect(bounds).toEqual(rateLimiterDrawer.getBounds!(snap, view2))
    expect(bounds!.width).toBeGreaterThan(0)
    expect(bounds!.height).toBeGreaterThan(0)
  })

  it('B-Tree: boş ağaç null, dolu ağaç pozitif boyut; ağaç büyüdükçe sınır büyür', () => {
    const sim = new BTreeSim(BTREE)
    sim.dispatch({ type: 'clear' })
    expect(btreeDrawer.getBounds!(sim.getSnapshot(), view)).toBeNull()

    sim.reset()
    const small = btreeDrawer.getBounds!(sim.getSnapshot(), view)!
    expect(small.width).toBeGreaterThan(0)
    expect(small.height).toBeGreaterThan(0)

    sim.dispatch({ type: 'insertRandom', count: 40 })
    const big = btreeDrawer.getBounds!(sim.getSnapshot(), view)!
    expect(big.width).toBeGreaterThan(small.width)
  })

  it('B-Tree: sınırlar canvas boyutuna bağlı değildir', () => {
    const snap = new BTreeSim(BTREE).getSnapshot()
    expect(btreeDrawer.getBounds!(snap, view)).toEqual(btreeDrawer.getBounds!(snap, view2))
  })
})
