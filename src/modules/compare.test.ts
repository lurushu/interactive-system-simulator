import { describe, expect, it } from 'vitest'
import { SimPair } from '@/core/engine/SimPair'
import { loadBalancerView } from './loadBalancer'
import { rateLimiterView } from './rateLimiter'
import { btreeView } from './btree'
import type { AnyModuleView } from './types'

function pairFor(view: AnyModuleView) {
  const pair = new SimPair(view.createSimulation(), view.createSimulation(), view.compare!.isPerSide)
  view.compare!.setupSideB(pair.b)
  return pair
}

describe('modül karşılaştırma desteği', () => {
  it('Load Balancer ve Rate Limiter destekler, B-Tree desteklemez', () => {
    expect(loadBalancerView.compare).toBeDefined()
    expect(rateLimiterView.compare).toBeDefined()
    expect(btreeView.compare).toBeUndefined()
  })

  it('B tarafı A\'dan farklı algoritmayla başlar ve rozet adları farklıdır', () => {
    for (const view of [loadBalancerView, rateLimiterView] as unknown as AnyModuleView[]) {
      const pair = pairFor(view)
      expect(view.compare!.describe(pair.a.getSnapshot())).not.toBe(view.compare!.describe(pair.b.getSnapshot()))
    }
  })

  it('hazır senaryo A üzerinden uygulanınca trafik iki tarafa gider, algoritma yalnızca A\'ya', () => {
    const view = rateLimiterView as unknown as AnyModuleView
    const pair = pairFor(view)
    const sideB = view.compare!.describe(pair.b.getSnapshot())
    view.applyScenario!('ddos', pair.side('a'), () => pair.reset())
    expect((pair.a.getSnapshot() as { rps: number }).rps).toBe(300)
    expect((pair.b.getSnapshot() as { rps: number }).rps).toBe(300)
    expect(view.compare!.describe(pair.b.getSnapshot())).toBe(sideB)
  })
})
