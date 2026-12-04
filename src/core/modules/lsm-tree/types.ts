export type CompactionStrategy = 'leveled' | 'tiered'

export interface LsmConfig {
  strategy: CompactionStrategy
  writeRate: number
  readRate: number
  /** Memtable'ın tutabileceği en fazla anahtar; dolunca SSTable olarak diske yazılır. */
  memtableSize: number
  /** Anahtar uzayı: yazma/okuma bu aralıktan seçilir (küçükse çok üzerine yazma olur). */
  keySpace: number
  /** Compaction hızı (anahtar/sn): tek iş parçacığı. */
  compactionRate: number
  bloomFilters: boolean
  /** Leveled: L0'daki tablo sayısı bu değere gelince L0→L1 compaction. Tiered: bir seviyede bu kadar tablo birikince birleştir. */
  fanout: number
  /** L0'daki tablo sayısı bu değere gelince yazmalar durdurulur (write stall). */
  stallLimit: number
  /** Leveled: her seviyenin kapasitesi bir öncekinin bu katıdır. */
  sizeRatio: number
  seed: number
}

export type LsmCommand =
  | { type: 'setStrategy'; strategy: CompactionStrategy }
  | { type: 'setWriteRate'; value: number }
  | { type: 'setReadRate'; value: number }
  | { type: 'setCompactionRate'; value: number }
  | { type: 'setBloomFilters'; enabled: boolean }
  | { type: 'setMemtableSize'; value: number }

export interface TableSnapshot {
  id: number
  size: number
  /** Şu an çalışan compaction'ın girdisi. */
  compacting: boolean
}

export interface LevelSnapshot {
  level: number
  tables: TableSnapshot[]
  /** Leveled'de seviye kapasitesi; tiered'de null. */
  capacity: number | null
}

export interface LsmSnapshot {
  time: number
  strategy: CompactionStrategy
  writeRate: number
  readRate: number
  compactionRate: number
  bloomFilters: boolean
  memtable: { size: number; capacity: number }
  levels: LevelSnapshot[]
  /** Çalışan compaction: kaynak seviye, hedef seviye, ilerleme 0..1, işlenen anahtar sayısı. */
  compaction: { from: number; to: number; progress: number; entries: number } | null
  stalled: boolean
  stallLimit: number
  totals: { userWrites: number; diskWrites: number; reads: number; probes: number; stalls: number; compactions: number }
  /** Diskteki toplam girdi / benzersiz canlı anahtar. */
  spaceAmplification: number
}
