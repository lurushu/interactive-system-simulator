import { Rng } from '@/core/engine/Rng'
import { SimEvents } from '@/core/engine/SimEvents'
import type { Simulation } from '@/core/engine/Simulation'
import type { LogEvent, Metric } from '@/core/engine/types'
import { m } from '@/i18n/messages'
import { MAX_COMPLETIONS, MAX_RATE, MAX_WORDS, MAX_WORD_LENGTH, OP_DISPLAY_TIME, SAMPLE_WORDS } from './config'
import type { TrieCommand, TrieConfig, TrieLastOp, TrieNodeSnapshot, TrieOpKind, TrieSnapshot } from './types'

interface Node {
  id: number
  char: string
  end: boolean
  children: Map<string, Node>
}

type StoredOp = Omit<TrieLastOp, 'life'> & { ttl: number }

export class TrieSim implements Simulation<TrieSnapshot, TrieCommand> {
  private readonly config: TrieConfig
  private readonly events = new SimEvents()

  private insertRate: number
  private searchRate: number

  private rng = new Rng(0)
  private time = 0
  private nextInsertAt = Infinity
  private nextSearchAt = Infinity
  private nextNodeId = 1
  private nextOpId = 1
  private nextSample = 0
  private root: Node = this.makeNode('')
  private wordCount = 0
  private lastOp: StoredOp | null = null
  private totals = { inserts: 0, lookups: 0 }

  constructor(config: TrieConfig) {
    this.config = config
    this.insertRate = this.validRate(config.insertRate)
    this.searchRate = this.validRate(config.searchRate)
    this.reset()
  }

