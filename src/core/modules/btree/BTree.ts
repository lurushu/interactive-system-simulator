import { m, type Msg } from '@/i18n/messages'
import type { NodeSnapshot, StepKind, Trace, TraceFrame, TraceOperation } from './types'

class BTreeNode {
  readonly id: number
  keys: number[]
  children: BTreeNode[]

  constructor(id: number, keys: number[] = [], children: BTreeNode[] = []) {
    this.id = id
    this.keys = keys
    this.children = children
  }

  get isLeaf(): boolean {
    return this.children.length === 0
  }
}

/** Kökten bir düğüme inerken uğranan ata ve hangi çocuğa inildiği. */
interface PathEntry {
  node: BTreeNode
  index: number
}

/** İlk `keys[i] >= key` olan i; yoksa keys.length. */
function lowerBound(keys: number[], key: number): number {
  let lo = 0
  let hi = keys.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (keys[mid] < key) lo = mid + 1
    else hi = mid
  }
  return lo
}

const fmt = (node: BTreeNode): string => `[${node.keys.join(' ')}]`

const START_MESSAGE: Record<TraceOperation, (key: number) => Msg> = {
  insert: (key) => m('bt.step.start.insert', { key }),
  delete: (key) => m('bt.step.start.delete', { key }),
  search: (key) => m('bt.step.start.search', { key }),
}

/**
 * Öğretici B-Tree. Her işlem (`insert`, `delete`, `search`) ağacı hemen günceller ve
 * ağacın adım adım nasıl değiştiğini anlatan bir iz (Trace) döner.
 *
 * Algoritma ders kitabı yöntemidir:
 *  - Ekleme: yaprağa ekle; düğüm taşarsa ortancayı yukarı çıkararak böl, gerekirse yukarı doğru tekrarla.
 *  - Silme: iç düğümdeki anahtar öncülüyle (soldaki alt ağacın en büyüğü) değiştirilir, yapraktan silinir;
 *    düğüm yetersiz kalırsa önce kardeşten ödünç alınır, olmazsa kardeşle birleştirilir.
 *
 * `order` = düğüm başına en fazla çocuk sayısı. maxKeys = order-1, minKeys = ceil(order/2)-1.
 */
export class BTree {
  readonly order: number
  readonly maxKeys: number
  readonly minKeys: number
  private root: BTreeNode
  private nextId = 1
  /** İz kaydı açıkken dolu; sessiz işlemlerde null. */
  private frames: TraceFrame[] | null = null

  constructor(order: number) {
    if (!Number.isInteger(order) || order < 3) throw new RangeError(`Derece en az 3 olmalı: ${order}`)
    this.order = order
    this.maxKeys = order - 1
    this.minKeys = Math.ceil(order / 2) - 1
    this.root = this.newNode()
  }

  // ── sorgular ──────────────────────────────────────────────────────

  /** Ağacın değişmez anlık görüntüsü. Boş ağaçta null. */
  snapshot(): NodeSnapshot | null {
    return this.root.keys.length === 0 ? null : this.snapshotNode(this.root)
  }

  /** Tüm anahtarlar, artan sırada. */
  keys(): number[] {
    const out: number[] = []
    const walk = (n: BTreeNode) => {
      n.keys.forEach((k, i) => {
        if (!n.isLeaf) walk(n.children[i])
        out.push(k)
      })
      if (!n.isLeaf) walk(n.children[n.children.length - 1])
    }
    walk(this.root)
    return out
  }

  /** Yapısal kural ihlallerini listeler; boş liste = geçerli B-Tree. (Testler için.) */
  validate(): string[] {
    const errors: string[] = []
    let leafDepth = -1
    const walk = (n: BTreeNode, depth: number, lo: number, hi: number, isRoot: boolean) => {
      const label = fmt(n)
      if (n.keys.length > this.maxKeys) errors.push(`${label} çok anahtar içeriyor`)
      if (!isRoot && n.keys.length < this.minKeys) errors.push(`${label} az anahtar içeriyor`)
      if (isRoot && n.keys.length === 0 && n.children.length > 0) errors.push('kök boş ama çocukları var')
      for (let i = 0; i < n.keys.length; i++) {
        if (n.keys[i] <= lo || n.keys[i] >= hi) errors.push(`${label} aralık dışı anahtar: ${n.keys[i]}`)
        if (i > 0 && n.keys[i] <= n.keys[i - 1]) errors.push(`${label} sıralı değil`)
      }
      if (n.isLeaf) {
        if (leafDepth === -1) leafDepth = depth
        else if (leafDepth !== depth) errors.push('yapraklar aynı seviyede değil')
        return
      }
      if (n.children.length !== n.keys.length + 1) errors.push(`${label} çocuk sayısı hatalı`)
      n.children.forEach((c, i) => {
        walk(c, depth + 1, i === 0 ? lo : n.keys[i - 1], i === n.keys.length ? hi : n.keys[i], false)
      })
    }
    walk(this.root, 0, -Infinity, Infinity, true)
    return errors
  }

