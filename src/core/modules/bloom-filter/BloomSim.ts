import { Rng } from '@/core/engine/Rng'
import { SimEvents } from '@/core/engine/SimEvents'
import { RateWindow } from '@/core/engine/stats'
import type { Simulation } from '@/core/engine/Simulation'
import type { LogEvent, Metric } from '@/core/engine/types'
import { m } from '@/i18n/messages'
import { MAX_BATCH, MAX_BITS, MAX_HASHES, MAX_RATE, MIN_BITS } from './config'
import { bloomIndices } from './hash'
import type { BloomCommand, BloomConfig, BloomOutcome, BloomSnapshot } from './types'

const FLASH_TIME = 1.2
const MAX_FLASHES = 6
/** Yanlış pozitif oranı bu değeri aşınca (bir kez) uyarı verilir. */
const FP_WARN = 0.1
const MIN_QUERIES_FOR_WARN = 20

interface Flash {
  id: number
  outcome: BloomOutcome
  indices: number[]
  ttl: number
}

export class BloomSim implements Simulation<BloomSnapshot, BloomCommand> {
  private readonly config: BloomConfig
  private readonly events = new SimEvents()

  // Kullanıcı ayarları: reset() korur.
  private bitCount: number
  private hashes: number
  private insertRate: number
  private queryRate: number

  private rng = new Rng(0)
  private time = 0
  private bits: boolean[] = []
  private inserted = 0
  private nextGhost = 1
  private nextFlashId = 1
  private nextInsertAt = Infinity
  private nextQueryAt = Infinity
  private flashes: Flash[] = []
  private counts = { total: 0, negative: 0, truePositive: 0, falsePositive: 0 }
  private warned = false
  private readonly insertWindow = new RateWindow(2)

  constructor(config: BloomConfig) {
    this.config = config
    this.bitCount = this.validBits(config.bits)
    this.hashes = this.validHashes(config.hashes)
    this.insertRate = this.validRate(config.insertRate)
    this.queryRate = this.validRate(config.queryRate)
    this.reset()
  }

