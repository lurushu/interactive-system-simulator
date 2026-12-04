import { Rng } from '@/core/engine/Rng'
import { SimEvents } from '@/core/engine/SimEvents'
import { RateWindow } from '@/core/engine/stats'
import type { Simulation } from '@/core/engine/Simulation'
import type { LogEvent, Metric } from '@/core/engine/types'
import { m } from '@/i18n/messages'
import { MAX_RATE, SIDE_A_COUNT } from './config'
import type {
  OpFlash,
  QuorumCommand,
  QuorumConfig,
  QuorumMode,
  QuorumNodeSnapshot,
  QuorumPacketKind,
  QuorumPacketSnapshot,
  QuorumSnapshot,
  Side,
} from './types'

const FLASH_TIME = 1.2
const MAX_FLASHES = 5
const RATE_WINDOW = 5

interface Node {
  alive: boolean
  version: number
}

interface Op {
  id: number
  kind: QuorumPacketKind
  /** Yazma: yazılan sürüm. */
  version: number
  needed: number
  total: number
  arrived: number
  /** Okuma: gelen yanıtların en yükseği. */
  best: number
  /** Okuma için: istek başladığında onaylı sürüm (bayatlık bu referansla ölçülür). */
  ackedAtStart: number
  done: boolean
}

interface Packet {
  id: number
  opId: number
  kind: QuorumPacketKind
  to: number
  from: 'writer' | 'reader'
  progress: number
  gone: boolean
}

export class QuorumSim implements Simulation<QuorumSnapshot, QuorumCommand> {
  private readonly config: QuorumConfig
  private readonly events = new SimEvents()

  private writeQuorum: number
  private readQuorum: number
  private mode: QuorumMode
  private writeRate: number
  private readRate: number
  private writerSide: Side
  private readerSide: Side
  private partitioned = false

  private rng = new Rng(0)
  private time = 0
  private nextWriteAt = Infinity
  private nextReadAt = Infinity
  private nextSyncAt = 0
  private nextId = 1
  private nodes: Node[] = []
  private ops = new Map<number, Op>()
  private packets: Packet[] = []
  private flashes: (OpFlash & { ttl: number })[] = []
  private issuedVersion = 0
  private ackedVersion = 0
  private totals = { writes: 0, reads: 0, unavailable: 0, stale: 0 }
  private readonly okWindow = new RateWindow(RATE_WINDOW)
  private readonly failWindow = new RateWindow(RATE_WINDOW)
  private readonly readsWindow = new RateWindow(RATE_WINDOW)
  private readonly staleWindow = new RateWindow(RATE_WINDOW)

  constructor(config: QuorumConfig) {
    this.config = config
    this.writeQuorum = this.validQuorum(config.writeQuorum)
    this.readQuorum = this.validQuorum(config.readQuorum)
    this.mode = config.mode
    this.writeRate = this.validRate(config.writeRate)
    this.readRate = this.validRate(config.readRate)
    this.writerSide = config.writerSide
    this.readerSide = config.readerSide
    this.reset()
  }

  tick(dt: number): void {
    this.time += dt
    while (this.nextWriteAt <= this.time) {
      this.startWrite()
      this.nextWriteAt += this.rng.exponential(1 / this.writeRate)
    }
    while (this.nextReadAt <= this.time) {
      this.startRead()
      this.nextReadAt += this.rng.exponential(1 / this.readRate)
    }
    this.advancePackets(dt)
    if (this.time >= this.nextSyncAt) {
      this.antiEntropy()
      this.nextSyncAt = this.time + this.config.antiEntropyInterval
    }
    for (const f of this.flashes) f.ttl -= dt
    this.flashes = this.flashes.filter((f) => f.ttl > 0)
  }

  onEvent(listener: (event: LogEvent) => void): () => void {
    return this.events.on(listener)
  }

  reset(): void {
    this.rng = new Rng(this.config.seed)
    this.time = 0
    this.nextId = 1
    this.ops = new Map()
    this.packets = []
    this.flashes = []
    this.issuedVersion = 0
    this.ackedVersion = 0
    this.nextSyncAt = this.config.antiEntropyInterval
    this.totals = { writes: 0, reads: 0, unavailable: 0, stale: 0 }
    this.okWindow.reset()
    this.failWindow.reset()
    this.readsWindow.reset()
    this.staleWindow.reset()
    this.nodes = Array.from({ length: this.config.nodes }, () => ({ alive: true, version: 0 }))
    this.nextWriteAt = this.writeRate > 0 ? this.rng.exponential(1 / this.writeRate) : Infinity
    this.nextReadAt = this.readRate > 0 ? this.rng.exponential(1 / this.readRate) : Infinity
  }

