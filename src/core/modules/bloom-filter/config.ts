import type { BloomConfig } from './types'

export const DEFAULT_CONFIG: BloomConfig = {
  bits: 128,
  hashes: 3,
  insertRate: 3,
  queryRate: 6,
  memberQueryShare: 0.2,
  seed: 21,
}

export const MAX_BITS = 512
export const MIN_BITS = 16
export const MAX_HASHES = 10
export const MAX_RATE = 100
export const MAX_BATCH = 500
