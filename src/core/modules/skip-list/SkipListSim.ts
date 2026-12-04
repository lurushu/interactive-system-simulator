import { Rng } from '@/core/engine/Rng'
import { SimEvents } from '@/core/engine/SimEvents'
import type { Simulation } from '@/core/engine/Simulation'
import type { LogEvent, Metric } from '@/core/engine/types'
import { m } from '@/i18n/messages'
import { AUTO_INSERT_LIMIT, KEY_MAX, KEY_MIN, MAX_LEVEL, MAX_NODES, MAX_P, MAX_RATE, MIN_P, OP_DISPLAY_TIME } from './config'
import type { PathStep, SkipListCommand, SkipListConfig, SkipListSnapshot, SkipLastOp, SkipNodeSnapshot, SkipOpKind } from './types'

/** Ortalama karşılaştırma için hareketli ortalama katsayısı. */
const EMA = 0.15

interface FoundResult {
  /** Hedefin (veya hedeften küçük en büyük düğümün) sırası; baş sentinel için -1. */
  predecessor: number
  path: PathStep[]
  comparisons: number
}

export class SkipListSim implements Simulation<SkipListSnapshot, SkipListCommand> {
  private readonly config: SkipListConfig
  private readonly events = new SimEvents()

  private p: number
  private insertRate: number
  private searchRate: number

  private rng = new Rng(0)
  private time = 0
  private nextInsertAt = Infinity
  private nextSearchAt = Infinity
  private nextOpId = 1
  /** Anahtara göre sıralı düğümler. */
  private nodes: SkipNodeSnapshot[] = []
  private lastOp: (Omit<SkipLastOp, 'life'> & { ttl: number }) | null = null
  private avgComparisons = 0
  private totals = { searches: 0, inserts: 0, deletes: 0 }

  constructor(config: SkipListConfig) {
    this.config = config
    this.p = this.validP(config.promoteProbability)
    this.insertRate = this.validRate(config.insertRate)
    this.searchRate = this.validRate(config.searchRate)
    this.reset()
  }

  tick(dt: number): void {
    this.time += dt
    while (this.nextInsertAt <= this.time) {
      if (this.nodes.length < AUTO_INSERT_LIMIT) this.insert(this.freeKey(), false)
      this.nextInsertAt += this.rng.exponential(1 / this.insertRate)
    }
    while (this.nextSearchAt <= this.time) {
      this.search(this.randomSearchKey(), false)
      this.nextSearchAt += this.rng.exponential(1 / this.searchRate)
    }
    if (this.lastOp) {
      this.lastOp.ttl -= dt
      if (this.lastOp.ttl <= 0) this.lastOp = null
    }
  }

  onEvent(listener: (event: LogEvent) => void): () => void {
    return this.events.on(listener)
  }

  reset(): void {
    this.rng = new Rng(this.config.seed)
    this.time = 0
    this.nextOpId = 1
    this.nodes = []
    this.lastOp = null
    this.avgComparisons = 0
    this.totals = { searches: 0, inserts: 0, deletes: 0 }
    for (let i = 0; i < this.config.initialKeys; i++) this.insertSilently(this.freeKey())
    this.nextInsertAt = this.insertRate > 0 ? this.rng.exponential(1 / this.insertRate) : Infinity
    this.nextSearchAt = this.searchRate > 0 ? this.rng.exponential(1 / this.searchRate) : Infinity
  }

  dispatch(command: SkipListCommand): void {
    switch (command.type) {
      case 'insert':
        this.validKey(command.key)
        this.insert(command.key, true)
        break
      case 'delete':
        this.validKey(command.key)
        this.remove(command.key)
        break
      case 'search':
        this.validKey(command.key)
        this.search(command.key, true)
        break
      case 'insertRandom': {
        if (!Number.isInteger(command.count) || command.count < 1) throw new RangeError(`Geçersiz sayı: ${command.count}`)
        const count = Math.min(command.count, MAX_NODES - this.nodes.length)
        for (let i = 0; i < count; i++) this.insertSilently(this.freeKey())
        this.events.emit(this.time, 'info', m('skip.log.random', { count }))
        break
      }
      case 'clear':
        this.nodes = []
        this.lastOp = null
        this.events.emit(this.time, 'info', m('skip.log.clear'))
        break
      case 'setPromoteProbability':
        this.p = this.validP(command.value)
        // Mevcut kuleler yeni olasılıkla yeniden çekilir; aksi halde değişiklik yalnızca yeni eklemelerde görünürdü.
        this.nodes = this.nodes.map((n) => ({ key: n.key, height: this.randomHeight() }))
        this.events.emit(this.time, 'info', m('skip.log.probability', { p: this.p }))
        break
      case 'setInsertRate':
        this.insertRate = this.validRate(command.value)
        this.nextInsertAt = this.insertRate > 0 ? this.time + this.rng.exponential(1 / this.insertRate) : Infinity
        break
      case 'setSearchRate':
        this.searchRate = this.validRate(command.value)
        this.nextSearchAt = this.searchRate > 0 ? this.time + this.rng.exponential(1 / this.searchRate) : Infinity
        break
    }
  }