  // ── işlemler ──────────────────────────────────────────────────────

  /** `record=false` ise iz üretilmez (hızlı, sessiz işlem) ve dönen izin kareleri boştur. */
  insert(key: number, record = true): Trace {
    this.begin('insert', key, record)
    const path: PathEntry[] = []
    let node = this.root
    let i: number

    for (;;) {
      i = lowerBound(node.keys, key)
      if (node.keys.length > 0) this.rec('visit', m('bt.step.visit', { node: fmt(node) }), [node], [key])
      if (node.keys[i] === key) {
        return this.finish('insert', key, 'exists', m('bt.step.exists', { key }), [node], [key])
      }
      if (node.isLeaf) break
      path.push({ node, index: i })
      node = node.children[i]
    }

    node.keys.splice(i, 0, key)
    this.rec('insert', m('bt.step.insertLeaf', { key, node: fmt(node) }), [node], [key])

    while (node.keys.length > this.maxKeys) {
      const before = fmt(node)
      this.rec('overflow', m('bt.step.overflow', { node: before, count: node.keys.length, max: this.maxKeys }), [node])

      const mid = Math.floor(node.keys.length / 2)
      const median = node.keys[mid]
      const right = this.newNode(node.keys.slice(mid + 1), node.children.slice(mid + 1))
      node.keys = node.keys.slice(0, mid)
      node.children = node.children.slice(0, mid + 1)

      const parentEntry = path.pop()
      if (!parentEntry) {
        const newRoot = this.newNode([median], [node, right])
        this.root = newRoot
        this.rec('split', m('bt.step.splitRoot', { median }), [newRoot, node, right], [median])
        node = newRoot
      } else {
        const { node: parent, index } = parentEntry
        parent.keys.splice(index, 0, median)
        parent.children.splice(index + 1, 0, right)
        this.rec('split', m('bt.step.split', { node: before, median }), [parent, node, right], [median])
        node = parent
      }
    }

    return this.finish('insert', key, 'done', m('bt.step.inserted', { key }))
  }

  delete(key: number, record = true): Trace {
    this.begin('delete', key, record)
    const path: PathEntry[] = []
    let node = this.root
    let idx: number

    for (;;) {
      if (node.keys.length === 0) {
        return this.finish('delete', key, 'not-found', m('bt.step.deleteEmpty', { key }))
      }
      this.rec('visit', m('bt.step.visit', { node: fmt(node) }), [node], [key])
      idx = lowerBound(node.keys, key)
      if (node.keys[idx] === key) break
      if (node.isLeaf) {
        return this.finish('delete', key, 'not-found', m('bt.step.deleteMissing', { key }), [node], [key])
      }
      path.push({ node, index: idx })
      node = node.children[idx]
    }
    this.rec('found', m('bt.step.foundIn', { key, node: fmt(node) }), [node], [key])

    let leaf = node
    if (node.isLeaf) {
      leaf.keys.splice(idx, 1)
      this.rec('remove', m('bt.step.removedFromLeaf', { key }), [leaf])
    } else {
      // İç düğümden doğrudan silinemez: öncülü (soldaki alt ağacın en büyüğü) onun yerine geçer.
      path.push({ node, index: idx })
      leaf = node.children[idx]
      while (!leaf.isLeaf) {
        path.push({ node: leaf, index: leaf.children.length - 1 })
        leaf = leaf.children[leaf.children.length - 1]
      }
      const predecessor = leaf.keys[leaf.keys.length - 1]
      node.keys[idx] = predecessor
      leaf.keys.pop()
      this.rec('replace', m('bt.step.replaced', { key, predecessor }), [node, leaf], [predecessor])
    }

    this.rebalance(leaf, path)
    return this.finish('delete', key, 'done', m('bt.step.deleted', { key }))
  }

