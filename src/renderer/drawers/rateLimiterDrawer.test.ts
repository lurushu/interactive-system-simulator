import { describe, expect, it } from 'vitest'
import { ALGORITHM_IDS } from '@/core/modules/rate-limiter/algorithms'
import { DEFAULT_CONFIG } from '@/core/modules/rate-limiter/config'
import { RateLimiterSim } from '@/core/modules/rate-limiter/RateLimiterSim'
import { fakeContext, testTheme, testT } from '../testUtils'
import { rateLimiterDrawer } from './rateLimiterDrawer'

const view = { width: 900, height: 500, theme: testTheme, t: testT }

describe('rateLimiterDrawer', () => {
  it.each(ALGORITHM_IDS)('%s: yoğun trafikte hata vermeden çizer', (algorithm) => {
    const sim = new RateLimiterSim({ ...DEFAULT_CONFIG, algorithm, rps: 40 })
    sim.dispatch({ type: 'sendBurst', count: 30 })
    const { ctx, calls } = fakeContext()
    for (let i = 0; i < 300; i++) {
      sim.tick(1 / 60)
      rateLimiterDrawer.draw(ctx, sim.getSnapshot(), view)
    }
    expect(sim.getSnapshot().packets.length).toBeGreaterThan(0)
    expect(calls).toContain('arc')
    expect(calls).toContain('roundRect')
  })

  it('çok küçük sahnede de hata vermez', () => {
    const sim = new RateLimiterSim(DEFAULT_CONFIG)
    sim.tick(1)
    const { ctx } = fakeContext()
    expect(() => rateLimiterDrawer.draw(ctx, sim.getSnapshot(), { ...view, width: 10, height: 10 })).not.toThrow()
  })
})
