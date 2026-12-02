import { m } from '@/i18n/messages'
import { ALGORITHM_LABELS, type Decision, type LimiterParams, type LimiterState, type RateLimiter } from './Algorithm'

/** Kova `rate` jeton/sn hızıyla dolar (en fazla `burst`). Her istek bir jeton harcar. Ani yükü tolere eder. */
export class TokenBucket implements RateLimiter {
  readonly id = 'token-bucket'
  readonly label = ALGORITHM_LABELS['token-bucket']
  private readonly rate: number
  private readonly capacity: number
  private tokens: number
  private lastRefill = 0

  constructor({ rate, burst }: LimiterParams) {
    this.rate = rate
    this.capacity = burst
    this.tokens = burst // kova dolu başlar
  }

  offer(now: number): Decision {
    this.tokens = this.tokensAt(now)
    this.lastRefill = now
    if (this.tokens < 1) return 'rejected'
    this.tokens -= 1
    return 'allowed'
  }

  advance(): number {
    return 0
  }

  getState(now: number): LimiterState {
    return { level: this.tokensAt(now), capacity: this.capacity, label: m('rl.state.tokens'), meaning: 'available', windowProgress: null }
  }

  private tokensAt(now: number): number {
    return Math.min(this.capacity, this.tokens + (now - this.lastRefill) * this.rate)
  }
}
