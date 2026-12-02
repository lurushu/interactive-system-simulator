import type { CacheConfig } from './types'

/** Varsayılan: 30 anahtarlık veri, 6 slotluk önbellek, birkaç sıcak anahtar (Zipf 1.0). */
export const DEFAULT_CONFIG: CacheConfig = {
  rps: 12,
  policy: 'lru',
  capacity: 6,
  keySpace: 30,
  skew: 1,
  travelTime: 0.35,
  dbTime: 0.8,
  seed: 5,
}

export const MAX_RPS = 200
export const MIN_CAPACITY = 1
export const MAX_CAPACITY = 16
export const MAX_SKEW = 2
export const MAX_SCAN = 60
/** Tarama isteklerinin üretilme hızı (istek/sn). */
export const SCAN_RATE = 15
/** Atılan anahtarın ekranda kalma süresi (sanal saniye). */
export const EVICT_DISPLAY_TIME = 1.6
