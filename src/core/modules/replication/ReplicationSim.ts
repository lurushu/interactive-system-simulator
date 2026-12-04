import { Rng } from '@/core/engine/Rng'
import { SimEvents } from '@/core/engine/SimEvents'
import { RateWindow } from '@/core/engine/stats'
import type { Simulation } from '@/core/engine/Simulation'
import type { LogEvent, Metric } from '@/core/engine/types'
import { m } from '@/i18n/messages'
import { MAX_DELAY, MAX_RATE } from './config'
import type {
  ReplicationCommand,
  ReplicationConfig,
  ReplicationMode,
  ReplicationNodeSnapshot,
  ReplicationPacketKind,
  ReplicationPacketSnapshot,
  ReplicationSnapshot,
} from './types'

const RESOLVED_DISPLAY = 0.5
const RATE_WINDOW = 4
/** Gecikme ölçümünün üstel hareketli ortalama katsayısı. */
const EMA = 0.2

interface Node {
  alive: boolean
  version: number
}

interface Packet {
  id: number
  kind: ReplicationPacketKind
  from: number
  to: number
  progress: number
  /** Yolculuk süresi (sn): replikasyon gecikmeli, diğerleri sabit. */
  duration: number
  /** replicate: taşıdığı sürüm. */
  version: number
  stale: boolean
  resolved: boolean
  ttl: number
  done: boolean
}

interface PendingWrite {
  version: number
  startedAt: number
}

export class ReplicationSim implements Simulation<ReplicationSnapshot, ReplicationCommand> {
  private readonly config: ReplicationConfig
  private readonly events = new SimEvents()

  private mode: ReplicationMode
  private writeRate: number
  private readRate: number
  private replicationDelay: number
  private readFromReplicas: boolean

  private rng = new Rng(0)
  private time = 0
  private nextWriteAt = Infinity
  private nextReadAt = Infinity
  private nextPacketId = 1
  private packets: Packet[] = []
  private nodes: Node[] = []
  private primary = 0
  private pending: PendingWrite[] = []
  private ackedVersion = 0
  private failoverRemaining = 0
  private ackLatency = 0
  private totals = { writes: 0, acked: 0, failedWrites: 0, reads: 0, staleReads: 0, lostWrites: 0 }
  private readonly readWindow = new RateWindow(RATE_WINDOW)
  private readonly staleWindow = new RateWindow(RATE_WINDOW)

  constructor(config: ReplicationConfig) {
    this.config = config
    this.mode = config.mode
    this.writeRate = this.validRate(config.writeRate)
    this.readRate = this.validRate(config.readRate)
    this.replicationDelay = this.validDelay(config.replicationDelay)
    this.readFromReplicas = config.readFromReplicas
    this.reset()
  }

  tick(dt: number): void {
    this.time += dt
    while (this.nextWriteAt <= this.time) {
      this.clientWrite()
      this.nextWriteAt += this.rng.exponential(1 / this.writeRate)
    }
    while (this.nextReadAt <= this.time) {
      this.clientRead()
      this.nextReadAt += this.rng.exponential(1 / this.readRate)
    }
    if (this.failoverRemaining > 0) {
      this.failoverRemaining -= dt
      if (this.failoverRemaining <= 0) this.completeFailover()
    }
    this.advancePackets(dt)
    this.resolveAcks()
    this.packets = this.packets.filter((p) => !p.done && (!p.resolved || p.ttl > 0))
  }

  onEvent(listener: (event: LogEvent) => void): () => void {
    return this.events.on(listener)
  }

  reset(): void {
    this.rng = new Rng(this.config.seed)
    this.time = 0
    this.nextPacketId = 1
    this.packets = []
    this.pending = []
    this.primary = 0
    this.ackedVersion = 0
    this.failoverRemaining = 0
    this.ackLatency = 0
    this.totals = { writes: 0, acked: 0, failedWrites: 0, reads: 0, staleReads: 0, lostWrites: 0 }
    this.readWindow.reset()
    this.staleWindow.reset()
    this.nodes = Array.from({ length: this.config.replicas + 1 }, () => ({ alive: true, version: 0 }))
    this.nextWriteAt = this.writeRate > 0 ? this.rng.exponential(1 / this.writeRate) : Infinity
    this.nextReadAt = this.readRate > 0 ? this.rng.exponential(1 / this.readRate) : Infinity
  }

