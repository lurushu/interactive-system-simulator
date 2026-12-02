import { createPolicy, type EntryUsage, type EvictionPolicy, type PolicyId } from './policies'

export interface CacheEntry extends EntryUsage {
  key: number
}

/**
 * Sabit kapasiteli önbellek. Hangi kaydın atılacağına `EvictionPolicy` karar verir.
 * Saf veri yapısıdır: zaman, rastgelelik ve ağ bilmez.
 */
export class Cache {
  private capacity: number
  private policy: EvictionPolicy
  private readonly entries = new Map<number, EntryUsage>()
  private clock = 0

  constructor(capacity: number, policy: PolicyId) {
    this.capacity = Cache.validCapacity(capacity)
    this.policy = createPolicy(policy)
  }

  private static validCapacity(capacity: number): number {
    if (!Number.isInteger(capacity) || capacity < 1) throw new RangeError(`Geçersiz kapasite: ${capacity}`)
    return capacity
  }

  get size(): number {
    return this.entries.size
  }

  get capacitySlots(): number {
    return this.capacity
  }

  get policyId(): PolicyId {
    return this.policy.id
  }

  has(key: number): boolean {
    return this.entries.has(key)
  }

  /** Okuma: varsa (hit) sayacı ve yenilik sırasını günceller, true döner; yoksa (miss) false. */
  get(key: number): boolean {
    const entry = this.entries.get(key)
    if (!entry) return false
    entry.count++
    entry.lastUsed = ++this.clock
    return true
  }

  /**
   * Yazma. Anahtar zaten varsa yalnızca erişim sayılır. Yoksa ve yer yoksa kurban atılır.
   * Atılan anahtarı (yoksa null) döner.
   */
  put(key: number): number | null {
    if (this.get(key)) return null
    let evicted: number | null = null
    if (this.entries.size >= this.capacity) evicted = this.evictOne()
    this.entries.set(key, { count: 1, lastUsed: ++this.clock })
    return evicted
  }

  /** Kapasiteyi değiştirir; küçülürse sığana kadar kurbanlar atılır ve döner. */
  resize(capacity: number): number[] {
    this.capacity = Cache.validCapacity(capacity)
    const evicted: number[] = []
    while (this.entries.size > this.capacity) evicted.push(this.evictOne())
    return evicted
  }

  /** Politikayı değiştirir ve önbelleği boşaltır (iki politikanın sayaçları karşılaştırılamaz). */
  setPolicy(policy: PolicyId): void {
    this.policy = createPolicy(policy)
    this.entries.clear()
  }

  clear(): void {
    this.entries.clear()
    this.clock = 0
  }

  /** Kayıtlar tahliye sırasıyla: ilki bir sonraki kurbandır. */
  ordered(): CacheEntry[] {
    return [...this.entries.entries()]
      .map(([key, usage]) => ({ key, ...usage }))
      .sort((a, b) => this.policy.compare(a, b))
  }

  private evictOne(): number {
    const victim = this.ordered()[0]
    this.entries.delete(victim.key)
    return victim.key
  }
}