  tick(dt: number): void {
    this.time += dt
    while (this.nextInsertAt <= this.time) {
      this.autoInsert()
      this.nextInsertAt += this.rng.exponential(1 / this.insertRate)
    }
    while (this.nextSearchAt <= this.time) {
      this.autoPrefix()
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
    this.nextNodeId = 1
    this.nextOpId = 1
    this.nextSample = 0
    this.root = this.makeNode('')
    this.wordCount = 0
    this.lastOp = null
    this.totals = { inserts: 0, lookups: 0 }
    this.loadSample(this.config.initialWords)
    this.nextInsertAt = this.insertRate > 0 ? this.rng.exponential(1 / this.insertRate) : Infinity
    this.nextSearchAt = this.searchRate > 0 ? this.rng.exponential(1 / this.searchRate) : Infinity
  }

  dispatch(command: TrieCommand): void {
    switch (command.type) {
      case 'insert':
        this.insert(this.validWord(command.word), true)
        break
      case 'delete':
        this.remove(this.validWord(command.word))
        break
      case 'search':
        this.lookup('search', this.validWord(command.word))
        break
      case 'prefix':
        this.lookup('prefix', this.validPrefix(command.prefix))
        break
      case 'loadSample': {
        if (!Number.isInteger(command.count) || command.count < 1) throw new RangeError(`Geçersiz sayı: ${command.count}`)
        const added = this.loadSample(command.count)
        this.events.emit(this.time, 'info', m('trie.log.sample', { count: added }))
        break
      }
      case 'clear':
        this.root = this.makeNode('')
        this.wordCount = 0
        this.nextSample = 0
        this.lastOp = null
        this.events.emit(this.time, 'info', m('trie.log.clear'))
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

  getSnapshot(): TrieSnapshot {
    const nodes = this.countNodes(this.root)
    const letters = this.collectWords().reduce((s, w) => s + w.length, 0)
    return {
      time: this.time,
      root: this.snapshotNode(this.root),
      insertRate: this.insertRate,
      searchRate: this.searchRate,
      words: this.wordCount,
      nodes,
      sharing: nodes <= 1 ? 1 : letters / (nodes - 1),
      lastOp: this.lastOp
        ? { id: this.lastOp.id, kind: this.lastOp.kind, text: this.lastOp.text, pathIds: this.lastOp.pathIds, found: this.lastOp.found, completions: this.lastOp.completions, created: this.lastOp.created, life: Math.max(this.lastOp.ttl / OP_DISPLAY_TIME, 0) }
        : null,
      totals: { ...this.totals },
    }
  }

  getMetrics(): Metric[] {
    const s = this.getSnapshot()
    const letters = this.collectWords().reduce((n, w) => n + w.length, 0)
    return [
      { key: 'words', label: m('metric.trie.words'), value: s.words },
      { key: 'nodes', label: m('metric.trie.nodes'), value: s.nodes - 1 },
      { key: 'letters', label: m('metric.trie.letters'), value: letters },
      { key: 'sharing', label: m('metric.trie.sharing'), value: s.sharing },
      { key: 'saved', label: m('metric.trie.saved'), value: letters === 0 ? 0 : (1 - (s.nodes - 1) / letters) * 100, unit: m('unit.percent') },
    ]
  }

  // ── iç işleyiş ────────────────────────────────────────────────────

  private makeNode(char: string): Node {
    return { id: this.nextNodeId++, char, end: false, children: new Map() }
  }

  private validRate(v: number): number {
    if (!Number.isFinite(v) || v < 0) throw new RangeError(`Geçersiz hız: ${v}`)
    return Math.min(v, MAX_RATE)
  }
  private validWord(word: string): string {
    const w = word.trim().toLowerCase()
    if (!/^[a-z]+$/.test(w) || w.length > MAX_WORD_LENGTH) throw new RangeError(`Geçersiz kelime: ${word}`)
    return w
  }
  private validPrefix(prefix: string): string {
    return this.validWord(prefix)
  }

  private record(kind: TrieOpKind, text: string, pathIds: number[], found: boolean, created = 0, completions: string[] = []): void {
    this.lastOp = { id: this.nextOpId++, kind, text, pathIds, found, completions, created, ttl: OP_DISPLAY_TIME }
  }

  /** Metnin izlediği yol; bulunamazsa son var olan düğümde durur. */
  private walk(text: string): { nodes: Node[]; complete: boolean } {
    const nodes = [this.root]
    for (const ch of text) {
      const next = nodes[nodes.length - 1].children.get(ch)
      if (!next) return { nodes, complete: false }
      nodes.push(next)
    }
    return { nodes, complete: true }
  }

  private insert(word: string, manual: boolean): void {
    const { nodes, complete } = this.walk(word)
    if (complete && nodes[nodes.length - 1].end) {
      this.record('insert', word, nodes.map((n) => n.id), true, 0)
      if (manual) this.events.emit(this.time, 'warning', m('trie.log.exists', { word }))
      return
    }
    if (this.wordCount >= MAX_WORDS) {
      if (manual) this.events.emit(this.time, 'warning', m('trie.log.full', { word }))
      return
    }
    let node = nodes[nodes.length - 1]
    let created = 0
    for (const ch of word.slice(nodes.length - 1)) {
      const child = this.makeNode(ch)
      node.children.set(ch, child)
      node = child
      nodes.push(child)
      created++
    }
    node.end = true
    this.wordCount++
    this.totals.inserts++
    this.record('insert', word, nodes.map((n) => n.id), true, created)
    this.events.emit(this.time, 'success', m('trie.log.insert', { word, created, shared: word.length - created }))
  }

  private remove(word: string): void {
    const { nodes, complete } = this.walk(word)
    const last = nodes[nodes.length - 1]
    if (!complete || !last.end) {
      this.record('delete', word, nodes.map((n) => n.id), false)
      this.events.emit(this.time, 'warning', m('trie.log.notFound', { word }))
      return
    }
    last.end = false
    this.wordCount--
    // Hiçbir kelimeye ait olmayan boş dalı yukarı doğru buda.
    let pruned = 0
    for (let i = nodes.length - 1; i > 0; i--) {
      const node = nodes[i]
      if (node.end || node.children.size > 0) break
      nodes[i - 1].children.delete(node.char)
      pruned++
    }
    this.record('delete', word, nodes.map((n) => n.id), true)
    this.events.emit(this.time, 'info', m('trie.log.delete', { word, pruned }))
  }

  private lookup(kind: 'search' | 'prefix', text: string): void {
    const { nodes, complete } = this.walk(text)
    const last = nodes[nodes.length - 1]
    this.totals.lookups++
    if (kind === 'search') {
      const found = complete && last.end
      this.record('search', text, nodes.map((n) => n.id), found)
      this.events.emit(this.time, found ? 'success' : 'warning', m(found ? 'trie.log.found' : 'trie.log.notFound', { word: text }))
      return
    }
    const completions = complete ? this.wordsUnder(last, text).slice(0, MAX_COMPLETIONS) : []
    this.record('prefix', text, nodes.map((n) => n.id), completions.length > 0, 0, completions)
    this.events.emit(this.time, completions.length > 0 ? 'success' : 'warning', m('trie.log.prefix', { prefix: text, count: completions.length }))
  }

  private wordsUnder(node: Node, prefix: string): string[] {
    const out: string[] = []
    const visit = (n: Node, acc: string) => {
      if (n.end) out.push(acc)
      for (const ch of [...n.children.keys()].sort()) visit(n.children.get(ch)!, acc + ch)
    }
    visit(node, prefix)
    return out
  }

  private collectWords(): string[] {
    return this.wordsUnder(this.root, '')
  }

  private countNodes(node: Node): number {
    let n = 1
    for (const child of node.children.values()) n += this.countNodes(child)
    return n
  }

  private snapshotNode(node: Node): TrieNodeSnapshot {
    return {
      id: node.id,
      char: node.char,
      end: node.end,
      children: [...node.children.keys()].sort().map((ch) => this.snapshotNode(node.children.get(ch)!)),
    }
  }

  private loadSample(count: number): number {
    let added = 0
    while (added < count && this.nextSample < SAMPLE_WORDS.length && this.wordCount < MAX_WORDS) {
      const before = this.wordCount
      this.insertSilently(SAMPLE_WORDS[this.nextSample++])
      if (this.wordCount > before) added++
    }
    return added
  }

  private insertSilently(word: string): void {
    const { nodes } = this.walk(word)
    let node = nodes[nodes.length - 1]
    for (const ch of word.slice(nodes.length - 1)) {
      const child = this.makeNode(ch)
      node.children.set(ch, child)
      node = child
    }
    if (!node.end) {
      node.end = true
      this.wordCount++
    }
  }

  private autoInsert(): void {
    if (this.nextSample >= SAMPLE_WORDS.length || this.wordCount >= MAX_WORDS) return
    this.insert(SAMPLE_WORDS[this.nextSample++], false)
  }

  /** Var olan bir kelimenin rastgele uzunlukta önekini arar. */
  private autoPrefix(): void {
    const words = this.collectWords()
    if (words.length === 0) return
    const word = this.rng.pick(words)
    this.lookup('prefix', word.slice(0, this.rng.int(1, Math.max(1, Math.min(3, word.length)))))
  }
}
