import type { BTreeConfig } from './types'

export const DEFAULT_CONFIG: BTreeConfig = {
  order: 4,
  initialKeys: [10, 20, 5, 6, 12, 30, 7, 17],
  stepInterval: 0.9,
  autoPlay: true,
  seed: 3,
}

/** Arayüzde ve komutlarda kabul edilen anahtar aralığı (düğümde okunaklı kalsın diye). */
export const MIN_KEY = 0
export const MAX_KEY = 999
export const MIN_ORDER = 3
export const MAX_ORDER = 7
/** `insertRandom` ile üretilen anahtarlar bu aralıktan seçilir. */
export const RANDOM_KEY_MAX = 99
export const MAX_RANDOM_COUNT = 50