  dispatch(command: QuorumCommand): void {
    switch (command.type) {
      case 'setWriteQuorum':
        this.writeQuorum = this.validQuorum(command.value)
        this.events.emit(this.time, 'info', m('quorum.log.w', { w: this.writeQuorum, ...this.guarantee() }))
        break
      case 'setReadQuorum':
        this.readQuorum = this.validQuorum(command.value)
        this.events.emit(this.time, 'info', m('quorum.log.r', { r: this.readQuorum, ...this.guarantee() }))
        break
      case 'setMode':
        this.mode = command.mode
        this.events.emit(this.time, 'info', m(command.mode === 'cp' ? 'quorum.log.cp' : 'quorum.log.ap'))
        break
      case 'setWriteRate':
        this.writeRate = this.validRate(command.value)
        this.nextWriteAt = this.writeRate > 0 ? this.time + this.rng.exponential(1 / this.writeRate) : Infinity
        break
      case 'setReadRate':
        this.readRate = this.validRate(command.value)
        this.nextReadAt = this.readRate > 0 ? this.time + this.rng.exponential(1 / this.readRate) : Infinity
        break
      case 'setPartition':
        if (this.partitioned === command.active) return
        this.partitioned = command.active
        this.events.emit(this.time, command.active ? 'error' : 'success', m(command.active ? 'quorum.log.partition' : 'quorum.log.heal'))
        break
      case 'setWriterSide':
        this.writerSide = command.side
        break
      case 'setReaderSide':
        this.readerSide = command.side
        break
      case 'crashNode': {
        const n = this.node(command.nodeId)
        if (!n.alive) return
        n.alive = false
        this.events.emit(this.time, 'error', m('quorum.log.crash', { node: command.nodeId + 1 }))
        break
      }
      case 'reviveNode': {
        const n = this.node(command.nodeId)
        if (n.alive) return
        n.alive = true
        this.events.emit(this.time, 'success', m('quorum.log.revive', { node: command.nodeId + 1 }))
        break
      }
    }
  }

  getSnapshot(): QuorumSnapshot {
    const nodes: QuorumNodeSnapshot[] = this.nodes.map((n, id) => ({ id, side: this.sideOf(id), alive: n.alive, version: n.version }))
    const packets: QuorumPacketSnapshot[] = this.packets
      .filter((p) => !p.gone)
      .map((p) => ({ id: p.id, kind: p.kind, to: p.to, progress: p.progress, from: p.from }))
    return {
      time: this.time,
      nodes,
      packets,
      mode: this.mode,
      writeQuorum: this.writeQuorum,
      readQuorum: this.readQuorum,
      writeRate: this.writeRate,
      readRate: this.readRate,
      partitioned: this.partitioned,
      writerSide: this.writerSide,
      readerSide: this.readerSide,
      strong: this.readQuorum + this.writeQuorum > this.nodes.length,
      ackedVersion: this.ackedVersion,
      flashes: this.flashes.map((f) => ({ id: f.id, kind: f.kind, outcome: f.outcome, life: Math.max(f.ttl / FLASH_TIME, 0) })),
      totals: { ...this.totals },
    }
  }

  getMetrics(): Metric[] {
    const ok = this.okWindow.count(this.time)
    const fail = this.failWindow.count(this.time)
    const reads = this.readsWindow.count(this.time)
    const stale = this.staleWindow.count(this.time)
    return [
      { key: 'availability', label: m('metric.quorum.availability'), value: ok + fail === 0 ? 100 : (ok / (ok + fail)) * 100, unit: m('unit.percent') },
      { key: 'stale', label: m('metric.quorum.stale'), value: reads === 0 ? 0 : (stale / reads) * 100, unit: m('unit.percent') },
      { key: 'unavailable', label: m('metric.quorum.unavailable'), value: this.totals.unavailable },
      { key: 'staleTotal', label: m('metric.quorum.staleTotal'), value: this.totals.stale },
      { key: 'acked', label: m('metric.quorum.acked'), value: this.ackedVersion },
    ]
  }

  // ── iç işleyiş ────────────────────────────────────────────────────

  private validQuorum(v: number): number {
    if (!Number.isInteger(v) || v < 1 || v > this.config.nodes) throw new RangeError(`Geçersiz quorum: ${v}`)
    return v
  }
  private validRate(v: number): number {
    if (!Number.isFinite(v) || v < 0) throw new RangeError(`Geçersiz hız: ${v}`)
    return Math.min(v, MAX_RATE)
  }
  private node(id: number): Node {
    const n = this.nodes[id]
    if (!n) throw new RangeError(`Geçersiz düğüm: ${id}`)
    return n
  }
  private sideOf(id: number): Side {
    return id < SIDE_A_COUNT ? 'A' : 'B'
  }
  private guarantee(): { strong: string } {
    return { strong: this.readQuorum + this.writeQuorum > this.nodes.length ? '✓' : '✗' }
  }

