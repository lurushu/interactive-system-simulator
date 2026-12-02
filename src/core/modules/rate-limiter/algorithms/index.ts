import type { AlgorithmId, LimiterParams, RateLimiter } from './Algorithm'
import { FixedWindow } from './FixedWindow'
import { LeakyBucket } from './LeakyBucket'
import { SlidingWindow } from './SlidingWindow'
import { TokenBucket } from './TokenBucket'

export * from './Algorithm'

/** Her çağrıda taze (boş / dolu başlangıç durumlu) bir sınırlayıcı üretir. */
export function createLimiter(id: AlgorithmId, params: LimiterParams): RateLimiter {
  switch (id) {
    case 'token-bucket':
      return new TokenBucket(params)
    case 'leaky-bucket':
      return new LeakyBucket(params)
    case 'fixed-window':
      return new FixedWindow(params)
    case 'sliding-window':
      return new SlidingWindow(params)
  }
}
