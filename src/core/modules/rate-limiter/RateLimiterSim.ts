import { EpisodeTracker } from '@/core/engine/episodes'
import { Rng } from '@/core/engine/Rng'
import { SimEvents } from '@/core/engine/SimEvents'
import { m } from '@/i18n/messages'
import type { Simulation } from '@/core/engine/Simulation'
import { RateWindow } from '@/core/engine/stats'
import type { LogEvent, Metric } from '@/core/engine/types'
import { createLimiter, type AlgorithmId, type RateLimiter } from './algorithms'
import { MAX_BURST_COUNT, MAX_RPS } from './config'
import type { PacketSnapshot, RateLimiterCommand, RateLimiterConfig, RateLimiterSnapshot } from './types'

/** Reddedilen paketin ekranda kalma süresi (saniye). */
const DROP_DISPLAY_TIME = 0.4
/** `sendBurst` isteklerinin üretilme hızı (istek/sn): "aynı anda" ama üst üste binmeden. */
const BURST_SPAWN_RATE = 200
const RATE_WINDOW = 2
/** Bu kadar süre red gelmezse "reddetme durdu" denir. */
const REJECT_EPISODE_QUIET = 1
const REJECT_KEY = 'reject'

interface PacketState {
  id: number
  leg: 'toLimiter' | 'toServer'
  progress: number
  status: 'moving' | 'queued' | 'dropped' | 'delivered'
  ttl: number
}

export class RateLimiterSim implements Simulation<RateLimiterSnapshot, RateLimiterCommand> {
  private readonly config: RateLimiterConfig
  private readonly events = new SimEvents()
  private readonly rejectEpisodes = new EpisodeTracker(REJECT_EPISODE_QUIET)

  // Kullanıcı ayarları: reset() bunları korur.
  private rps: number
  private algorithm: AlgorithmId
  private rate: number
  private burst: number

  // Çalışma durumu: reset() bunları sıfırlar.
  private limiter: RateLimiter
  private rng = new Rng(0)
  private time = 0
  private nextArrivalAt = Infinity
  private burstRemaining = 0
  private nextPacketId = 1
  private packets: PacketState[] = []
  /** Limiter kuyruğundaki paketler (en eskisi önde). Limiter'ın kuyruk sayacıyla birlikte hareket eder. */
  private waiting: PacketState[] = []
  private sent = 0
  private passed = 0
  private rejected = 0
  private delivered = 0
  private readonly sentWindow = new RateWindow(RATE_WINDOW)
  private readonly passedWindow = new RateWindow(RATE_WINDOW)
  private readonly rejectedWindow = new RateWindow(RATE_WINDOW)

  constructor(config: RateLimiterConfig) {
    this.config = config
    this.rps = this.validRps(config.rps)
    this.algorithm = config.algorithm
    this.rate = this.validRate(config.rate)
    this.burst = this.validBurst(config.burst)
    this.limiter = createLimiter(this.algorithm, { rate: this.rate, burst: this.burst })
    this.reset()
  }

  tick(dt: number): void {
    this.time += dt
    this.spawnArrivals(dt)

    // Kuyruktan sızan istekler sunucuya yola çıkar.
    const released = this.limiter.advance(this.time)
    for (let i = 0; i < released; i++) this.pass(this.waiting.shift()!)

    this.advancePackets(dt)
    this.packets = this.packets.filter(
      (p) => p.status === 'moving' || p.status === 'queued' || (p.status === 'dropped' && p.ttl > 0),
    )
    for (const { count } of this.rejectEpisodes.expire(this.time)) {
      this.events.emit(this.time, 'info', m('rl.log.rejectStop', { count }))
    }
  }

  onEvent(listener: (event: LogEvent) => void): () => void {
    return this.events.on(listener)
  }

  /** Paketleri, sınırlayıcıyı ve istatistikleri sıfırlar. Trafik hızı, algoritma, rate ve burst korunur. */
  reset(): void {
    this.rng = new Rng(this.config.seed)
    this.time = 0
    this.nextPacketId = 1
    this.burstRemaining = 0
    this.packets = []
    this.waiting = []
    this.sent = this.passed = this.rejected = this.delivered = 0
    this.sentWindow.reset()
    this.passedWindow.reset()
    this.rejectedWindow.reset()
    this.rejectEpisodes.reset()
    this.limiter = createLimiter(this.algorithm, { rate: this.rate, burst: this.burst })
    this.scheduleNextArrival()
  }

  dispatch(command: RateLimiterCommand): void {
    switch (command.type) {
      case 'setRps':
        this.rps = this.validRps(command.value)
        this.scheduleNextArrival()
        this.events.emit(this.time, 'info', m('rl.log.rps', { rps: this.rps }))
        break
      case 'setAlgorithm':
        this.algorithm = command.algorithm
        this.replaceLimiter()
        this.events.emit(this.time, 'info', m('rl.log.algorithm', { name: this.limiter.label }))
        break
      case 'setRate':
        this.rate = this.validRate(command.value)
        this.replaceLimiter()
        this.events.emit(this.time, 'info', m('rl.log.rate', { rate: this.rate }))
        break
      case 'setBurst':
        this.burst = this.validBurst(command.value)
        this.replaceLimiter()
        this.events.emit(this.time, 'info', m('rl.log.burst', { burst: this.burst }))
        break
      case 'sendBurst':
        if (!Number.isInteger(command.count) || command.count < 1) {
          throw new RangeError(`Geçersiz istek sayısı: ${command.count}`)
        }
        this.burstRemaining += Math.min(command.count, MAX_BURST_COUNT)
        this.events.emit(this.time, 'warning', m('rl.log.sendBurst', { count: Math.min(command.count, MAX_BURST_COUNT) }))
        break
    }
  }