  private reachable(side: Side): number[] {
    return this.nodes.flatMap((n, id) => (n.alive && (!this.partitioned || this.sideOf(id) === side) ? [id] : []))
  }

  private flash(kind: QuorumPacketKind, outcome: OpFlash['outcome']): void {
    this.flashes.push({ id: this.nextId++, kind, outcome, life: 1, ttl: FLASH_TIME })
    if (this.flashes.length > MAX_FLASHES) this.flashes.shift()
  }

  private startWrite(): void {
    this.totals.writes++
    const reachable = this.reachable(this.writerSide)
    const needed = this.mode === 'cp' ? this.writeQuorum : 1
    if (reachable.length < needed) return this.unavailable('write')
    this.launch('write', 'writer', reachable, needed, ++this.issuedVersion)
  }

  private startRead(): void {
    this.totals.reads++
    const reachable = this.reachable(this.readerSide)
    const needed = this.mode === 'cp' ? this.readQuorum : Math.min(this.readQuorum, reachable.length)
    if (reachable.length < Math.max(needed, 1)) return this.unavailable('read')
    // Okuma: R rastgele erişilebilir düğümden yanıt bekler.
    const targets: number[] = []
    const pool = [...reachable]
    while (targets.length < needed && pool.length > 0) targets.push(pool.splice(this.rng.int(0, pool.length - 1), 1)[0])
    this.launch('read', 'reader', targets, needed, 0)
  }

  private unavailable(kind: QuorumPacketKind): void {
    this.totals.unavailable++
    this.failWindow.record(this.time)
    this.flash(kind, 'unavailable')
  }

  private launch(kind: QuorumPacketKind, from: 'writer' | 'reader', targets: number[], needed: number, version: number): void {
    const op: Op = { id: this.nextId++, kind, version, needed, total: targets.length, arrived: 0, best: 0, ackedAtStart: this.ackedVersion, done: false }
    this.ops.set(op.id, op)
    for (const to of targets) {
      this.packets.push({ id: this.nextId++, opId: op.id, kind, to, from, progress: 0, gone: false })
    }
  }

  private advancePackets(dt: number): void {
    for (const p of this.packets) {
      p.progress += dt / this.config.travelTime
      if (p.progress >= 1) {
        p.gone = true
        this.arrive(p)
      }
    }
    this.packets = this.packets.filter((p) => !p.gone)
  }

  private arrive(p: Packet): void {
    const op = this.ops.get(p.opId)
    const node = this.nodes[p.to]
    if (!op) return
    // Düğüm yolda çöktüyse mesaj boşa gider.
    if (node.alive) {
      op.arrived++
      if (op.kind === 'write') node.version = Math.max(node.version, op.version)
      else op.best = Math.max(op.best, node.version)
    }
    if (op.done || op.arrived < op.needed) {
      this.checkLost(op, p)
      return
    }
    op.done = true
    if (op.kind === 'write') {
      this.ackedVersion = Math.max(this.ackedVersion, op.version)
      this.okWindow.record(this.time)
      this.flash('write', 'ok')
    } else {
      const stale = op.best < op.ackedAtStart
      this.okWindow.record(this.time)
      this.readsWindow.record(this.time)
      if (stale) {
        this.totals.stale++
        this.staleWindow.record(this.time)
        this.events.emit(this.time, 'warning', m('quorum.log.stale', { got: op.best, expected: op.ackedAtStart }))
      }
      this.flash('read', stale ? 'stale' : 'ok')
    }
    this.ops.delete(op.id)
  }

  /** Yeterli yanıt gelemeyecekse (hedeflerden çökenler) işlem başarısızdır. */
  private checkLost(op: Op, p: Packet): void {
    const remaining = this.packets.filter((x) => x.opId === op.id && !x.gone && x !== p).length
    if (!op.done && op.arrived + remaining < op.needed) {
      op.done = true
      this.ops.delete(op.id)
      this.unavailable(op.kind)
    }
  }

  /** Bölünme yokken canlı düğümler en yüksek sürümde birleşir (anti-entropy / read repair). */
  private antiEntropy(): void {
    const groups: number[][] = this.partitioned
      ? [this.reachable('A'), this.reachable('B')]
      : [this.nodes.flatMap((n, id) => (n.alive ? [id] : []))]
    let changed = false
    for (const group of groups) {
      const max = Math.max(0, ...group.map((id) => this.nodes[id].version))
      for (const id of group) {
        if (this.nodes[id].version < max) {
          this.nodes[id].version = max
          changed = true
        }
      }
    }
    // Bölünme boyunca iki tarafın sürümleri ayrışabilir; iyileşince bu eşitlemeyle yakınsarlar.
    if (changed && !this.partitioned) this.events.emit(this.time, 'info', m('quorum.log.sync'))
  }
}
