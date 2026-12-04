import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from './config'
import { CircuitBreakerSim } from './CircuitBreakerSim'

function run(sim: CircuitBreakerSim, seconds: number): void {
  for (let i = 0; i < seconds * 60; i++) sim.tick(1 / 60)
}

describe('CircuitBreakerSim', () => {
  it('sağlıklı backend ile kapalı kalır', () => {
    const sim = new CircuitBreakerSim(DEFAULT_CONFIG)
    run(sim, 10)
    expect(sim.getSnapshot().state).toBe('closed')
    expect(sim.getSnapshot().totals.failed).toBe(0)
  })

  it('hata oranı eşiği aşınca açılır ve istekleri hızlı reddeder', () => {
    const sim = new CircuitBreakerSim(DEFAULT_CONFIG)
    sim.dispatch({ type: 'setFailureRate', value: 1 })
    run(sim, 6)
    const s = sim.getSnapshot()
    expect(s.state === 'open' || s.state === 'half-open').toBe(true)
    expect(s.totals.shortCircuited).toBeGreaterThan(0)
  })

  it('bekleme sonrası yarı-açık olur; başarılı denemelerle kapanır', () => {
    const sim = new CircuitBreakerSim({ ...DEFAULT_CONFIG, cooldown: 2 })
    sim.dispatch({ type: 'setFailureRate', value: 1 })
    run(sim, 4)
    sim.dispatch({ type: 'setFailureRate', value: 0 })
    run(sim, 10)
    expect(sim.getSnapshot().state).toBe('closed')
  })

  it('arıza sürerken deneme başarısız olur ve devre yeniden açılır', () => {
    const sim = new CircuitBreakerSim({ ...DEFAULT_CONFIG, cooldown: 1 })
    sim.dispatch({ type: 'setFailureRate', value: 1 })
    const logs: string[] = []
    sim.onEvent((e) => logs.push(e.message.key))
    run(sim, 10)
    expect(logs).toContain('cb.log.reopened')
  })

  it('reset ayarları korur, durumu sıfırlar', () => {
    const sim = new CircuitBreakerSim(DEFAULT_CONFIG)
    sim.dispatch({ type: 'setFailureRate', value: 1 })
    run(sim, 6)
    sim.reset()
    const s = sim.getSnapshot()
    expect(s.state).toBe('closed')
    expect(s.totals.sent).toBe(0)
    expect(s.failureRate).toBe(1)
  })

  it('geçersiz değerleri reddeder', () => {
    const sim = new CircuitBreakerSim(DEFAULT_CONFIG)
    expect(() => sim.dispatch({ type: 'setFailureRate', value: 2 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setProbes', value: 0 })).toThrow(RangeError)
  })
})
