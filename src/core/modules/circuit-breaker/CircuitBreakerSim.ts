import { Rng } from '@/core/engine/Rng'
import { SimEvents } from '@/core/engine/SimEvents'
import { RateWindow } from '@/core/engine/stats'
import type { Simulation } from '@/core/engine/Simulation'
import type { LogEvent, Metric } from '@/core/engine/types'
import { m } from '@/i18n/messages'
import { MAX_RPS, MIN_CALLS, WINDOW_SIZE } from './config'
import type {
  BreakerPacketSnapshot,
  BreakerState,
  CircuitBreakerCommand,
  CircuitBreakerConfig,
  CircuitBreakerSnapshot,
} from './types'

const DISPLAY_TIME = 0.4
const RATE_WINDOW = 2

interface PacketState {
  id: number
  leg: 'toBreaker' | 'toBackend'
  progress: number
  status: 'moving' | 'failed' | 'rejected' | 'done'
  ttl: number
  /** Backend'e ulaşınca başarısız olacak mı (karar breaker'dan geçerken verilir). */
  willFail: boolean
  /** Yarı-açık durumda gönderilen deneme isteği mi. */
  probe: boolean
}

export class CircuitBreakerSim implements Simulation<CircuitBreakerSnapshot, CircuitBreakerCommand> {
  private readonly config: CircuitBreakerConfig
  private readonly events = new SimEvents()

  // Kullanıcı ayarları: reset() korur.
  private rps: number
  private failureRate: number
  private threshold: number
  private cooldown: number
  private probes: number

  // Çalışma durumu.
  private rng = new Rng(0)
  private time = 0
  private nextArrivalAt = Infinity
  private nextPacketId = 1
  private packets: PacketState[] = []
  private state: BreakerState = 'closed'
  private openedAt = 0
  private window: boolean[] = []
  private probesSent = 0
  private probeSuccesses = 0
  private sent = 0
  private succeeded = 0
  private failed = 0
  private shortCircuited = 0
  private readonly succeededWindow = new RateWindow(RATE_WINDOW)
  private readonly failedWindow = new RateWindow(RATE_WINDOW)
  private readonly shortWindow = new RateWindow(RATE_WINDOW)

  constructor(config: CircuitBreakerConfig) {
    this.config = config
    this.rps = this.validRps(config.rps)
    this.failureRate = this.validRatio(config.failureRate)
    this.threshold = this.validThreshold(config.threshold)
    this.cooldown = this.validCooldown(config.cooldown)
    this.probes = this.validProbes(config.probes)
    this.reset()
  }

  tick(dt: number): void {
    this.time += dt
    while (this.nextArrivalAt <= this.time) {
      this.spawn()
      this.nextArrivalAt += this.rng.exponential(1 / this.rps)
    }
    if (this.state === 'open' && this.time - this.openedAt >= this.cooldown) {
      this.state = 'half-open'
      this.probesSent = 0
      this.probeSuccesses = 0
      this.events.emit(this.time, 'info', m('cb.log.halfOpen', { probes: this.probes }))
    }
    this.advancePackets(dt)
    this.packets = this.packets.filter((p) => p.status !== 'done' && (p.status === 'moving' || p.ttl > 0))
  }

  onEvent(listener: (event: LogEvent) => void): () => void {
    return this.events.on(listener)
  }

  reset(): void {
    this.rng = new Rng(this.config.seed)
    this.time = 0
    this.nextPacketId = 1
    this.packets = []
    this.state = 'closed'
    this.openedAt = 0
    this.window = []
    this.probesSent = 0
    this.probeSuccesses = 0
    this.sent = this.succeeded = this.failed = this.shortCircuited = 0
    this.succeededWindow.reset()
    this.failedWindow.reset()
    this.shortWindow.reset()
    this.scheduleNextArrival()
  }

  dispatch(command: CircuitBreakerCommand): void {
    switch (command.type) {
      case 'setRps':
        this.rps = this.validRps(command.value)
        this.scheduleNextArrival()
        this.events.emit(this.time, 'info', m('cb.log.rps', { rps: this.rps }))
        break
      case 'setFailureRate':
        this.failureRate = this.validRatio(command.value)
        this.events.emit(
          this.time,
          this.failureRate >= 0.5 ? 'warning' : 'info',
          m('cb.log.failureRate', { pct: Math.round(this.failureRate * 100) }),
        )
        break
      case 'setThreshold':
        this.threshold = this.validThreshold(command.value)
        this.events.emit(this.time, 'info', m('cb.log.threshold', { pct: Math.round(this.threshold * 100) }))
        break
      case 'setCooldown':
        this.cooldown = this.validCooldown(command.value)
        this.events.emit(this.time, 'info', m('cb.log.cooldown', { seconds: this.cooldown }))
        break
      case 'setProbes':
        this.probes = this.validProbes(command.value)
        this.events.emit(this.time, 'info', m('cb.log.probes', { probes: this.probes }))
        break
    }
  }