  tick(dt: number): void {
    this.time += dt
    while (this.nextInsertAt <= this.time) {
      this.insert()
      this.nextInsertAt += this.rng.exponential(1 / this.insertRate)
    }
    while (this.nextQueryAt <= this.time) {
      this.query()
      this.nextQueryAt += this.rng.exponential(1 / this.queryRate)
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
    this.bits = new Array<boolean>(this.bitCount).fill(false)
    this.inserted = 0
    this.nextGhost = 1
    this.nextFlashId = 1
    this.flashes = []
    this.counts = { total: 0, negative: 0, truePositive: 0, falsePositive: 0 }
    this.warned = false
    this.insertWindow.reset()
    this.nextInsertAt = this.scheduleFrom(this.insertRate)
    this.nextQueryAt = this.scheduleFrom(this.queryRate)
  }

  dispatch(command: BloomCommand): void {
    switch (command.type) {
      case 'setBits':
        this.bitCount = this.validBits(command.value)
        this.reset()
        this.events.emit(this.time, 'info', m('bloom.log.bits', { bits: this.bitCount }))
        break
      case 'setHashes':
        this.hashes = this.validHashes(command.value)
        this.reset()
        this.events.emit(this.time, 'info', m('bloom.log.hashes', { hashes: this.hashes }))
        break
      case 'setInsertRate':
        this.insertRate = this.validRate(command.value)
        this.nextInsertAt = this.scheduleFrom(this.insertRate)
        this.events.emit(this.time, 'info', m('bloom.log.insertRate', { rate: this.insertRate }))
        break
      case 'setQueryRate':
        this.queryRate = this.validRate(command.value)
        this.nextQueryAt = this.scheduleFrom(this.queryRate)
        this.events.emit(this.time, 'info', m('bloom.log.queryRate', { rate: this.queryRate }))
        break
      case 'insertBatch': {
        if (!Number.isInteger(command.count) || command.count < 1) {
          throw new RangeError(`Geçersiz eleman sayısı: ${command.count}`)
        }
        const count = Math.min(command.count, MAX_BATCH)
        for (let i = 0; i < count; i++) this.insert(false)
        this.events.emit(this.time, 'warning', m('bloom.log.batch', { count }))
        break
      }
    }
  }

  getSnapshot(): BloomSnapshot {
    const setBits = this.bits.filter(Boolean).length
    const k = this.hashes
    const n = this.inserted
    const nonMember = this.counts.negative + this.counts.falsePositive
    return {
      time: this.time,
      bits: [...this.bits],
      hashes: k,
      insertRate: this.insertRate,
      queryRate: this.queryRate,
      inserted: n,
      setBits,
      fillRatio: setBits / this.bitCount,
      theoreticalFpRate: Math.pow(1 - Math.exp((-k * n) / this.bitCount), k),
      observedFpRate: nonMember === 0 ? 0 : this.counts.falsePositive / nonMember,
      optimalHashes: n === 0 ? null : (this.bitCount / n) * Math.LN2,
      queries: { ...this.counts },
      flashes: this.flashes.map((f) => ({
        id: f.id,
        outcome: f.outcome,
        indices: f.indices,
        life: Math.max(f.ttl / FLASH_TIME, 0),
      })),
    }
  }

  getMetrics(): Metric[] {
    const s = this.getSnapshot()
    return [
      { key: 'inserted', label: m('metric.bloom.inserted'), value: s.inserted },
      { key: 'fill', label: m('metric.bloom.fill'), value: s.fillRatio * 100, unit: m('unit.percent') },
      { key: 'theoretical', label: m('metric.bloom.theoretical'), value: s.theoreticalFpRate * 100, unit: m('unit.percent') },
      { key: 'observed', label: m('metric.bloom.observed'), value: s.observedFpRate * 100, unit: m('unit.percent') },
      { key: 'falsePositives', label: m('metric.bloom.falsePositives'), value: this.counts.falsePositive },
    ]
  }

  // ── iç işleyiş ────────────────────────────────────────────────────

  private validBits(v: number): number {
    if (!Number.isInteger(v) || v < MIN_BITS || v > MAX_BITS) throw new RangeError(`Geçersiz bit sayısı: ${v}`)
    return v
  }
  private validHashes(v: number): number {
    if (!Number.isInteger(v) || v < 1 || v > MAX_HASHES) throw new RangeError(`Geçersiz hash sayısı: ${v}`)
    return v
  }
  private validRate(v: number): number {
    if (!Number.isFinite(v) || v < 0) throw new RangeError(`Geçersiz hız: ${v}`)
    return Math.min(v, MAX_RATE)
  }

  private scheduleFrom(rate: number): number {
    return rate > 0 ? this.time + this.rng.exponential(1 / rate) : Infinity
  }

  private addFlash(outcome: BloomOutcome, indices: number[]): void {
    this.flashes.push({ id: this.nextFlashId++, outcome, indices, ttl: FLASH_TIME })
    if (this.flashes.length > MAX_FLASHES) this.flashes.shift()
  }

  private insert(flash = true): void {
    const indices = bloomIndices(`item-${this.inserted}`, this.hashes, this.bitCount)
    for (const i of indices) this.bits[i] = true
    this.inserted++
    this.insertWindow.record(this.time)
    if (flash) this.addFlash('inserted', indices)
  }

  private query(): void {
    const isMember = this.inserted > 0 && this.rng.chance(this.config.memberQueryShare)
    const item = isMember ? `item-${this.rng.int(0, this.inserted - 1)}` : `ghost-${this.nextGhost++}`
    const indices = bloomIndices(item, this.hashes, this.bitCount)
    const allSet = indices.every((i) => this.bits[i])
    let outcome: BloomOutcome
    this.counts.total++
    if (isMember) {
      outcome = 'true-positive'
      this.counts.truePositive++
    } else if (allSet) {
      outcome = 'false-positive'
      this.counts.falsePositive++
      this.events.emit(this.time, 'warning', m('bloom.log.falsePositive', { item }))
    } else {
      outcome = 'negative'
      this.counts.negative++
    }
    this.addFlash(outcome, indices)

    const nonMember = this.counts.negative + this.counts.falsePositive
    if (!this.warned && nonMember >= MIN_QUERIES_FOR_WARN && this.counts.falsePositive / nonMember > FP_WARN) {
      this.warned = true
      this.events.emit(this.time, 'error', m('bloom.log.saturated', { pct: Math.round((this.bits.filter(Boolean).length / this.bitCount) * 100) }))
    }
  }
}
