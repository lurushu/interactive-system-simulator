import { describe, expect, it } from 'vitest'
import { BTreeSim } from '@/core/modules/btree/BTreeSim'
import { DEFAULT_CONFIG as BTREE } from '@/core/modules/btree/config'
import { DEFAULT_CONFIG as LB } from '@/core/modules/load-balancer/config'
import { LoadBalancerSim } from '@/core/modules/load-balancer/LoadBalancerSim'
import { DEFAULT_CONFIG as RL } from '@/core/modules/rate-limiter/config'
import { RateLimiterSim } from '@/core/modules/rate-limiter/RateLimiterSim'
import { fakeContext, testTheme, testT } from '../testUtils'
import { btreeDrawer } from './btreeDrawer'
import { loadBalancerDrawer } from './loadBalancerDrawer'
import { rateLimiterDrawer } from './rateLimiterDrawer'

const view = { width: 900, height: 500, theme: testTheme, t: testT }

// Kamera yalnızca `draw` katmanını etkiler; sabit bilgi `drawOverlay`'dedir ve metin çizmelidir.
describe('drawOverlay', () => {
  it.each([
    ['loadBalancer', loadBalancerDrawer, () => new LoadBalancerSim(LB).getSnapshot()],
    ['rateLimiter', rateLimiterDrawer, () => new RateLimiterSim(RL).getSnapshot()],
    ['btree', btreeDrawer, () => new BTreeSim(BTREE).getSnapshot()],
  ] as const)('%s: ekrana sabit metin çizer', (_name, drawer, snapshot) => {
    const { ctx, calls } = fakeContext()
    // Çizici-snapshot eşleşmesi çağrı noktasında garanti; burada tipler silinir.
    ;(drawer as { drawOverlay: (c: CanvasRenderingContext2D, s: unknown, v: typeof view) => void }).drawOverlay(ctx, snapshot(), view)
    expect(calls).toContain('fillText')
  })

  it('B-Tree: boş ağaç mesajını overlay çizer, dünya katmanı boş kalır', () => {
    const sim = new BTreeSim(BTREE)
    sim.dispatch({ type: 'clear' })
    const world = fakeContext()
    btreeDrawer.draw(world.ctx, sim.getSnapshot(), view)
    expect(world.calls).not.toContain('fillText')
    const overlay = fakeContext()
    btreeDrawer.drawOverlay!(overlay.ctx, sim.getSnapshot(), view)
    expect(overlay.calls).toContain('fillText')
  })
})