  dispatch(command: ReplicationCommand): void {
    switch (command.type) {
      case 'setMode':
        this.mode = command.mode
        this.events.emit(this.time, 'info', m('repl.log.mode', { mode: command.mode }))
        break
      case 'setWriteRate':
        this.writeRate = this.validRate(command.value)
        this.nextWriteAt = this.writeRate > 0 ? this.time + this.rng.exponential(1 / this.writeRate) : Infinity
        this.events.emit(this.time, 'info', m('repl.log.writeRate', { rate: this.writeRate }))
        break
      case 'setReadRate':
        this.readRate = this.validRate(command.value)
        this.nextReadAt = this.readRate > 0 ? this.time + this.rng.exponential(1 / this.readRate) : Infinity
        this.events.emit(this.time, 'info', m('repl.log.readRate', { rate: this.readRate }))
        break
      case 'setReplicationDelay':
        this.replicationDelay = this.validDelay(command.value)
        this.events.emit(this.time, 'info', m('repl.log.delay', { ms: Math.round(this.replicationDelay * 1000) }))
        break
      case 'setReadFromReplicas':
        this.readFromReplicas = command.value
        this.events.emit(this.time, 'info', m(command.value ? 'repl.log.readReplicas' : 'repl.log.readPrimary'))
        break
      case 'crashNode':
        this.crash(command.nodeId)
        break
      case 'reviveNode':
        this.revive(command.nodeId)
        break
      case 'crashPrimary':
        this.crash(this.primary)
        break
    }
  }

  getSnapshot(): ReplicationSnapshot {
    const primaryVersion = this.nodes[this.primary].alive ? this.nodes[this.primary].version : this.maxAliveVersion()
    const nodes: ReplicationNodeSnapshot[] = this.nodes.map((n, id) => ({
      id,
      role: id === this.primary ? 'primary' : 'replica',
      alive: n.alive,
      version: n.version,
      lag: id === this.primary ? 0 : Math.max(0, primaryVersion - n.version),
    }))
    const packets: ReplicationPacketSnapshot[] = this.packets.map((p) => ({
      id: p.id,
      kind: p.kind,
      from: p.from,
      to: p.to,
      progress: p.progress,
      stale: p.stale,
      resolved: p.resolved,
    }))
    return {
      time: this.time,
      mode: this.mode,
      writeRate: this.writeRate,
      readRate: this.readRate,
      replicationDelay: this.replicationDelay,
      readFromReplicas: this.readFromReplicas,
      nodes,
      packets,
      ackedVersion: this.ackedVersion,
      failoverRemaining: Math.max(0, this.failoverRemaining),
      totals: { ...this.totals },
    }
  }

  getMetrics(): Metric[] {
    const reads = this.readWindow.count(this.time)
    const stale = this.staleWindow.count(this.time)
    const maxLag = Math.max(0, ...this.getSnapshot().nodes.map((n) => (n.alive ? n.lag : 0)))
    return [
      { key: 'ackLatency', label: m('metric.repl.ackLatency'), value: this.ackLatency * 1000, unit: m('unit.ms') },
      { key: 'maxLag', label: m('metric.repl.maxLag'), value: maxLag },
      { key: 'stale', label: m('metric.repl.stale'), value: reads === 0 ? 0 : (stale / reads) * 100, unit: m('unit.percent') },
      { key: 'lost', label: m('metric.repl.lost'), value: this.totals.lostWrites },
      { key: 'failed', label: m('metric.repl.failed'), value: this.totals.failedWrites },
    ]
  }

  // ── iç işleyiş ────────────────────────────────────────────────────

  private validRate(v: number): number {
    if (!Number.isFinite(v) || v < 0) throw new RangeError(`Geçersiz hız: ${v}`)
    return Math.min(v, MAX_RATE)
  }
  private validDelay(v: number): number {
    if (!Number.isFinite(v) || v <= 0 || v > MAX_DELAY) throw new RangeError(`Geçersiz gecikme: ${v}`)
    return v
  }
  private node(id: number): Node {
    const n = this.nodes[id]
    if (!n) throw new RangeError(`Geçersiz düğüm: ${id}`)
    return n
  }
  private maxAliveVersion(): number {
    return Math.max(0, ...this.nodes.filter((n) => n.alive).map((n) => n.version))
  }

  private push(kind: ReplicationPacketKind, from: number, to: number, duration: number, version = 0): void {
    this.packets.push({
      id: this.nextPacketId++, kind, from, to, progress: 0, duration, version,
      stale: false, resolved: false, ttl: 0, done: false,
    })
  }

  private clientWrite(): void {
    this.totals.writes++
    if (this.failoverRemaining > 0 || !this.nodes[this.primary].alive) {
      this.totals.failedWrites++
      return
    }
    this.push('write', -1, this.primary, this.config.travelTime)
  }

  private clientRead(): void {
    const candidates = this.nodes.flatMap((n, id) => (n.alive && (this.readFromReplicas || id === this.primary) ? [id] : []))
    if (candidates.length === 0) return
    this.push('read', -1, this.rng.pick(candidates), this.config.travelTime)
  }

  private advancePackets(dt: number): void {
    for (const p of this.packets) {
      if (p.resolved) {
        p.ttl -= dt
        continue
      }
      p.progress += dt / p.duration
      if (p.progress < 1) continue
      p.progress = 1
      this.arrive(p)
    }
  }

