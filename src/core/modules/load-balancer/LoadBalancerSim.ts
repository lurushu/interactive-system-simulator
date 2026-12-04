import { EpisodeTracker } from '@/core/engine/episodes'
import { Rng } from '@/core/engine/Rng'
import { m } from '@/i18n/messages'
import type { Simulation } from '@/core/engine/Simulation'
import { SimEvents } from '@/core/engine/SimEvents'
import { RateWindow, SampleWindow } from '@/core/engine/stats'
import type { LogEvent, Metric } from '@/core/engine/types'
import { MAX_RPS } from './config'
import { Server } from './Server'
import { createStrategy, type Strategy, type StrategyId } from './strategies'
import type {
  LoadBalancerCommand,
  LoadBalancerConfig,
  LoadBalancerSnapshot,
} from './types'

/** Reddedilen paketin ekranda kalma süresi (saniye). */
const DROP_DISPLAY_TIME = 0.4
const THROUGHPUT_WINDOW = 2
const DROP_WINDOW = 5
const LATENCY_SAMPLES = 200
/** Bu kadar süre reddedilen istek gelmezse "reddetme durdu" denir. */
const DROP_EPISODE_QUIET = 1
const NO_SERVER = '*'
const SERVICE_SEED_OFFSET = 1000

interface PacketState {
  id: number
  clientKey: number
  createdAt: number
  leg: 'toBalancer' | 'toServer'
  progress: number
  serverId: string | null
  status: 'moving' | 'dropped' | 'delivered'
  /** Reddedildiyse ekranda kalan süre. */
  ttl: number
}

export class LoadBalancerSim implements Simulation<LoadBalancerSnapshot, LoadBalancerCommand> {
  private readonly config: LoadBalancerConfig
  private readonly servers: Server[]
  private readonly serverById = new Map<string, Server>()
  private readonly events = new SimEvents()
  private readonly dropEpisodes = new EpisodeTracker(DROP_EPISODE_QUIET)

  // Kullanıcı ayarları: reset() bunları korur.
  private rps: number
  private strategy: Strategy

  // Çalışma durumu: reset() bunları sıfırlar.
  /** Varışlar ve istemci kimlikleri. Sunucu davranışından bağımsızdır: strateji değişse de trafik aynı kalır. */
  private rng = new Rng(0)
  /** Sunucu hizmet süreleri (ayrı akış, bkz. yukarıdaki not). */
  private serviceRng = new Rng(0)
  private time = 0
  private nextArrivalAt = Infinity
  private nextPacketId = 1
  private packets: PacketState[] = []
  /** Sunucu başına: LB'nin gönderdiği ama henüz ulaşmamış istek sayısı. */
  private inFlight = new Map<string, number>()
  private spawned = 0
  private completed = 0
  private dropped = 0
  private readonly completions = new RateWindow(THROUGHPUT_WINDOW)
  private readonly recentCompletions = new RateWindow(DROP_WINDOW)
  private readonly recentDrops = new RateWindow(DROP_WINDOW)
  private readonly latencies = new SampleWindow(LATENCY_SAMPLES)

  constructor(config: LoadBalancerConfig) {
    this.config = config
    this.servers = config.servers.map((s) => new Server(s))
    for (const s of this.servers) this.serverById.set(s.id, s)
    this.rps = this.validRps(config.rps)
    this.strategy = createStrategy(config.strategy)
    this.reset()
  }

  tick(dt: number): void {
    this.time += dt
    this.spawnArrivals()
    this.advancePackets(dt)
    this.tickServers(dt)
    this.packets = this.packets.filter(
      (p) => p.status === 'moving' || (p.status === 'dropped' && p.ttl > 0),
    )
    for (const { key, count } of this.dropEpisodes.expire(this.time)) {
      this.events.emit(this.time, 'info', key === NO_SERVER ? m('lb.log.dropStopNone', { count }) : m('lb.log.dropStop', { server: this.getServer(key).label, count }))
    }
  }

  onEvent(listener: (event: LogEvent) => void): () => void {
    return this.events.on(listener)
  }

  /** Paketleri, kuyrukları ve istatistikleri sıfırlar. RPS, strateji, ağırlık ve sağlık ayarları korunur. */
  reset(): void {
    this.rng = new Rng(this.config.seed)
    this.serviceRng = new Rng(this.config.seed + SERVICE_SEED_OFFSET)
    this.time = 0
    this.nextPacketId = 1
    this.packets = []
    this.inFlight.clear()
    this.spawned = 0
    this.completed = 0
    this.dropped = 0
    this.completions.reset()
    this.recentCompletions.reset()
    this.recentDrops.reset()
    this.latencies.reset()
    this.dropEpisodes.reset()
    this.strategy = createStrategy(this.strategy.id)
    for (const s of this.servers) s.resetState()
    this.scheduleNextArrival()
  }

  dispatch(command: LoadBalancerCommand): void {
    switch (command.type) {
      case 'setRps':
        this.rps = this.validRps(command.value)
        this.scheduleNextArrival()
        this.events.emit(this.time, 'info', m('lb.log.rps', { rps: this.rps }))
        break
      case 'setStrategy':
        this.strategy = createStrategy(command.strategy)
        this.events.emit(this.time, 'info', m('lb.log.strategy', { name: this.strategy.label }))
        break
      case 'setServerHealthy': {
        const server = this.getServer(command.serverId)
        if (server.healthy === command.healthy) break
        server.healthy = command.healthy
        if (command.healthy) this.events.emit(this.time, 'success', m('lb.log.recovered', { server: server.label }))
        else this.events.emit(this.time, 'error', m('lb.log.crashed', { server: server.label }))
        break
      }
      case 'setServerWeight':
        if (!(command.weight > 0) || !Number.isFinite(command.weight)) {
          throw new RangeError(`Geçersiz ağırlık: ${command.weight}`)
        }
        this.getServer(command.serverId).weight = command.weight
        this.events.emit(this.time, 'info', m('lb.log.weight', { server: this.getServer(command.serverId).label, weight: command.weight }))
        break
    }
  }

