import { Rng } from '@/core/engine/Rng'
import { SimEvents } from '@/core/engine/SimEvents'
import { RateWindow } from '@/core/engine/stats'
import type { Simulation } from '@/core/engine/Simulation'
import type { LogEvent, Metric } from '@/core/engine/types'
import { m } from '@/i18n/messages'
import { BLOOM_FALSE_POSITIVE, LEVEL_COUNT, MAX_MEMTABLE, MAX_RATE, MIN_COMPACTION_TIME, MIN_MEMTABLE, MISS_READ_SHARE } from './config'
import type { CompactionStrategy, LevelSnapshot, LsmCommand, LsmConfig, LsmSnapshot } from './types'

const RATE_WINDOW = 4

interface Table {
  id: number
  keys: Set<number>
}

interface Job {
  from: number
  to: number
  inputs: Table[]
  /** Çıktıya yazılacak anahtar sayısı (girdilerin birleşimi). */
  output: Set<number>
  cost: number
  duration: number
  elapsed: number
}

export class LsmSim implements Simulation<LsmSnapshot, LsmCommand> {
  private readonly config: LsmConfig
  private readonly events = new SimEvents()

  private strategy: CompactionStrategy
  private writeRate: number
  private readRate: number
  private compactionRate: number
  private bloomFilters: boolean
  private memtableSize: number

  private rng = new Rng(0)
  private time = 0
  private nextWriteAt = Infinity
  private nextReadAt = Infinity
  private nextTableId = 1
  private memtable = new Set<number>()
  /** levels[i]: tablolar, eskiden yeniye. */
  private levels: Table[][] = []
  private job: Job | null = null
  private written = new Set<number>()
  private stalled = false
  private totals = { userWrites: 0, diskWrites: 0, reads: 0, probes: 0, stalls: 0, compactions: 0 }
  private readonly probeWindow = new RateWindow(RATE_WINDOW)
  private readonly readWindow = new RateWindow(RATE_WINDOW)
  private readonly writeWindow = new RateWindow(RATE_WINDOW)

  constructor(config: LsmConfig) {
    this.config = config
    this.strategy = config.strategy
    this.writeRate = this.validRate(config.writeRate)
    this.readRate = this.validRate(config.readRate)
    this.compactionRate = this.validPositive(config.compactionRate)
    this.bloomFilters = config.bloomFilters
    this.memtableSize = this.validMemtable(config.memtableSize)
    this.reset()
  }

  tick(dt: number): void {
    this.time += dt
    while (this.nextWriteAt <= this.time) {
      this.write()
      this.nextWriteAt += this.rng.exponential(1 / this.writeRate)
    }
    while (this.nextReadAt <= this.time) {
      this.read()
      this.nextReadAt += this.rng.exponential(1 / this.readRate)
    }
    this.tryFlush()
    this.advanceJob(dt)
    if (!this.job) this.startCompaction()
  }

  onEvent(listener: (event: LogEvent) => void): () => void {
    return this.events.on(listener)
  }

  reset(): void {
    this.rng = new Rng(this.config.seed)
    this.time = 0
    this.nextTableId = 1
    this.memtable = new Set()
    this.levels = Array.from({ length: LEVEL_COUNT }, () => [])
    this.job = null
    this.written = new Set()
    this.stalled = false
    this.totals = { userWrites: 0, diskWrites: 0, reads: 0, probes: 0, stalls: 0, compactions: 0 }
    this.probeWindow.reset()
    this.readWindow.reset()
    this.writeWindow.reset()
    this.nextWriteAt = this.writeRate > 0 ? this.rng.exponential(1 / this.writeRate) : Infinity
    this.nextReadAt = this.readRate > 0 ? this.rng.exponential(1 / this.readRate) : Infinity
  }