  getSnapshot(): RateLimiterSnapshot {
    const packets: PacketSnapshot[] = this.packets.map((p) => ({
      id: p.id,
      leg: p.leg,
      progress: p.progress,
      status: p.status === 'queued' || p.status === 'dropped' ? p.status : 'moving',
      queuePosition: p.status === 'queued' ? this.waiting.indexOf(p) : null,
    }))
    return {
      time: this.time,
      rps: this.rps,
      algorithm: this.algorithm,
      algorithmLabel: this.limiter.label,
      rate: this.rate,
      burst: this.burst,
      limiter: this.limiter.getState(this.time),
      packets,
      totals: { sent: this.sent, passed: this.passed, rejected: this.rejected, delivered: this.delivered },
    }
  }

  getMetrics(): Metric[] {
    const passed = this.passedWindow.count(this.time)
    const rejected = this.rejectedWindow.count(this.time)
    const metrics: Metric[] = [
      { key: 'incoming', label: m('metric.rl.incoming'), value: this.sentWindow.rate(this.time), unit: m('unit.rps') },
      { key: 'passed', label: m('metric.rl.passed'), value: this.passedWindow.rate(this.time), unit: m('unit.rps') },
      { key: 'rejected', label: m('metric.rl.rejected'), value: this.rejectedWindow.rate(this.time), unit: m('unit.rps') },
      { key: 'rejectPct', label: m('metric.rl.rejectPct'), value: passed + rejected === 0 ? 0 : (rejected / (passed + rejected)) * 100, unit: m('unit.percent') },
    ]
    if (this.algorithm === 'leaky-bucket') {
      metrics.push({ key: 'queueDepth', label: m('metric.rl.queueDepth'), value: this.waiting.length })
    }
    return metrics
  }

  // ── iç işleyiş ────────────────────────────────────────────────────

  private validRps(value: number): number {
    if (!Number.isFinite(value) || value < 0) throw new RangeError(`Geçersiz RPS: ${value}`)
    return Math.min(value, MAX_RPS)
  }

  private validRate(value: number): number {
    if (!Number.isFinite(value) || value <= 0) throw new RangeError(`Geçersiz hız: ${value}`)
    return value
  }

  private validBurst(value: number): number {
    if (!Number.isFinite(value) || value < 1) throw new RangeError(`Geçersiz burst: ${value}`)
    return Math.floor(value)
  }

  /** Parametre/algoritma değişince sınırlayıcı sıfırlanır; kuyrukta bekleyenler reddedilir. */
  private replaceLimiter(): void {
    for (const p of this.waiting) this.reject(p)
    this.waiting = []
    this.limiter = createLimiter(this.algorithm, { rate: this.rate, burst: this.burst })
  }

  private scheduleNextArrival(): void {
    this.nextArrivalAt = this.rps > 0 ? this.time + this.rng.exponential(1 / this.rps) : Infinity
  }

  private spawn(): void {
    this.packets.push({ id: this.nextPacketId++, leg: 'toLimiter', progress: 0, status: 'moving', ttl: 0 })
    this.sent++
    this.sentWindow.record(this.time)
  }

  private spawnArrivals(dt: number): void {
    while (this.nextArrivalAt <= this.time) {
      this.spawn()
      this.nextArrivalAt += this.rng.exponential(1 / this.rps)
    }
    if (this.burstRemaining > 0) {
      const n = Math.min(this.burstRemaining, Math.max(1, Math.round(BURST_SPAWN_RATE * dt)))
      for (let i = 0; i < n; i++) this.spawn()
      this.burstRemaining -= n
    }
  }

  private advancePackets(dt: number): void {
    for (const p of this.packets) {
      if (p.status === 'dropped') {
        p.ttl -= dt
        continue
      }
      if (p.status !== 'moving') continue

      p.progress += dt / this.config.travelTime
      if (p.progress < 1) continue
      p.progress = 1

      if (p.leg === 'toServer') {
        p.status = 'delivered'
        this.delivered++
        continue
      }
      // Limiter'a ulaştı: karar ver.
      switch (this.limiter.offer(this.time)) {
        case 'allowed':
          this.pass(p)
          break
        case 'queued':
          p.status = 'queued'
          this.waiting.push(p)
          break
        case 'rejected':
          this.reject(p)
          break
      }
    }
  }

  /** İstek sınırlayıcıdan geçti, sunucuya yola çıkar. */
  private pass(p: PacketState): void {
    p.status = 'moving'
    p.leg = 'toServer'
    p.progress = 0
    this.passed++
    this.passedWindow.record(this.time)
  }

  private reject(p: PacketState): void {
    p.status = 'dropped'
    p.ttl = DROP_DISPLAY_TIME
    this.rejected++
    this.rejectedWindow.record(this.time)
    if (this.rejectEpisodes.hit(REJECT_KEY, this.time)) {
      this.events.emit(this.time, 'warning', m('rl.log.rejectStart'))
    }
  }
}
