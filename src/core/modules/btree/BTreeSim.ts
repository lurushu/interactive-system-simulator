import { m, type Msg } from '@/i18n/messages'
import { Rng } from '@/core/engine/Rng'
import { SimEvents } from '@/core/engine/SimEvents'
import type { Simulation } from '@/core/engine/Simulation'
import type { MessageKey } from '@/i18n/dictionary'
import type { LogEvent, LogSeverity, Metric } from '@/core/engine/types'
import { BTree } from './BTree'
import {
  MAX_KEY,
  MAX_ORDER,
  MAX_RANDOM_COUNT,
  MIN_KEY,
  MIN_ORDER,
  RANDOM_KEY_MAX,
} from './config'
import type { BTreeCommand, BTreeConfig, BTreeSnapshot, NodeSnapshot, StepKind, Trace } from './types'

/** İzdeki hangi adım türleri olay günlüğüne düşer (ziyaret adımları düşmez: çok gürültülü). */
const LOGGED_KINDS: Partial<Record<StepKind, { severity: LogSeverity; key: MessageKey }>> = {
  split: { severity: 'warning', key: 'bt.log.split' },
  merge: { severity: 'warning', key: 'bt.log.merge' },
  'borrow-left': { severity: 'info', key: 'bt.log.borrowLeft' },
  'borrow-right': { severity: 'info', key: 'bt.log.borrowRight' },
  'shrink-root': { severity: 'warning', key: 'bt.log.shrinkRoot' },
  'not-found': { severity: 'error', key: 'bt.log.notFound' },
  exists: { severity: 'error', key: 'bt.log.exists' },
}

// Sabit nesneler: arayüz durumu periyodik okurken kimlik değişmesin (gereksiz yeniden çizim olmasın).
const MSG_READY: Msg = m('bt.msg.ready')
const MSG_EMPTY: Msg = m('bt.msg.empty')

function treeStats(root: NodeSnapshot | null): BTreeSnapshot['stats'] {
  if (!root) return { keys: 0, nodes: 0, height: 0 }
  let keys = 0
  let nodes = 0
  const walk = (n: NodeSnapshot) => {
    nodes++
    keys += n.keys.length
    n.children.forEach(walk)
  }
  walk(root)
  let height = 1
  for (let n = root; n.children.length > 0; n = n.children[0]) height++
  return { keys, nodes, height }
}

/**
 * B-Tree modülü. Ağaç işlemi hemen uygular; ekranda gösterilen şey ise işlemin izinde
 * (Trace) bir adımdır. İleri/geri/sar komutları yalnızca o adımı değiştirir, ağacı değil.
 * Otomatik oynatma `tick(dt)` ile ilerler; böylece runner'ın hız çarpanı ve duraklatması işler.
 */
export class BTreeSim implements Simulation<BTreeSnapshot, BTreeCommand> {
  private readonly config: BTreeConfig
  private readonly events = new SimEvents()
  private time = 0

  // Kullanıcı ayarları: reset() bunları korur.
  private order: number
  private autoPlay: boolean

  // Çalışma durumu.
  private tree: BTree
  private rng = new Rng(0)
  private trace: Trace | null = null
  private frameIndex = 0
  private playing = false
  private accumulator = 0

  constructor(config: BTreeConfig) {
    this.config = config
    this.order = this.validOrder(config.order)
    this.autoPlay = config.autoPlay
    this.tree = this.createTree()
    this.reset()
  }

  onEvent(listener: (event: LogEvent) => void): () => void {
    return this.events.on(listener)
  }

  tick(dt: number): void {
    this.time += dt
    if (!this.playing || !this.trace) return
    const last = this.trace.frames.length - 1
    this.accumulator += dt
    while (this.accumulator >= this.config.stepInterval && this.frameIndex < last) {
      this.frameIndex++
      this.accumulator -= this.config.stepInterval
    }
    if (this.frameIndex >= last) {
      this.playing = false
      this.accumulator = 0
    }
  }

  /** Ağacı örnek anahtarlara döndürür ve izi siler. Derece ve otomatik oynatma ayarı korunur. */
  reset(): void {
    this.time = 0
    this.rng = new Rng(this.config.seed)
    this.tree = this.createTree()
    this.clearTrace()
  }