  getSnapshot(): LoadBalancerSnapshot {
    return {
      time: this.time,
      rps: this.rps,
      strategy: this.strategy.id,
      strategyLabel: this.strategy.label,
      servers: this.servers.map((s) => ({
        id: s.id,
        label: s.label,
        weight: s.weight,
        healthy: s.healthy,
        capacity: s.capacity,
        queueLimit: s.queueLimit,
        active: s.active,
        queued: s.queued,
        served: s.served,
        dropped: s.dropped,
      })),
      packets: this.packets.map((p) => ({
        id: p.id,
        clientKey: p.clientKey,
        leg: p.leg,
        progress: p.progress,
        serverId: p.serverId,
        status: p.status === 'dropped' ? 'dropped' : 'moving',
      })),
      totals: { spawned: this.spawned, completed: this.completed, dropped: this.dropped },
    }
  }

  getMetrics(): Metric[] {
    const done = this.recentCompletions.count(this.time)
    const lost = this.recentDrops.count(this.time)
    const dropRate = done + lost === 0 ? 0 : (lost / (done + lost)) * 100
    return [
      { key: 'throughput', label: m('metric.lb.throughput'), value: this.completions.rate(this.time), unit: m('unit.rps') },
      { key: 'latencyAvg', label: m('metric.latencyAvg'), value: this.latencies.mean() * 1000, unit: m('unit.ms') },
      { key: 'latencyP50', label: m('metric.lb.latencyP50'), value: this.latencies.percentile(0.5) * 1000, unit: m('unit.ms') },
      { key: 'latencyP95', label: m('metric.lb.latencyP95'), value: this.latencies.percentile(0.95) * 1000, unit: m('unit.ms') },
      { key: 'latencyP99', label: m('metric.lb.latencyP99'), value: this.latencies.percentile(0.99) * 1000, unit: m('unit.ms') },
      { key: 'dropRate', label: m('metric.lb.dropRate'), value: dropRate, unit: m('unit.percent') },
      { key: 'queueDepth', label: m('metric.lb.queueDepth'), value: this.servers.reduce((n, s) => n + s.queued, 0) },
    ]
  }

  // ── iç işleyiş ────────────────────────────────────────────────────

  private validRps(value: number): number {
    if (!Number.isFinite(value) || value < 0) throw new RangeError(`Geçersiz RPS: ${value}`)
    return Math.min(value, MAX_RPS)
  }

  private getServer(id: string): Server {
    const server = this.serverById.get(id)
    if (!server) throw new Error(`Bilinmeyen sunucu: ${id}`)
    return server
  }

  /** Üstel dağılım belleksiz olduğundan RPS değişince yeniden planlamak doğrudur. */
  private scheduleNextArrival(): void {
    this.nextArrivalAt = this.rps > 0 ? this.time + this.rng.exponential(1 / this.rps) : Infinity
  }

  private spawnArrivals(): void {
    while (this.nextArrivalAt <= this.time) {
      this.packets.push({
        id: this.nextPacketId++,
        clientKey: this.rng.int(1, this.config.clientCount),
        createdAt: this.nextArrivalAt,
        leg: 'toBalancer',
        progress: 0,
        serverId: null,
        status: 'moving',
        ttl: 0,
      })
      this.spawned++
      this.nextArrivalAt += this.rng.exponential(1 / this.rps)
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

      if (p.leg === 'toBalancer') this.route(p)
      else this.arrive(p)
    }
  }

  /** Paket LB'ye ulaştı: strateji hedef sunucuyu seçer. */
  private route(p: PacketState): void {
    const candidates = this.servers
      .filter((s) => s.healthy)
      .map((s) => ({ id: s.id, weight: s.weight, load: s.load + (this.inFlight.get(s.id) ?? 0) }))
    const chosen = this.strategy.select(candidates, { clientKey: p.clientKey })
    if (!chosen) {
      this.drop(p)
      return
    }
    p.leg = 'toServer'
    p.serverId = chosen.id
    p.progress = 0
    this.inFlight.set(chosen.id, (this.inFlight.get(chosen.id) ?? 0) + 1)
  }

  /** Paket sunucuya ulaştı: kabul edilir ya da reddedilir. */
  private arrive(p: PacketState): void {
    const server = this.getServer(p.serverId!)
    this.inFlight.set(server.id, this.inFlight.get(server.id)! - 1)
    if (server.accept(p.id, p.createdAt)) p.status = 'delivered'
    else this.drop(p)
  }

  private drop(p: PacketState): void {
    p.status = 'dropped'
    p.ttl = DROP_DISPLAY_TIME
    this.dropped++
    this.recentDrops.record(this.time)
    const key = p.serverId ?? NO_SERVER
    if (this.dropEpisodes.hit(key, this.time)) {
      this.events.emit(this.time, 'warning', key === NO_SERVER ? m('lb.log.dropStartNone') : m('lb.log.dropStart', { server: this.getServer(key).label }))
    }
  }


  private tickServers(dt: number): void {
    for (const server of this.servers) {
      for (const job of server.tick(dt, this.serviceRng)) {
        this.completed++
        this.completions.record(this.time)
        this.recentCompletions.record(this.time)
        this.latencies.push(this.time - job.createdAt)
      }
    }
  }
}

export type { StrategyId }
