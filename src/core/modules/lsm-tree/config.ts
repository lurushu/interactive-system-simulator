import type { LsmConfig } from './types'

export const DEFAULT_CONFIG: LsmConfig = {
  strategy: 'leveled',
  writeRate: 30,
  readRate: 15,
  memtableSize: 20,
  keySpace: 400,
  compactionRate: 120,
  bloomFilters: true,
  fanout: 4,
  stallLimit: 8,
  sizeRatio: 4,
  seed: 71,
}

export const LEVEL_COUNT = 4
export const MAX_RATE = 200
export const MIN_MEMTABLE = 5
export const MAX_MEMTABLE = 60
/** Bloom filter yanlış pozitif olasılığı (tabloda olmayan anahtar için gereksiz okuma). */
export const BLOOM_FALSE_POSITIVE = 0.02
/** Okumaların bu kadarı hiç yazılmamış anahtarları arar (bloom filter'ın işe yaradığı durum). */
export const MISS_READ_SHARE = 0.3
export const MIN_COMPACTION_TIME = 0.3