  getSnapshot(): SkipListSnapshot {
    const n = this.nodes.length
    return {
      time: this.time,
      nodes: this.nodes.map((x) => ({ ...x })),
      maxLevel: MAX_LEVEL,
      promoteProbability: this.p,
      insertRate: this.insertRate,
      searchRate: this.searchRate,
      lastOp: this.lastOp
        ? { id: this.lastOp.id, kind: this.lastOp.kind, key: this.lastOp.key, found: this.lastOp.found, path: this.lastOp.path, comparisons: this.lastOp.comparisons, life: Math.max(this.lastOp.ttl / OP_DISPLAY_TIME, 0) }
        : null,
      avgComparisons: this.avgComparisons,
      expectedComparisons: n < 2 ? 0 : Math.log(n) / Math.log(1 / this.p),
      totalPointers: this.nodes.reduce((s, x) => s + x.height, 0),
      totals: { ...this.totals },
    }
  }

  getMetrics(): Metric[] {
    const s = this.getSnapshot()
    return [
      { key: 'size', label: m('metric.skip.size'), value: s.nodes.length },
      { key: 'avgComparisons', label: m('metric.skip.avg'), value: s.avgComparisons },
      { key: 'expected', label: m('metric.skip.expected'), value: s.expectedComparisons },
      { key: 'height', label: m('metric.skip.height'), value: Math.max(0, ...s.nodes.map((x) => x.height)) },
      { key: 'pointers', label: m('metric.skip.pointers'), value: s.totalPointers },
    ]
  }

  // ── iç işleyiş ────────────────────────────────────────────────────

  private validP(v: number): number {
    if (!Number.isFinite(v) || v < MIN_P || v > MAX_P) throw new RangeError(`Geçersiz olasılık: ${v}`)
    return v
  }
  private validRate(v: number): number {
    if (!Number.isFinite(v) || v < 0) throw new RangeError(`Geçersiz hız: ${v}`)
    return Math.min(v, MAX_RATE)
  }
  private validKey(key: number): void {
    if (!Number.isInteger(key) || key < KEY_MIN || key > KEY_MAX) throw new RangeError(`Geçersiz anahtar: ${key}`)
  }

  private randomHeight(): number {
    let h = 1
    while (h < MAX_LEVEL && this.rng.chance(this.p)) h++
    return h
  }

  private has(key: number): boolean {
    return this.nodes.some((n) => n.key === key)
  }

  private freeKey(): number {
    for (let i = 0; i < 200; i++) {
      const key = this.rng.int(KEY_MIN, KEY_MAX)
      if (!this.has(key)) return key
    }
    return KEY_MAX
  }

  /** Mevcut bir anahtar (%70) ya da olmayan bir anahtar (%30). */
  private randomSearchKey(): number {
    if (this.nodes.length > 0 && this.rng.chance(0.7)) return this.rng.pick(this.nodes).key
    return this.freeKey()
  }

  /** Düğüm `from`'dan `level` seviyesinde bir sonraki düğümün sırası (yoksa -1). */
  private nextAt(from: number, level: number): number {
    for (let i = from + 1; i < this.nodes.length; i++) if (this.nodes[i].height > level) return i
    return -1
  }

  /** Klasik skip list araması: üstten başla, hedeften küçük olduğu sürece sağa git, sonra aşağı in. */
  private locate(key: number): FoundResult {
    const path: PathStep[] = []
    let current = -1
    let comparisons = 0
    for (let level = MAX_LEVEL - 1; level >= 0; level--) {
      path.push({ index: current, level })
      for (;;) {
        const next = this.nextAt(current, level)
        if (next === -1) break
        comparisons++
        if (this.nodes[next].key < key) {
          current = next
          path.push({ index: current, level })
        } else break
      }
    }
    return { predecessor: current, path, comparisons }
  }

  private record(kind: SkipOpKind, key: number, found: boolean, r: FoundResult, track: boolean): void {
    this.lastOp = { id: this.nextOpId++, kind, key, found, path: r.path, comparisons: r.comparisons, ttl: OP_DISPLAY_TIME }
    if (track && kind === 'search') this.avgComparisons = this.avgComparisons === 0 ? r.comparisons : this.avgComparisons + EMA * (r.comparisons - this.avgComparisons)
  }

  private search(key: number, manual: boolean): void {
    const r = this.locate(key)
    const target = this.nodes[r.predecessor + 1]
    const found = target?.key === key
    this.totals.searches++
    this.record('search', key, found, r, true)
    if (manual) this.events.emit(this.time, found ? 'success' : 'warning', m(found ? 'skip.log.found' : 'skip.log.notFound', { key, steps: r.comparisons }))
  }

  private insertSilently(key: number): void {
    const r = this.locate(key)
    if (this.nodes[r.predecessor + 1]?.key === key || this.nodes.length >= MAX_NODES) return
    this.nodes.splice(r.predecessor + 1, 0, { key, height: this.randomHeight() })
  }

  private insert(key: number, manual: boolean): void {
    const r = this.locate(key)
    const exists = this.nodes[r.predecessor + 1]?.key === key
    if (exists || this.nodes.length >= MAX_NODES) {
      if (manual) this.events.emit(this.time, 'warning', m(exists ? 'skip.log.exists' : 'skip.log.full', { key }))
      return
    }
    const height = this.randomHeight()
    this.nodes.splice(r.predecessor + 1, 0, { key, height })
    this.totals.inserts++
    this.record('insert', key, true, r, false)
    this.events.emit(this.time, 'info', m('skip.log.insert', { key, height }))
  }

  private remove(key: number): void {
    const r = this.locate(key)
    const index = r.predecessor + 1
    if (this.nodes[index]?.key !== key) {
      this.events.emit(this.time, 'warning', m('skip.log.notFound', { key, steps: r.comparisons }))
      return
    }
    this.nodes.splice(index, 1)
    this.totals.deletes++
    this.record('delete', key, true, r, false)
    this.events.emit(this.time, 'info', m('skip.log.delete', { key }))
  }
}
