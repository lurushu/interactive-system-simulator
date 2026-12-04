import { Clock } from '@/core/engine/Clock'
import { FixedStepper } from '@/core/engine/FixedStepper'

/** Runner'ın simülasyondan ihtiyaç duyduğu en küçük yüzey. */
export interface Steppable {
  tick(dt: number): void
  reset(): void
}

/** Kare zamanlayıcı. Varsayılanı tarayıcı rAF'ı; testlerde sahtesi verilir. */
export interface FrameScheduler {
  request(callback: () => void): number
  cancel(id: number): void
  /** Milisaniye cinsinden güncel gerçek zaman. */
  now(): number
}

const browserScheduler: FrameScheduler = {
  request: (cb) => requestAnimationFrame(cb),
  cancel: (id) => cancelAnimationFrame(id),
  now: () => performance.now(),
}

/** Sekme arka plandan dönünce dev bir sıçrama olmasın diye tek karelik süre sınırı (saniye). */
const MAX_FRAME_DT = 0.1

/** Tek adım düğmesinin ilerlettiği sanal süre (saniye). */
export const STEP_SECONDS = 0.25

/**
 * rAF döngüsünü yönetir: gerçek süre → Clock (hız/duraklatma) → FixedStepper → sim.tick(dt).
 * Her karede abonelere haber verir; renderer buraya bağlanır. React'e bağımlı değildir.
 */
export class SimulationRunner {
  readonly clock = new Clock()
  private readonly stepper: FixedStepper
  private readonly sim: Steppable
  private readonly scheduler: FrameScheduler
  private readonly frameListeners = new Set<() => void>()
  private readonly resetListeners = new Set<() => void>()
  private frameId: number | null = null
  private lastTime = 0

  constructor(sim: Steppable, options: { stepSize?: number; scheduler?: FrameScheduler } = {}) {
    this.sim = sim
    this.stepper = new FixedStepper(options.stepSize ?? 1 / 60)
    this.scheduler = options.scheduler ?? browserScheduler
  }

  get running(): boolean {
    return this.frameId !== null
  }

  get paused(): boolean {
    return this.clock.paused
  }

  get speed(): number {
    return this.clock.speed
  }

  /** Duraklatılınca tick durur ama kareler çizilmeye devam eder (yeniden boyutlandırma için). */
  setPaused(paused: boolean): void {
    this.clock.paused = paused
  }

  setSpeed(speed: number): void {
    this.clock.speed = speed
  }

  start(): void {
    if (this.running) return
    this.lastTime = this.scheduler.now()
    this.frameId = this.scheduler.request(this.loop)
  }

  stop(): void {
    if (this.frameId === null) return
    this.scheduler.cancel(this.frameId)
    this.frameId = null
  }

  /** Duraklatır ve simülasyonu `seconds` sanal saniye kadar tek seferde ilerletir (hızdan bağımsız). */
  step(seconds = STEP_SECONDS): void {
    this.clock.paused = true
    const size = this.stepper.stepSize
    const n = Math.max(1, Math.round(seconds / size))
    for (let i = 0; i < n; i++) this.sim.tick(size)
    this.clock.time += n * size
    this.emitFrame()
  }

  /** Simülasyonu ve zamanı başa alır; çalışma durumu (start/stop) değişmez. */
  reset(): void {
    this.sim.reset()
    this.clock.reset()
    this.stepper.reset()
    this.resetListeners.forEach((l) => l())
    this.emitFrame()
  }

  /** Runner sıfırlandığında çağrılır (ör. olay günlüğünü temizlemek için). */
  onReset(listener: () => void): () => void {
    this.resetListeners.add(listener)
    return () => this.resetListeners.delete(listener)
  }

  /** Her karede (tick'lerden sonra) çağrılır. Aboneliği iptal eden fonksiyonu döner. */
  onFrame(listener: () => void): () => void {
    this.frameListeners.add(listener)
    return () => this.frameListeners.delete(listener)
  }

  private loop = (): void => {
    const now = this.scheduler.now()
    const realDt = Math.min((now - this.lastTime) / 1000, MAX_FRAME_DT)
    this.lastTime = now

    const simDt = this.clock.advance(realDt)
    this.stepper.advance(simDt, (step) => this.sim.tick(step))
    this.emitFrame()

    this.frameId = this.scheduler.request(this.loop)
  }

  private emitFrame(): void {
    this.frameListeners.forEach((l) => l())
  }
}
