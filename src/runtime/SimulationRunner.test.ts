import { describe, expect, it } from 'vitest'
import { SimulationRunner, type FrameScheduler } from './SimulationRunner'

/** Zamanı elle ilerleten sahte zamanlayıcı. */
class FakeScheduler implements FrameScheduler {
  time = 0
  private pending: (() => void) | null = null
  request(cb: () => void) {
    this.pending = cb
    return 1
  }
  cancel() {
    this.pending = null
  }
  now() {
    return this.time
  }
  /** `ms` ilerletip bekleyen kareyi çalıştırır. */
  frame(ms: number) {
    this.time += ms
    const cb = this.pending
    this.pending = null
    cb?.()
  }
  get hasPending() {
    return this.pending !== null
  }
}

function setup() {
  const scheduler = new FakeScheduler()
  const sim = { ticks: [] as number[], resets: 0, tick(dt: number) { this.ticks.push(dt) }, reset() { this.resets++ } }
  const runner = new SimulationRunner(sim, { stepSize: 0.1, scheduler })
  return { scheduler, sim, runner }
}

describe('SimulationRunner.step', () => {
  it('duraklatır ve istenen süreyi tick adımlarıyla ilerletir', () => {
    const { sim, runner } = setup()
    runner.step(0.5)
    expect(runner.paused).toBe(true)
    expect(sim.ticks).toHaveLength(5)
    expect(runner.clock.time).toBeCloseTo(0.5)
  })
})

describe('SimulationRunner', () => {
  it('geçen süreyi sabit tick adımlarına çevirir', () => {
    const { scheduler, sim, runner } = setup()
    runner.start()
    scheduler.frame(60) // 0.06 s → adım yok, birikir
    expect(sim.ticks).toHaveLength(0)
    scheduler.frame(60) // 0.12 s birikti → 1 adım
    expect(sim.ticks).toEqual([0.1])
    scheduler.frame(100) // 0.02 + 0.1 → 1 adım daha
    expect(sim.ticks).toHaveLength(2)
  })

  it('hız çarpanı tick sayısını artırır', () => {
    const { scheduler, sim, runner } = setup()
    runner.clock.speed = 2
    runner.start()
    scheduler.frame(100) // 0.1 gerçek → 0.2 sanal → 2 adım
    expect(sim.ticks).toHaveLength(2)
  })

  it('duraklatılınca tick atmaz ama kare olayı yayar', () => {
    const { scheduler, sim, runner } = setup()
    let frames = 0
    runner.onFrame(() => frames++)
    runner.clock.paused = true
    runner.start()
    scheduler.frame(500)
    expect(sim.ticks).toHaveLength(0)
    expect(frames).toBe(1)
  })

  it('uzun kareyi 0.1 s ile sınırlar', () => {
    const { scheduler, sim, runner } = setup()
    runner.start()
    scheduler.frame(5000)
    expect(sim.ticks).toHaveLength(1) // 0.1 s / 0.1 adım (kayan nokta payıyla ≤ 1)
  })

  it('setPaused ve setSpeed saati günceller', () => {
    const { runner } = setup()
    runner.setPaused(true)
    runner.setSpeed(2)
    expect(runner.paused).toBe(true)
    expect(runner.speed).toBe(2)
    expect(runner.clock.speed).toBe(2)
  })

  it('stop döngüyü durdurur, start tekrar başlatır', () => {
    const { scheduler, runner } = setup()
    runner.start()
    expect(runner.running).toBe(true)
    runner.stop()
    expect(runner.running).toBe(false)
    expect(scheduler.hasPending).toBe(false)
    runner.start()
    expect(scheduler.hasPending).toBe(true)
  })

  it('reset simülasyonu ve zamanı sıfırlar', () => {
    const { scheduler, sim, runner } = setup()
    runner.start()
    scheduler.frame(100)
    runner.reset()
    expect(sim.resets).toBe(1)
    expect(runner.clock.time).toBe(0)
  })
})
