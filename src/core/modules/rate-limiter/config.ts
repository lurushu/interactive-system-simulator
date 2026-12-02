import type { RateLimiterConfig } from './types'

/** Varsayılan: gelen trafik (15/sn) izin verilen hızdan (10/sn) yüksek, kısa süre sonra reddedilmeler başlar. */
export const DEFAULT_CONFIG: RateLimiterConfig = {
  rps: 15,
  algorithm: 'token-bucket',
  rate: 10,
  burst: 20,
  travelTime: 0.35,
  seed: 7,
}

export const MAX_RPS = 1000
export const MAX_BURST_COUNT = 500