  private arrive(p: Packet): void {
    const target = this.nodes[p.to]
    switch (p.kind) {
      case 'write': {
        if (!target.alive || p.to !== this.primary) {
          this.totals.failedWrites++
          p.done = true
          return
        }
        target.version++
        this.pending.push({ version: target.version, startedAt: this.time - this.config.travelTime })
        for (let id = 0; id < this.nodes.length; id++) {
          if (id === this.primary || !this.nodes[id].alive) continue
          const delay = this.replicationDelay * (0.7 + this.rng.next() * 0.6)
          this.push('replicate', this.primary, id, delay, target.version)
        }
        p.done = true
        return
      }
      case 'replicate': {
        // Replika, gönderen artık primary değilse ya da düştüyse mesajı yok sayar.
        if (target.alive && p.from === this.primary) target.version = Math.max(target.version, p.version)
        p.done = true
        return
      }
      case 'read': {
        if (!target.alive) {
          p.done = true
          return
        }
        this.totals.reads++
        this.readWindow.record(this.time)
        p.stale = target.version < this.ackedVersion
        if (p.stale) {
          this.totals.staleReads++
          this.staleWindow.record(this.time)
        }
        p.resolved = true
        p.ttl = RESOLVED_DISPLAY
        return
      }
    }
  }

  /** Moda göre gereken replika onayı gelen yazmalar istemciye onaylanır. */
  private resolveAcks(): void {
    if (this.pending.length === 0 || !this.nodes[this.primary].alive) return
    const replicas = this.nodes.flatMap((n, id) => (id !== this.primary && n.alive ? [n] : []))
    const needed = this.mode === 'async' ? 0 : this.mode === 'semi-sync' ? 1 : replicas.length
    this.pending = this.pending.filter((w) => {
      const have = replicas.filter((r) => r.version >= w.version).length
      if (have < needed) return true
      this.ackedVersion = Math.max(this.ackedVersion, w.version)
      this.totals.acked++
      const latency = this.time - w.startedAt + this.config.travelTime
      this.ackLatency = this.ackLatency === 0 ? latency : this.ackLatency + EMA * (latency - this.ackLatency)
      return false
    })
  }

  private crash(id: number): void {
    const node = this.node(id)
    if (!node.alive) return
    node.alive = false
    if (id === this.primary) {
      this.events.emit(this.time, 'error', m('repl.log.primaryCrash', { node: id + 1 }))
      this.totals.failedWrites += this.pending.length
      this.pending = []
      // Replikasyon akışı kopar: henüz ulaşmamış mesajlar kaybolur (async'in "kuyruk kaybı" riski).
      this.packets = this.packets.filter((p) => p.kind !== 'replicate')
      this.failoverRemaining = this.config.failoverTime
    } else {
      this.events.emit(this.time, 'error', m('repl.log.replicaCrash', { node: id + 1 }))
    }
  }

  private revive(id: number): void {
    const node = this.node(id)
    if (node.alive) return
    node.alive = true
    // Eski primary geri gelirse yeni primary'de olmayan yazmaları atar (diverged log); replika olarak yakalar.
    node.version = Math.min(node.version, this.nodes[this.primary].alive ? this.nodes[this.primary].version : node.version)
    this.events.emit(this.time, 'success', m('repl.log.revive', { node: id + 1 }))
    // Yakalama: primary'nin güncel sürümünü bir replikasyon mesajı olarak alır.
    if (this.nodes[this.primary].alive && id !== this.primary) {
      this.push('replicate', this.primary, id, this.replicationDelay, this.nodes[this.primary].version)
    }
  }

  private completeFailover(): void {
    this.failoverRemaining = 0
    let best = -1
    this.nodes.forEach((n, id) => {
      if (n.alive && (best === -1 || n.version > this.nodes[best].version)) best = id
    })
    if (best === -1) {
      this.events.emit(this.time, 'error', m('repl.log.noCandidate'))
      this.failoverRemaining = this.config.failoverTime
      return
    }
    this.primary = best
    const lost = Math.max(0, this.ackedVersion - this.nodes[best].version)
    this.ackedVersion = Math.min(this.ackedVersion, this.nodes[best].version)
    this.totals.lostWrites += lost
    this.packets = this.packets.filter((p) => p.kind !== 'replicate')
    this.events.emit(this.time, 'success', m('repl.log.promoted', { node: best + 1, version: this.nodes[best].version }))
    if (lost > 0) this.events.emit(this.time, 'error', m('repl.log.dataLoss', { count: lost }))
    // Diğer replikalar yeni primary'nin sürümüne yakınsar.
    this.nodes.forEach((n, id) => {
      if (id !== best && n.alive) this.push('replicate', best, id, this.replicationDelay, this.nodes[best].version)
    })
  }
}
