import { m } from '@/i18n/messages'
import { ALGORITHM_LABELS, type Decision, type LimiterParams, type LimiterState, type RateLimiter } from './Algorithm'

/**
 * Kuyruk gibi çalışır: istekler en fazla `burst` uzunluğundaki kuyruğa girer ve
 * sabit `rate` hızıyla sızar. Çıkış hızı hep düzgündür; ani yük bekletilir, kuyruk dolarsa reddedilir.
 */
export class LeakyBucket implements RateLimiter {
  readonly id = 'leaky-bucket'
  readonly label = ALGORITHM_LABELS['leaky-bucket']
  private readonly interval: number
  private readonly capacity: number
  private queued = 0
  /** Bir sonraki isteğin geçebileceği en erken an. */
  private nextRelease = 0

  constructor({ rate, burst }: LimiterParams) {
    this.interval = 1 / rate
    this.capacity = burst
  }

  offer(now: number): Decision {
    if (this.queued === 0 && now >= this.nextRelease) {
      this.nextRelease = now + this.interval
      return 'allowed'
    }
    if (this.queued >= this.capacity) return 'rejected'
    this.queued++
    return 'queued'
  }

  advance(now: number): number {
    let released = 0
    while (this.queued > 0 && now >= this.nextRelease) {
      this.queued--
      this.nextRelease += this.interval
      released++
    }
    return released
  }

  getState(): LimiterState {
    return { level: this.queued, capacity: this.capacity, label: m('rl.state.queue'), meaning: 'used', windowProgress: null }
  }
}