  dispatch(command: LsmCommand): void {
    switch (command.type) {
      case 'setStrategy':
        if (command.strategy === this.strategy) return
        this.strategy = command.strategy
        this.reset()
        this.events.emit(this.time, 'info', m('lsm.log.strategy', { name: command.strategy }))
        break
      case 'setWriteRate':
        this.writeRate = this.validRate(command.value)
        this.nextWriteAt = this.writeRate > 0 ? this.time + this.rng.exponential(1 / this.writeRate) : Infinity
        this.events.emit(this.time, 'info', m('lsm.log.writeRate', { rate: this.writeRate }))
        break
      case 'setReadRate':
        this.readRate = this.validRate(command.value)
        this.nextReadAt = this.readRate > 0 ? this.time + this.rng.exponential(1 / this.readRate) : Infinity
        this.events.emit(this.time, 'info', m('lsm.log.readRate', { rate: this.readRate }))
        break
      case 'setCompactionRate':
        this.compactionRate = this.validPositive(command.value)
        this.events.emit(this.time, 'info', m('lsm.log.compactionRate', { rate: this.compactionRate }))
        break
      case 'setBloomFilters':
        this.bloomFilters = command.enabled
        this.events.emit(this.time, 'info', m(command.enabled ? 'lsm.log.bloomOn' : 'lsm.log.bloomOff'))
        break
      case 'setMemtableSize':
        this.memtableSize = this.validMemtable(command.value)
        this.reset()
        this.events.emit(this.time, 'info', m('lsm.log.memtable', { size: this.memtableSize }))
        break
    }
  }

  getSnapshot(): LsmSnapshot {
    const compacting = new Set(this.job?.inputs.map((t) => t.id))
    const levels: LevelSnapshot[] = this.levels.map((tables, level) => ({
      level,
      tables: tables.map((t) => ({ id: t.id, size: t.keys.size, compacting: compacting.has(t.id) })),
      capacity: this.strategy === 'leveled' && level > 0 ? this.levelCapacity(level) : null,
    }))
    const stored = this.levels.flat().reduce((sum, t) => sum + t.keys.size, 0) + this.memtable.size
    return {
      time: this.time,
      strategy: this.strategy,
      writeRate: this.writeRate,
      readRate: this.readRate,
      compactionRate: this.compactionRate,
      bloomFilters: this.bloomFilters,
      memtable: { size: this.memtable.size, capacity: this.memtableSize },
      levels,
      compaction: this.job
        ? { from: this.job.from, to: this.job.to, progress: Math.min(this.job.elapsed / this.job.duration, 1), entries: this.job.cost }
        : null,
      stalled: this.stalled,
      stallLimit: this.config.stallLimit,
      totals: { ...this.totals },
      spaceAmplification: this.written.size === 0 ? 1 : stored / this.written.size,
    }
  }

  getMetrics(): Metric[] {
    const reads = this.readWindow.count(this.time)
    return [
      { key: 'writeAmp', label: m('metric.lsm.writeAmp'), value: this.totals.userWrites === 0 ? 0 : this.totals.diskWrites / this.totals.userWrites },
      { key: 'readAmp', label: m('metric.lsm.readAmp'), value: reads === 0 ? 0 : this.probeWindow.count(this.time) / reads },
      { key: 'spaceAmp', label: m('metric.lsm.spaceAmp'), value: this.getSnapshot().spaceAmplification },
      { key: 'l0', label: m('metric.lsm.l0'), value: this.levels[0].length },
      { key: 'stalls', label: m('metric.lsm.stalls'), value: this.totals.stalls },
      { key: 'writes', label: m('metric.lsm.writes'), value: this.writeWindow.rate(this.time), unit: m('unit.rps') },
    ]
  }

  // ── iç işleyiş ────────────────────────────────────────────────────

  private validRate(v: number): number {
    if (!Number.isFinite(v) || v < 0) throw new RangeError(`Geçersiz hız: ${v}`)
    return Math.min(v, MAX_RATE)
  }
  private validPositive(v: number): number {
    if (!Number.isFinite(v) || v <= 0) throw new RangeError(`Geçersiz hız: ${v}`)
    return v
  }
  private validMemtable(v: number): number {
    if (!Number.isInteger(v) || v < MIN_MEMTABLE || v > MAX_MEMTABLE) throw new RangeError(`Geçersiz memtable boyutu: ${v}`)
    return v
  }

  /** Leveled: L1 = memtable·fanout, sonrakiler sizeRatio katı. */
  private levelCapacity(level: number): number {
    return this.memtableSize * this.config.fanout * Math.pow(this.config.sizeRatio, level - 1)
  }