  dispatch(command: BTreeCommand): void {
    switch (command.type) {
      case 'insert':
        this.beginTrace(this.tree.insert(this.validKey(command.key)))
        break
      case 'delete':
        this.beginTrace(this.tree.delete(this.validKey(command.key)))
        break
      case 'search':
        this.beginTrace(this.tree.search(this.validKey(command.key)))
        break
      case 'insertRandom':
        this.insertRandom(command.count)
        break
      case 'clear':
        this.tree = new BTree(this.order)
        this.clearTrace()
        break
      case 'setOrder':
        this.order = this.validOrder(command.order)
        this.tree = this.createTree()
        this.clearTrace()
        break
      case 'setAutoPlay':
        this.autoPlay = command.autoPlay
        break
      case 'stepForward':
        this.playing = false
        this.seek(this.frameIndex + 1)
        break
      case 'stepBack':
        this.playing = false
        this.seek(this.frameIndex - 1)
        break
      case 'seek':
        this.playing = false
        this.seek(command.index)
        break
      case 'setPlaying':
        this.setPlaying(command.playing)
        break
    }
  }

  getSnapshot(): BTreeSnapshot {
    const frame = this.trace?.frames[this.frameIndex]
    const tree = frame ? frame.tree : this.tree.snapshot()
    return {
      order: this.tree.order,
      maxKeys: this.tree.maxKeys,
      minKeys: this.tree.minKeys,
      tree,
      highlight: frame ? frame.highlight : { nodeIds: [], keys: [] },
      kind: frame ? frame.kind : 'idle',
      message: frame ? frame.message : tree ? MSG_READY : MSG_EMPTY,
      operation: this.trace ? { type: this.trace.operation, key: this.trace.key } : null,
      frameIndex: this.frameIndex,
      frameCount: this.trace ? this.trace.frames.length : 0,
      playing: this.playing,
      autoPlay: this.autoPlay,
      stats: treeStats(tree),
    }
  }

  getMetrics(): Metric[] {
    const { stats } = this.getSnapshot()
    return [
      { key: 'keys', label: m('metric.bt.keys'), value: stats.keys },
      { key: 'nodes', label: m('metric.bt.nodes'), value: stats.nodes },
      { key: 'height', label: m('metric.bt.height'), value: stats.height, unit: m('unit.levels') },
    ]
  }

  // ── iç işleyiş ────────────────────────────────────────────────────

  private validKey(key: number): number {
    if (!Number.isInteger(key) || key < MIN_KEY || key > MAX_KEY) {
      throw new RangeError(`Anahtar ${MIN_KEY}–${MAX_KEY} arasında bir tamsayı olmalı: ${key}`)
    }
    return key
  }

  private validOrder(order: number): number {
    if (!Number.isInteger(order) || order < MIN_ORDER || order > MAX_ORDER) {
      throw new RangeError(`Derece ${MIN_ORDER}–${MAX_ORDER} arasında olmalı: ${order}`)
    }
    return order
  }

  private createTree(): BTree {
    const tree = new BTree(this.order)
    for (const key of this.config.initialKeys) tree.insert(key, false)
    return tree
  }

  private clearTrace(): void {
    this.trace = null
    this.frameIndex = 0
    this.playing = false
    this.accumulator = 0
  }

  /** Ağaç işlem anında güncellenmiştir; yeni iz önceki izin yerini alır (önceki oynatma atlanmış olur). */
  private beginTrace(trace: Trace): void {
    this.trace = trace
    this.frameIndex = 0
    this.accumulator = 0
    this.playing = this.autoPlay && trace.frames.length > 1
    this.logTrace(trace)
  }

  /** İşlemin özetini günlüğe yazar: işlem başlığı + yapısal değişiklikler (bölme, birleştirme...). */
  private logTrace(trace: Trace): void {
    this.events.emit(this.time, 'info', m(`bt.log.op.${trace.operation}`, { key: trace.key }))
    for (const frame of trace.frames) {
      const logged = LOGGED_KINDS[frame.kind]
      if (logged) this.events.emit(this.time, logged.severity, m(logged.key, { key: trace.key }))
    }
  }

  private seek(index: number): void {
    if (!this.trace) return
    this.frameIndex = Math.min(Math.max(Math.trunc(index), 0), this.trace.frames.length - 1)
    this.accumulator = 0
  }

  private setPlaying(playing: boolean): void {
    if (!this.trace) return
    if (playing && this.frameIndex >= this.trace.frames.length - 1) this.frameIndex = 0 // sondaysa baştan oynat
    this.playing = playing
    this.accumulator = 0
  }

  private insertRandom(count: number): void {
    if (!Number.isInteger(count) || count < 1) throw new RangeError(`Geçersiz adet: ${count}`)
    const wanted = Math.min(count, MAX_RANDOM_COUNT)
    const present = new Set(this.tree.keys())
    let added = 0
    for (let attempts = 0; added < wanted && attempts < wanted * 20; attempts++) {
      const key = this.rng.int(1, RANDOM_KEY_MAX)
      if (present.has(key)) continue
      this.tree.insert(key, false)
      present.add(key)
      added++
    }
    this.clearTrace()
  }
}