  search(key: number): Trace {
    this.begin('search', key, true)
    let node = this.root
    for (;;) {
      if (node.keys.length === 0) return this.finish('search', key, 'not-found', m('bt.step.searchEmpty'))
      this.rec('visit', m('bt.step.visit', { node: fmt(node) }), [node], [key])
      const i = lowerBound(node.keys, key)
      if (node.keys[i] === key) {
        return this.finish('search', key, 'found', m('bt.step.searchFound', { key, node: fmt(node) }), [node], [key])
      }
      if (node.isLeaf) {
        return this.finish('search', key, 'not-found', m('bt.step.searchMissing', { key }), [node], [key])
      }
      node = node.children[i]
    }
  }

  // ── silme sonrası dengeleme ───────────────────────────────────────

  /** Yetersiz kalan düğümü kardeşten ödünç alarak ya da birleştirerek düzeltir; gerekirse yukarı doğru tekrarlar. */
  private rebalance(start: BTreeNode, path: PathEntry[]): void {
    let node = start

    while (path.length > 0 && node.keys.length < this.minKeys) {
      const { node: parent, index } = path.pop()!
      this.rec('underflow', m('bt.step.underflow', { node: fmt(node), count: node.keys.length, min: this.minKeys }), [node])

      const left: BTreeNode | undefined = parent.children[index - 1]
      const right: BTreeNode | undefined = parent.children[index + 1]

      if (left && left.keys.length > this.minKeys) {
        const separator = parent.keys[index - 1]
        node.keys.unshift(separator)
        parent.keys[index - 1] = left.keys.pop()!
        if (!left.isLeaf) node.children.unshift(left.children.pop()!)
        this.rec('borrow-left', m('bt.step.borrowLeft', { up: parent.keys[index - 1], down: separator }), [parent, left, node])
        return
      }

      if (right && right.keys.length > this.minKeys) {
        const separator = parent.keys[index]
        node.keys.push(separator)
        parent.keys[index] = right.keys.shift()!
        if (!right.isLeaf) node.children.push(right.children.shift()!)
        this.rec('borrow-right', m('bt.step.borrowRight', { up: parent.keys[index], down: separator }), [parent, right, node])
        return
      }

      if (left) {
        const separator = parent.keys[index - 1]
        left.keys.push(separator, ...node.keys)
        left.children.push(...node.children)
        parent.keys.splice(index - 1, 1)
        parent.children.splice(index, 1)
        this.rec('merge', m('bt.step.mergeLeft', { separator }), [parent, left], [separator])
      } else {
        // left yoksa index = 0 ve right mutlaka vardır (kök dışındaki düğümün en az bir kardeşi olur).
        const sibling = right!
        const separator = parent.keys[index]
        node.keys.push(separator, ...sibling.keys)
        node.children.push(...sibling.children)
        parent.keys.splice(index, 1)
        parent.children.splice(index + 1, 1)
        this.rec('merge', m('bt.step.mergeRight', { separator }), [parent, node], [separator])
      }
      node = parent
    }

    if (this.root.keys.length === 0 && this.root.children.length > 0) {
      this.root = this.root.children[0]
      this.rec('shrink-root', m('bt.step.shrinkRoot'), [this.root])
    }
  }

  // ── iz kaydı ──────────────────────────────────────────────────────

  private newNode(keys: number[] = [], children: BTreeNode[] = []): BTreeNode {
    return new BTreeNode(this.nextId++, keys, children)
  }

  private snapshotNode(node: BTreeNode): NodeSnapshot {
    return { id: node.id, keys: [...node.keys], children: node.children.map((c) => this.snapshotNode(c)) }
  }

  private begin(operation: TraceOperation, key: number, record: boolean): void {
    this.frames = record ? [] : null
    this.rec('start', START_MESSAGE[operation](key), [], [key])
  }

  private rec(kind: StepKind, message: Msg, nodes: BTreeNode[] = [], keys: number[] = []): void {
    this.frames?.push({
      kind,
      message,
      tree: this.snapshot(),
      highlight: { nodeIds: nodes.map((n) => n.id), keys },
    })
  }

  /** Son kareyi kaydeder ve izi teslim eder. */
  private finish(
    operation: TraceOperation,
    key: number,
    kind: StepKind,
    message: Msg,
    nodes: BTreeNode[] = [],
    keys: number[] = [],
  ): Trace {
    this.rec(kind, message, nodes, keys)
    const frames = this.frames ?? []
    this.frames = null
    return { operation, key, frames }
  }
}