  private write(): void {
    if (this.memtable.size >= this.memtableSize && !this.canFlush()) {
      // Memtable dolu, diske yazılamıyor: yazma reddedilir (write stall).
      this.totals.stalls++
      if (!this.stalled) {
        this.stalled = true
        this.events.emit(this.time, 'error', m('lsm.log.stallStart', { l0: this.levels[0].length }))
      }
      return
    }
    const key = this.rng.int(0, this.config.keySpace - 1)
    this.memtable.add(key)
    this.written.add(key)
    this.totals.userWrites++
    this.writeWindow.record(this.time)
    if (this.memtable.size >= this.memtableSize) this.tryFlush()
  }

  private canFlush(): boolean {
    return this.levels[0].length < this.config.stallLimit
  }

  private tryFlush(): void {
    if (this.memtable.size < this.memtableSize || !this.canFlush()) return
    const table: Table = { id: this.nextTableId++, keys: this.memtable }
    this.levels[0].push(table)
    this.totals.diskWrites += table.keys.size
    this.memtable = new Set()
    this.events.emit(this.time, 'info', m('lsm.log.flush', { id: table.id, size: table.keys.size }))
    if (this.stalled) {
      this.stalled = false
      this.events.emit(this.time, 'success', m('lsm.log.stallEnd'))
    }
  }

  private read(): void {
    this.totals.reads++
    this.readWindow.record(this.time)
    const wantMiss = this.written.size === 0 || this.rng.chance(MISS_READ_SHARE)
    const key = wantMiss ? this.config.keySpace + this.rng.int(0, 1000) : this.rng.pick([...this.written])
    if (this.memtable.has(key)) return
    // Yeniden eskiye: L0 (en yeni tablo önce), sonra daha derin seviyeler.
    for (const tables of this.levels) {
      for (let i = tables.length - 1; i >= 0; i--) {
        const has = tables[i].keys.has(key)
        const probe = has || !this.bloomFilters || this.rng.chance(BLOOM_FALSE_POSITIVE)
        if (!probe) continue
        this.totals.probes++
        this.probeWindow.record(this.time)
        if (has) return
      }
    }
  }

  // ── compaction ────────────────────────────────────────────────────

  private startCompaction(): void {
    const plan = this.strategy === 'leveled' ? this.planLeveled() : this.planTiered()
    if (!plan) return
    const output = new Set<number>()
    for (const t of plan.inputs) for (const k of t.keys) output.add(k)
    const cost = output.size
    this.job = {
      from: plan.from,
      to: plan.to,
      inputs: plan.inputs,
      output,
      cost,
      duration: Math.max(cost / this.compactionRate, MIN_COMPACTION_TIME),
      elapsed: 0,
    }
    this.events.emit(this.time, 'warning', m('lsm.log.compactStart', { from: plan.from, to: plan.to, tables: plan.inputs.length, entries: cost }))
  }

  private planLeveled(): { from: number; to: number; inputs: Table[] } | null {
    if (this.levels[0].length >= this.config.fanout) {
      return { from: 0, to: 1, inputs: [...this.levels[0], ...this.levels[1]] }
    }
    for (let level = 1; level < LEVEL_COUNT - 1; level++) {
      const size = this.levels[level].reduce((s, t) => s + t.keys.size, 0)
      if (size > this.levelCapacity(level)) {
        return { from: level, to: level + 1, inputs: [...this.levels[level], ...this.levels[level + 1]] }
      }
    }
    return null
  }

  private planTiered(): { from: number; to: number; inputs: Table[] } | null {
    for (let level = 0; level < LEVEL_COUNT; level++) {
      if (this.levels[level].length >= this.config.fanout) {
        return { from: level, to: Math.min(level + 1, LEVEL_COUNT - 1), inputs: [...this.levels[level]] }
      }
    }
    return null
  }

  private advanceJob(dt: number): void {
    const job = this.job
    if (!job) return
    job.elapsed += dt
    if (job.elapsed < job.duration) return

    const ids = new Set(job.inputs.map((t) => t.id))
    for (let level = 0; level < LEVEL_COUNT; level++) this.levels[level] = this.levels[level].filter((t) => !ids.has(t.id))
    const merged: Table = { id: this.nextTableId++, keys: job.output }
    this.levels[job.to].push(merged)
    this.totals.diskWrites += merged.keys.size
    this.totals.compactions++
    const removed = job.inputs.reduce((s, t) => s + t.keys.size, 0) - merged.keys.size
    this.events.emit(this.time, 'success', m('lsm.log.compactEnd', { to: job.to, size: merged.keys.size, removed }))
    this.job = null
  }
}
