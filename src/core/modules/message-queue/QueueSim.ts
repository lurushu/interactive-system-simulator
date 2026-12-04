import { Rng } from '@/core/engine/Rng'
import { SimEvents } from '@/core/engine/SimEvents'
import { RateWindow } from '@/core/engine/stats'
import type { Simulation } from '@/core/engine/Simulation'
import type { LogEvent, Metric } from '@/core/engine/types'
import { m } from '@/i18n/messages'
import { MAX_CONSUMERS, MAX_PARTITIONS, MAX_RATE } from './config'
import type {
  ConsumerSnapshot,
  PartitionSnapshot,
  QueueCommand,
  QueueConfig,
  QueuePacketSnapshot,
  QueueSnapshot,
} from './types'

const REJECT_DISPLAY = 0.4
const CONSUME_DISPLAY_TIME = 0.35
const RATE_WINDOW = 2
/** Doluluk bu orana ulaşınca (bir kez) geri basınç uyarısı verilir. */
const FULL_WARN_RATIO = 0.9

interface Packet {
  id: number
  leg: 'toPartition' | 'toConsumer'
  partition: number
  consumer: number | null
  progress: number
  rejected: boolean
  ttl: number
  done: boolean
}

interface Partition {
  depth: number
  owner: number | null
  consumed: number
  warned: boolean
}

interface Consumer {
  alive: boolean
  credit: number
  processed: number
}

export class QueueSim implements Simulation<QueueSnapshot, QueueCommand> {
  private readonly config: QueueConfig
  private readonly events = new SimEvents()

  private partitionCount: number
  private consumerCount: number
  private producerRate: number
  private consumerRate: number
  private skew: number

  private rng = new Rng(0)
  private time = 0
  private nextArrivalAt = Infinity
  private nextPacketId = 1
  private packets: Packet[] = []
  private partitions: Partition[] = []
  private consumers: Consumer[] = []
  private rebalanceRemaining = 0
  private produced = 0
  private consumed = 0
  private rejected = 0
  private readonly producedWindow = new RateWindow(RATE_WINDOW)
  private readonly consumedWindow = new RateWindow(RATE_WINDOW)

  constructor(config: QueueConfig) {
    this.config = config
    this.partitionCount = this.validCount(config.partitions, MAX_PARTITIONS)
    this.consumerCount = this.validCount(config.consumers, MAX_CONSUMERS)
    this.producerRate = this.validRate(config.producerRate)
    this.consumerRate = this.validRate(config.consumerRate)
    this.skew = this.validShare(config.skew)
    this.reset()
  }

  tick(dt: number): void {
    this.time += dt
    while (this.nextArrivalAt <= this.time) {
      this.spawn()
      this.nextArrivalAt += this.rng.exponential(1 / this.producerRate)
    }

    if (this.rebalanceRemaining > 0) {
      this.rebalanceRemaining -= dt
      if (this.rebalanceRemaining <= 0) {
        this.rebalanceRemaining = 0
        this.assignPartitions()
        this.events.emit(this.time, 'success', m('mq.log.rebalanced', { consumers: this.activeConsumers().length }))
      }
    } else {
      this.consume(dt)
    }

    this.advancePackets(dt)
    this.packets = this.packets.filter((p) => !p.done && (!p.rejected || p.ttl > 0))
  }

  onEvent(listener: (event: LogEvent) => void): () => void {
    return this.events.on(listener)
  }

  reset(): void {
    this.rng = new Rng(this.config.seed)
    this.time = 0
    this.nextPacketId = 1
    this.packets = []
    this.rebalanceRemaining = 0
    this.produced = this.consumed = this.rejected = 0
    this.producedWindow.reset()
    this.consumedWindow.reset()
    this.partitions = Array.from({ length: this.partitionCount }, () => ({ depth: 0, owner: null, consumed: 0, warned: false }))
    this.consumers = Array.from({ length: this.consumerCount }, () => ({ alive: true, credit: 0, processed: 0 }))
    this.assignPartitions()
    this.nextArrivalAt = this.producerRate > 0 ? this.rng.exponential(1 / this.producerRate) : Infinity
  }

