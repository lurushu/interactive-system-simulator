import { RING_SIZE, ringPosition } from './hash'

export interface VirtualNode {
  serverId: string
  /** Sunucunun kaçıncı sanal düğümü (0'dan). */
  index: number
  /** Çember üzerindeki konum (0..359 derece). */
  angle: number
}

/**
 * Consistent hashing çemberi (0..359 derece). Her sunucu `virtualNodes` adet sanal düğümle temsil edilir.
 * Bir anahtar, konumundan SAAT YÖNÜNDE (artan derece) karşılaştığı ilk sanal düğümün sunucusuna atanır.
 *
 * Konumlar kararlıdır: sunucu eklenince/çıkarılınca diğer sunucuların düğümleri yerinden oynamaz;
 * bu yüzden yalnızca komşu anahtarlar el değiştirir. İki düğüm aynı dereceye düşerse sonraki boş
 * dereceye kaydırılır (çember en fazla 360 düğüm alır).
 */
export class HashRing {
  private virtualNodes: number
  private readonly nodes = new Map<string, VirtualNode>() // "sunucu#indeks" → düğüm
  private readonly occupied = new Set<number>()
  private sortedCache: VirtualNode[] | null = null
  private readonly serverOrder: string[] = []

  constructor(virtualNodes: number) {
    this.virtualNodes = HashRing.validate(virtualNodes)
  }

  private static validate(count: number): number {
    if (!Number.isInteger(count) || count < 1) throw new RangeError(`Geçersiz sanal düğüm sayısı: ${count}`)
    return count
  }

  get virtualNodeCount(): number {
    return this.virtualNodes
  }

  serverIds(): readonly string[] {
    return this.serverOrder
  }

  has(serverId: string): boolean {
    return this.serverOrder.includes(serverId)
  }

  addServer(serverId: string): void {
    if (this.has(serverId)) throw new Error(`Sunucu zaten var: ${serverId}`)
    this.ensureCapacity(this.virtualNodes)
    this.serverOrder.push(serverId)
    for (let i = 0; i < this.virtualNodes; i++) this.placeNode(serverId, i)
  }

  removeServer(serverId: string): void {
    const at = this.serverOrder.indexOf(serverId)
    if (at < 0) throw new Error(`Bilinmeyen sunucu: ${serverId}`)
    this.serverOrder.splice(at, 1)
    for (let i = 0; i < this.virtualNodes; i++) this.removeNode(serverId, i)
  }

  /** Her sunucunun düğüm sayısını ayarlar; artarken yeni düğümler eklenir, azalırken en yüksek indeksliler silinir. */
  setVirtualNodes(count: number): void {
    const next = HashRing.validate(count)
    this.ensureCapacity(next)
    const previous = this.virtualNodes
    this.virtualNodes = next
    for (const id of this.serverOrder) {
      for (let i = next; i < previous; i++) this.removeNode(id, i)
      for (let i = previous; i < next; i++) this.placeNode(id, i)
    }
  }

  /** Düğümler, artan açıya göre sıralı. */
  nodesSorted(): readonly VirtualNode[] {
    this.sortedCache ??= [...this.nodes.values()].sort((a, b) => a.angle - b.angle)
    return this.sortedCache
  }

  /** `angle` konumundan saat yönünde ilk düğüm (tam üstündeyse o düğüm). Çember boşsa null. */
  lookup(angle: number): VirtualNode | null {
    const sorted = this.nodesSorted()
    if (sorted.length === 0) return null
    let lo = 0
    let hi = sorted.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (sorted[mid].angle < angle) lo = mid + 1
      else hi = mid
    }
    return sorted[lo === sorted.length ? 0 : lo] // sona geçildiyse başa sar
  }

  private ensureCapacity(virtualNodes: number): void {
    if (this.serverOrder.length * virtualNodes > RING_SIZE) {
      throw new RangeError(`Çember en fazla ${RING_SIZE} düğüm alır`)
    }
  }

  private placeNode(serverId: string, index: number): void {
    let angle = ringPosition(`${serverId}#${index}`)
    while (this.occupied.has(angle)) angle = (angle + 1) % RING_SIZE
    this.occupied.add(angle)
    this.nodes.set(`${serverId}#${index}`, { serverId, index, angle })
    this.sortedCache = null
  }

  private removeNode(serverId: string, index: number): void {
    const key = `${serverId}#${index}`
    const node = this.nodes.get(key)
    if (!node) return
    this.occupied.delete(node.angle)
    this.nodes.delete(key)
    this.sortedCache = null
  }
}
