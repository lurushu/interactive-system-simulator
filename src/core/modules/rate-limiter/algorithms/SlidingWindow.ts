import { m } from '@/i18n/messages'
import { ALGORITHM_LABELS, type Decision, type LimiterParams, type LimiterState, type RateLimiter } from './Algorithm'

/**
 * Sliding window log: son `burst / rate` saniyedeki isteklerin zaman damgasını tutar;
 * pencere içindeki sayı `burst`'ü aşarsa reddeder. Pencere sınırı yoktur, bu yüzden
 * Fixed Window'daki 2× patlama olmaz. Bedeli: istek başına bellek.
 */
export class SlidingWindow implements RateLimiter {
  readonly id = 'sliding-window'
  readonly label = ALGORITHM_LABELS['sliding-window']
  private readonly windowSec: number
  private readonly limit: number
  private times: number[] = []

  constructor({ rate, burst }: LimiterParams) {
    this.windowSec = burst / rate
    this.limit = burst
  }

  offer(now: number): Decision {
    this.prune(now)
    if (this.times.length >= this.limit) return 'rejected'
    this.times.push(now)
    return 'allowed'
  }

  advance(): number {
    return 0
  }

  getState(now: number): LimiterState {
    this.prune(now)
    return { level: this.times.length, capacity: this.limit, label: m('rl.state.requests'), meaning: 'used', windowProgress: null }
  }

  private prune(now: number): void {
    const cutoff = now - this.windowSec
    let i = 0
    while (i < this.times.length && this.times[i] <= cutoff) i++
    if (i > 0) this.times = this.times.slice(i)
  }
}