  getSnapshot(): CircuitBreakerSnapshot {
    const packets: BreakerPacketSnapshot[] = this.packets.map((p) => ({
      id: p.id,
      leg: p.leg,
      progress: p.progress,
      status: p.status === 'failed' || p.status === 'rejected' ? p.status : 'moving',
    }))
    return {
      time: this.time,
      rps: this.rps,
      failureRate: this.failureRate,
      threshold: this.threshold,
      cooldown: this.cooldown,
      probes: this.probes,
      state: this.state,
      cooldownRemaining: this.state === 'open' ? Math.max(0, this.cooldown - (this.time - this.openedAt)) : 0,
      window: [...this.window],
      windowSize: WINDOW_SIZE,
      windowFailureRatio: this.failureRatio(),
      probeSuccesses: this.probeSuccesses,
      packets,
      totals: { sent: this.sent, succeeded: this.succeeded, failed: this.failed, shortCircuited: this.shortCircuited },
    }
  }

  getMetrics(): Metric[] {
    return [
      { key: 'succeeded', label: m('metric.cb.succeeded'), value: this.succeededWindow.rate(this.time), unit: m('unit.rps') },
      { key: 'failed', label: m('metric.cb.failed'), value: this.failedWindow.rate(this.time), unit: m('unit.rps') },
      { key: 'shortCircuited', label: m('metric.cb.shortCircuited'), value: this.shortWindow.rate(this.time), unit: m('unit.rps') },
      { key: 'windowFailure', label: m('metric.cb.windowFailure'), value: this.failureRatio() * 100, unit: m('unit.percent') },
    ]
  }

  // ── iç işleyiş ────────────────────────────────────────────────────

  private validRps(v: number): number {
    if (!Number.isFinite(v) || v < 0) throw new RangeError(`Geçersiz RPS: ${v}`)
    return Math.min(v, MAX_RPS)
  }
  private validRatio(v: number): number {
    if (!Number.isFinite(v) || v < 0 || v > 1) throw new RangeError(`Geçersiz oran: ${v}`)
    return v
  }
  private validThreshold(v: number): number {
    if (!Number.isFinite(v) || v <= 0 || v > 1) throw new RangeError(`Geçersiz eşik: ${v}`)
    return v
  }
  private validCooldown(v: number): number {
    if (!Number.isFinite(v) || v <= 0) throw new RangeError(`Geçersiz bekleme süresi: ${v}`)
    return v
  }
  private validProbes(v: number): number {
    if (!Number.isInteger(v) || v < 1) throw new RangeError(`Geçersiz deneme sayısı: ${v}`)
    return v
  }

  private failureRatio(): number {
    if (this.window.length === 0) return 0
    return this.window.filter((ok) => !ok).length / this.window.length
  }

  private scheduleNextArrival(): void {
    this.nextArrivalAt = this.rps > 0 ? this.time + this.rng.exponential(1 / this.rps) : Infinity
  }

  private spawn(): void {
    this.packets.push({
      id: this.nextPacketId++,
      leg: 'toBreaker',
      progress: 0,
      status: 'moving',
      ttl: 0,
      willFail: false,
      probe: false,
    })
    this.sent++
  }

  private advancePackets(dt: number): void {
    for (const p of this.packets) {
      if (p.status === 'failed' || p.status === 'rejected') {
        p.ttl -= dt
        continue
      }
      if (p.status !== 'moving') continue
      p.progress += dt / this.config.travelTime
      if (p.progress < 1) continue
      p.progress = 1
      if (p.leg === 'toBreaker') this.decide(p)
      else this.complete(p)
    }
  }

  /** Breaker'a ulaşan istek: duruma göre geçer ya da hızlı reddedilir. */
  private decide(p: PacketState): void {
    const allowed =
      this.state === 'closed' || (this.state === 'half-open' && this.probesSent < this.probes)
    if (!allowed) {
      p.status = 'rejected'
      p.ttl = DISPLAY_TIME
      this.shortCircuited++
      this.shortWindow.record(this.time)
      return
    }
    if (this.state === 'half-open') {
      this.probesSent++
      p.probe = true
    }
    p.willFail = this.rng.chance(this.failureRate)
    p.leg = 'toBackend'
    p.progress = 0
  }

  /** İstek backend'e ulaştı: sonuç breaker'a bildirilir. */
  private complete(p: PacketState): void {
    if (p.willFail) {
      p.status = 'failed'
      p.ttl = DISPLAY_TIME
      this.failed++
      this.failedWindow.record(this.time)
    } else {
      p.status = 'done'
      this.succeeded++
      this.succeededWindow.record(this.time)
    }
    this.record(!p.willFail, p.probe)
  }

  private record(ok: boolean, probe: boolean): void {
    if (this.state === 'half-open') {
      if (!probe) return // yarı-açığa geçmeden önce yola çıkmış eski istek
      if (!ok) {
        this.trip('probe')
        return
      }
      this.probeSuccesses++
      if (this.probeSuccesses >= this.probes) {
        this.state = 'closed'
        this.window = []
        this.events.emit(this.time, 'success', m('cb.log.closed'))
      }
      return
    }
    if (this.state !== 'closed') return
    this.window.push(ok)
    if (this.window.length > WINDOW_SIZE) this.window.shift()
    if (this.window.length >= MIN_CALLS && this.failureRatio() >= this.threshold) this.trip('threshold')
  }

  private trip(reason: 'threshold' | 'probe'): void {
    this.state = 'open'
    this.openedAt = this.time
    this.probesSent = 0
    this.probeSuccesses = 0
    this.events.emit(
      this.time,
      'error',
      reason === 'threshold'
        ? m('cb.log.opened', { pct: Math.round(this.failureRatio() * 100) })
        : m('cb.log.reopened'),
    )
  }
}
