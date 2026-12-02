import { describe, expect, it } from 'vitest'
import { m } from '@/i18n/messages'
import type { Scenario } from '@/core/engine/scenarios'
import { BTreeSim } from '@/core/modules/btree/BTreeSim'
import { DEFAULT_CONFIG as BTREE } from '@/core/modules/btree/config'
import { BTREE_SCENARIOS } from '@/core/modules/btree/scenarios'
import { DEFAULT_CONFIG as LB } from '@/core/modules/load-balancer/config'
import { LoadBalancerSim } from '@/core/modules/load-balancer/LoadBalancerSim'
import { LOAD_BALANCER_SCENARIOS } from '@/core/modules/load-balancer/scenarios'
import { DEFAULT_CONFIG as RL } from '@/core/modules/rate-limiter/config'
import { RateLimiterSim } from '@/core/modules/rate-limiter/RateLimiterSim'
import { RATE_LIMITER_SCENARIOS } from '@/core/modules/rate-limiter/scenarios'
import { applyScenario } from './applyScenario'

describe('applyScenario', () => {
  it('reset istenmişse önce reset, sonra komutları sırayla uygular', () => {
    const calls: string[] = []
    const scenario: Scenario<string> = { id: 'x', label: m('scen.lb.balanced.label'), description: m('scen.lb.balanced.desc'), reset: true, commands: ['a', 'b'] }
    applyScenario({ dispatch: (c) => calls.push(c) }, scenario, () => calls.push('reset'))
    expect(calls).toEqual(['reset', 'a', 'b'])
  })

  it('reset istenmemişse sıfırlamaz', () => {
    const calls: string[] = []
    const scenario: Scenario<string> = { id: 'x', label: m('scen.lb.balanced.label'), description: m('scen.lb.balanced.desc'), reset: false, commands: ['a'] }
    applyScenario({ dispatch: (c) => calls.push(c) }, scenario, () => calls.push('reset'))
    expect(calls).toEqual(['a'])
  })
})

describe('hazır senaryolar', () => {
  it('Load Balancer senaryoları hatasız uygulanır ve ilerletilebilir', () => {
    for (const s of LOAD_BALANCER_SCENARIOS) {
      const sim = new LoadBalancerSim(LB)
      applyScenario(sim, s, () => sim.reset())
      expect(() => { for (let i = 0; i < 300; i++) sim.tick(1 / 60) }, s.id).not.toThrow()
    }
  })

  it('Aşırı yük senaryosunda Ağırlıklı RR, Round Robin\'den az istek reddeder', () => {
    const run = (id: string) => {
      const sim = new LoadBalancerSim(LB)
      const s = LOAD_BALANCER_SCENARIOS.find((x) => x.id === id)!
      applyScenario(sim, s, () => sim.reset())
      for (let i = 0; i < 60 * 30; i++) sim.tick(1 / 60)
      return sim.getSnapshot().totals.dropped
    }
    expect(run('overload-weighted')).toBeLessThan(run('overload-rr'))
  })

  it('Sunucu çöküşü senaryosu S3\'ü sağlıksız yapar', () => {
    const sim = new LoadBalancerSim(LB)
    applyScenario(sim, LOAD_BALANCER_SCENARIOS.find((x) => x.id === 'server-crash')!, () => sim.reset())
    expect(sim.getSnapshot().servers.find((s) => s.id === 's3')!.healthy).toBe(false)
  })

  it('Rate Limiter senaryoları hatasız uygulanır; ani yük reddedilmelere yol açar', () => {
    for (const s of RATE_LIMITER_SCENARIOS) {
      const sim = new RateLimiterSim(RL)
      applyScenario(sim, s, () => sim.reset())
      for (let i = 0; i < 600; i++) sim.tick(1 / 60)
    }
    const sim = new RateLimiterSim(RL)
    applyScenario(sim, RATE_LIMITER_SCENARIOS.find((x) => x.id === 'burst-token')!, () => sim.reset())
    for (let i = 0; i < 600; i++) sim.tick(1 / 60)
    expect(sim.getSnapshot().totals.rejected).toBeGreaterThan(0)
  })

  it('B-Tree senaryoları hatasız uygulanır', () => {
    for (const s of BTREE_SCENARIOS) {
      const sim = new BTreeSim(BTREE)
      applyScenario(sim, s, () => sim.reset())
      expect(sim.getSnapshot().stats.keys, s.id).toBeGreaterThanOrEqual(0)
    }
  })

  it('B-Tree "Bölünme zinciri" ağacı büyütür', () => {
    const sim = new BTreeSim(BTREE)
    applyScenario(sim, BTREE_SCENARIOS.find((x) => x.id === 'split-cascade')!, () => sim.reset())
    // Anlık görüntü son işlemin iz karesini gösterir; ağacın son hâli için son kareye sar.
    sim.dispatch({ type: 'seek', index: 9999 })
    expect(sim.getSnapshot().stats.keys).toBe(8)
  })
})
