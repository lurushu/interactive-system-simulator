export interface SkipListConfig {
  /** Bir düğümün bir üst seviyeye de girme olasılığı (0..1, açık uçlar hariç). */
  promoteProbability: number
  /** Otomatik ekleme/arama hızları (işlem/sn). */
  insertRate: number
  searchRate: number
  /** Açılışta ve reset'te eklenen örnek anahtar sayısı. */
  initialKeys: number
  seed: number
}

export type SkipListCommand =
  | { type: 'insert'; key: number }
  | { type: 'delete'; key: number }
  | { type: 'search'; key: number }
  | { type: 'insertRandom'; count: number }
  | { type: 'clear' }
  | { type: 'setPromoteProbability'; value: number }
  | { type: 'setInsertRate'; value: number }
  | { type: 'setSearchRate'; value: number }

export interface SkipNodeSnapshot {
  key: number
  /** Kulenin yüksekliği (1 = yalnızca taban seviye). */
  height: number
}

export type SkipOpKind = 'search' | 'insert' | 'delete'

/** Aramanın uğradığı bir nokta: `index` düğüm sırası (-1 = baş sentinel), `level` o anki seviye. */
export interface PathStep {
  index: number
  level: number
}

export interface SkipLastOp {
  id: number
  kind: SkipOpKind
  key: number
  found: boolean
  path: PathStep[]
  comparisons: number
  /** Gösterim süresinin kalan oranı, 1 → 0. */
  life: number
}

export interface SkipListSnapshot {
  time: number
  nodes: SkipNodeSnapshot[]
  maxLevel: number
  promoteProbability: number
  insertRate: number
  searchRate: number
  lastOp: SkipLastOp | null
  /** Aramalarda ölçülen ortalama karşılaştırma (hareketli ortalama). */
  avgComparisons: number
  /** Beklenen karşılaştırma ≈ log_{1/p}(n) (n<2 ise 0). */
  expectedComparisons: number
  totalPointers: number
  totals: { searches: number; inserts: number; deletes: number }
}
