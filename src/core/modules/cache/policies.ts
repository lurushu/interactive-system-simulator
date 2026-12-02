/** Önbellekteki bir kaydın tahliye kararı için tuttuğu bilgi. */
export interface EntryUsage {
  /** Önbellekte kaldığı sürede kaç kez erişildi (eklenince 1). */
  count: number
  /** Son erişim sırası: büyük = daha yeni. */
  lastUsed: number
}

export const POLICY_IDS = ['lru', 'lfu'] as const
export type PolicyId = (typeof POLICY_IDS)[number]

export const POLICY_LABELS: Record<PolicyId, string> = {
  lru: 'LRU',
  lfu: 'LFU',
}

/**
 * Tahliye stratejisi: iki kaydı karşılaştırır; negatif dönerse `a` önce atılır.
 * Önbellek, kayıtları bu sıraya göre dizer; ilk sıradaki kurbandır.
 */
export interface EvictionPolicy {
  readonly id: PolicyId
  readonly label: string
  compare(a: EntryUsage, b: EntryUsage): number
}

/** Least Recently Used: en uzun süredir kullanılmayan atılır. */
export const lru: EvictionPolicy = {
  id: 'lru',
  label: POLICY_LABELS.lru,
  compare: (a, b) => a.lastUsed - b.lastUsed,
}

/** Least Frequently Used: en az erişilen atılır; eşitlikte en eskisi. */
export const lfu: EvictionPolicy = {
  id: 'lfu',
  label: POLICY_LABELS.lfu,
  compare: (a, b) => a.count - b.count || a.lastUsed - b.lastUsed,
}

export function createPolicy(id: PolicyId): EvictionPolicy {
  return id === 'lru' ? lru : lfu
}
