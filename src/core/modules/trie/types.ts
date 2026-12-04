export interface TrieConfig {
  /** Otomatik ekleme (örnek listeden sırayla) ve önek araması hızları (işlem/sn). */
  insertRate: number
  searchRate: number
  /** Açılışta eklenen örnek kelime sayısı. */
  initialWords: number
  seed: number
}

export type TrieCommand =
  | { type: 'insert'; word: string }
  | { type: 'delete'; word: string }
  | { type: 'search'; word: string }
  /** Önekle başlayan tüm kelimeleri bulur (otomatik tamamlama). */
  | { type: 'prefix'; prefix: string }
  | { type: 'loadSample'; count: number }
  | { type: 'clear' }
  | { type: 'setInsertRate'; value: number }
  | { type: 'setSearchRate'; value: number }

export interface TrieNodeSnapshot {
  id: number
  /** Kökte boş dize. */
  char: string
  /** Bu düğümde bir kelime bitiyor. */
  end: boolean
  /** Harfe göre sıralı çocuklar. */
  children: TrieNodeSnapshot[]
}

export type TrieOpKind = 'insert' | 'delete' | 'search' | 'prefix'

export interface TrieLastOp {
  id: number
  kind: TrieOpKind
  text: string
  /** Kökten başlayarak uğranan düğümler (yolun sonu bulunamadıysa orada biter). */
  pathIds: number[]
  found: boolean
  /** prefix: önekle başlayan kelimeler (en fazla 8). */
  completions: string[]
  /** Eklemede yeni oluşturulan düğüm sayısı (paylaşılan önek kadar daha az). */
  created: number
  life: number
}

export interface TrieSnapshot {
  time: number
  root: TrieNodeSnapshot
  insertRate: number
  searchRate: number
  words: number
  nodes: number
  /** Toplam harf / düğüm sayısı: önek paylaşımı arttıkça büyür. */
  sharing: number
  lastOp: TrieLastOp | null
  totals: { inserts: number; lookups: number }
}
