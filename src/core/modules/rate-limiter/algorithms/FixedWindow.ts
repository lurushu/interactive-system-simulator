import { m } from '@/i18n/messages'
import { ALGORITHM_LABELS, type Decision, type LimiterParams, type LimiterState, type RateLimiter } from './Algorithm'

/**
 * Zamanı sabit pencerelere böler; her pencerede en fazla `burst` istek geçer.
 * Pencere uzunluğu `burst / rate` olduğundan uzun vadeli hız `rate`'tir.
 * Zayıf yanı: pencere sınırında art arda iki pencerenin kotası birleşip 2× yük geçebilir.
 */
export class FixedWindow implements RateLimiter {
  readonly id = 'fixed-window'
  readonly label = ALGORITHM_LABELS['fixed-window']
  private readonly windowSec: number
  private readonly limit: number
  private windowStart = 0
  private count = 0

  constructor({ rate, burst }: LimiterParams) {
    this.windowSec = burst / rate
    this.limit = burst
  }

  offer(now: number): Decision {
    this.roll(now)
    if (this.count >= this.limit) return 'rejected'
    this.count++
    return 'allowed'
  }

  advance(): number {
    return 0
  }

  getState(now: number): LimiterState {
    this.roll(now)
    return {
      level: this.count,
      capacity: this.limit,
      label: m('rl.state.requests'),
      meaning: 'used',
      windowProgress: (now - this.windowStart) / this.windowSec,
    }
  }

  /** `now` yeni bir pencereye düştüyse sayacı sıfırlar. */
  private roll(now: number): void {
    const start = Math.floor(now / this.windowSec) * this.windowSec
    if (start > this.windowStart) {
      this.windowStart = start
      this.count = 0
    }
  }
}
