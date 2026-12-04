import type { SkipListConfig } from './types'

export const DEFAULT_CONFIG: SkipListConfig = {
  promoteProbability: 0.5,
  insertRate: 0.8,
  searchRate: 0.8,
  initialKeys: 16,
  seed: 81,
}

/** Kule yüksekliği üst sınırı (görsellik ve bellek için). */
export const MAX_LEVEL = 8
export const KEY_MIN = 1
export const KEY_MAX = 999
/** Otomatik ekleme bu boyuta gelince durur (sahne sığsın). */
export const AUTO_INSERT_LIMIT = 30
export const MAX_NODES = 60
export const MAX_RATE = 20
export const OP_DISPLAY_TIME = 2.5
export const MIN_P = 0.1
export const MAX_P = 0.9
