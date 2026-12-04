import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '@/core/modules/circuit-breaker/config'
import { CircuitBreakerSim } from '@/core/modules/circuit-breaker/CircuitBreakerSim'
import { fakeContext, testTheme, testT } from '../testUtils'
import { circuitBreakerDrawer } from './circuitBreakerDrawer'

const view = { width: 900, height: 400, theme: testTheme, t: testT }

describe('circuitBreakerDrawer', () => {
  it('kapalı, açık ve yarı-açık durumlarda hata vermeden çizer', () => {
    const sim = new CircuitBreakerSim({ ...DEFAULT_CONFIG, cooldown: 1 })
    sim.dispatch({ type: 'setFailureRate', value: 1 })
    const { ctx, calls } = fakeContext()
    const seen = new Set<string>()
    for (let i = 0; i < 900; i++) {
      sim.tick(1 / 60)
      const snapshot = sim.getSnapshot()
      seen.add(snapshot.state)
      circuitBreakerDrawer.draw(ctx, snapshot, view)
    }
    expect(seen.has('closed') && seen.has('open')).toBe(true)
    expect(calls).toContain('arc')
  })
})