  dispatch(command: QueueCommand): void {
    switch (command.type) {
      case 'setProducerRate':
        this.producerRate = this.validRate(command.value)
        this.nextArrivalAt = this.producerRate > 0 ? this.time + this.rng.exponential(1 / this.producerRate) : Infinity
        this.events.emit(this.time, 'info', m('mq.log.producerRate', { rate: this.producerRate }))
        break
      case 'setConsumerRate':
        this.consumerRate = this.validRate(command.value)
        this.events.emit(this.time, 'info', m('mq.log.consumerRate', { rate: this.consumerRate }))
        break
      case 'setSkew':
        this.skew = this.validShare(command.value)
        this.events.emit(this.time, this.skew >= 0.5 ? 'warning' : 'info', m('mq.log.skew', { pct: Math.round(this.skew * 100) }))
        break
      case 'setPartitions':
        this.partitionCount = this.validCount(command.value, MAX_PARTITIONS)
        this.reset()
        this.events.emit(this.time, 'info', m('mq.log.partitions', { count: this.partitionCount }))
        break
      case 'setConsumers':
        this.consumerCount = this.validCount(command.value, MAX_CONSUMERS)
        this.reset()
        this.events.emit(this.time, 'info', m('mq.log.consumers', { count: this.consumerCount }))
        break
      case 'crashConsumer': {
        const c = this.consumer(command.consumerId)
        if (!c.alive) return
        c.alive = false
        this.events.emit(this.time, 'error', m('mq.log.crash', { consumer: command.consumerId + 1 }))
        this.startRebalance()
        break
      }
      case 'reviveConsumer': {
        const c = this.consumer(command.consumerId)
        if (c.alive) return
        c.alive = true
        this.events.emit(this.time, 'success', m('mq.log.revive', { consumer: command.consumerId + 1 }))
        this.startRebalance()
        break
      }
    }
  }

  getSnapshot(): QueueSnapshot {
    const partitions: PartitionSnapshot[] = this.partitions.map((p, id) => ({
      id,
      depth: p.depth,
      capacity: this.config.capacity,
      owner: p.owner,
      consumed: p.consumed,
    }))
    const consumers: ConsumerSnapshot[] = this.consumers.map((c, id) => {
      const owned = this.partitions.flatMap((p, pid) => (p.owner === id ? [pid] : []))
      return {
        id,
        state: !c.alive ? 'down' : owned.length > 0 ? 'active' : 'idle',
        partitions: owned,
        processed: c.processed,
      }
    })
    const packets: QueuePacketSnapshot[] = this.packets.map((p) => ({
      id: p.id,
      leg: p.leg,
      partition: p.partition,
      consumer: p.consumer,
      progress: p.progress,
      rejected: p.rejected,
    }))
    return {
      time: this.time,
      producerRate: this.producerRate,
      consumerRate: this.consumerRate,
      skew: this.skew,
      partitions,
      consumers,
      packets,
      rebalanceRemaining: this.rebalanceRemaining,
      totals: { produced: this.produced, consumed: this.consumed, rejected: this.rejected },
      totalLag: this.partitions.reduce((sum, p) => sum + p.depth, 0),
    }
  }

  getMetrics(): Metric[] {
    return [
      { key: 'produced', label: m('metric.mq.produced'), value: this.producedWindow.rate(this.time), unit: m('unit.rps') },
      { key: 'consumed', label: m('metric.mq.consumed'), value: this.consumedWindow.rate(this.time), unit: m('unit.rps') },
      { key: 'lag', label: m('metric.mq.lag'), value: this.partitions.reduce((s, p) => s + p.depth, 0) },
      { key: 'maxLag', label: m('metric.mq.maxLag'), value: Math.max(0, ...this.partitions.map((p) => p.depth)) },
      { key: 'rejected', label: m('metric.mq.rejected'), value: this.rejected },
    ]
  }

  // ── iç işleyiş ────────────────────────────────────────────────────

  private validCount(v: number, max: number): number {
    if (!Number.isInteger(v) || v < 1 || v > max) throw new RangeError(`Geçersiz sayı: ${v}`)
    return v
  }
  private validRate(v: number): number {
    if (!Number.isFinite(v) || v < 0) throw new RangeError(`Geçersiz hız: ${v}`)
    return Math.min(v, MAX_RATE)
  }
  private validShare(v: number): number {
    if (!Number.isFinite(v) || v < 0 || v > 1) throw new RangeError(`Geçersiz oran: ${v}`)
    return v
  }
  private consumer(id: number): Consumer {
    const c = this.consumers[id]
    if (!c) throw new RangeError(`Geçersiz tüketici: ${id}`)
    return c
  }
  private activeConsumers(): number[] {
    return this.consumers.flatMap((c, id) => (c.alive ? [id] : []))
  }

  /** Grup üyeliği değişti: sahiplik düşer, kısa bir duraklamadan sonra yeniden dağıtılır. */
  private startRebalance(): void {
    for (const p of this.partitions) p.owner = null
    this.rebalanceRemaining = this.config.rebalanceTime
    this.events.emit(this.time, 'warning', m('mq.log.rebalancing'))
  }

  /** Round-robin: partition i → i. canlı tüketici (mod). */
  private assignPartitions(): void {
    const active = this.activeConsumers()
    this.partitions.forEach((p, i) => {
      p.owner = active.length > 0 ? active[i % active.length] : null
    })
  }

  private spawn(): void {
    const partition =
      this.partitionCount > 1 && this.rng.chance(this.skew) ? 0 : this.rng.int(0, this.partitionCount - 1)
    this.packets.push({ id: this.nextPacketId++, leg: 'toPartition', partition, consumer: null, progress: 0, rejected: false, ttl: 0, done: false })
    this.produced++
    this.producedWindow.record(this.time)
  }

  private advancePackets(dt: number): void {
    for (const p of this.packets) {
      if (p.rejected) {
        p.ttl -= dt
        continue
      }
      p.progress += dt / (p.leg === 'toPartition' ? this.config.travelTime : CONSUME_DISPLAY_TIME)
      if (p.progress < 1) continue
      if (p.leg === 'toConsumer') {
        p.done = true
        continue
      }
      const part = this.partitions[p.partition]
      if (part.depth >= this.config.capacity) {
        p.rejected = true
        p.ttl = REJECT_DISPLAY
        this.rejected++
        if (!part.warned) {
          part.warned = true
          this.events.emit(this.time, 'error', m('mq.log.backpressure', { partition: p.partition }))
        }
      } else {
        part.depth++
        p.done = true
        if (part.warned && part.depth < this.config.capacity * FULL_WARN_RATIO * 0.5) part.warned = false
      }
    }
  }

  /** Her tüketici, sahibi olduğu partition'lardan sırayla, kendi hızında mesaj işler. */
  private consume(dt: number): void {
    this.consumers.forEach((c, id) => {
      if (!c.alive) return
      const owned = this.partitions.flatMap((p, pid) => (p.owner === id ? [pid] : []))
      if (owned.length === 0) {
        c.credit = 0
        return
      }
      c.credit += this.consumerRate * dt
      while (c.credit >= 1) {
        // En dolu sahip olunan partition'dan oku: boşalmayı hızlandırır, sırayı sade tutar.
        const pid = owned.reduce((best, cur) => (this.partitions[cur].depth > this.partitions[best].depth ? cur : best))
        const part = this.partitions[pid]
        if (part.depth === 0) {
          c.credit = Math.min(c.credit, 1)
          break
        }
        c.credit -= 1
        part.depth--
        part.consumed++
        c.processed++
        this.consumed++
        this.consumedWindow.record(this.time)
        this.packets.push({ id: this.nextPacketId++, leg: 'toConsumer', partition: pid, consumer: id, progress: 0, rejected: false, ttl: 0, done: false })
      }
    })
  }
}
