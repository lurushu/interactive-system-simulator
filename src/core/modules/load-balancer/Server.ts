import type { Rng } from '@/core/engine/Rng'
import type { ServerConfig } from './types'

export interface Job {
  packetId: number
  /** İsteğin istemciden çıktığı sanal zaman (uçtan uca gecikme için). */
  createdAt: number
  /** Kalan servis süresi. İşlenmeye başlayınca atanır. */
  remaining: number
}

/** Sınırlı kapasiteli ve kuyruklu tek bir backend sunucusu. */
export class Server {
  readonly id: string
  readonly label: string
  readonly capacity: number
  readonly queueLimit: number
  readonly meanServiceTime: number
  weight: number
  healthy = true
  served = 0
  dropped = 0
  private processing: Job[] = []
  private queue: Job[] = []

  constructor(config: ServerConfig) {
    this.id = config.id
    this.label = config.label
    this.capacity = config.capacity
    this.queueLimit = config.queueLimit
    this.meanServiceTime = config.meanServiceTime
    this.weight = config.weight
  }

  get active(): number {
    return this.processing.length
  }

  get queued(): number {
    return this.queue.length
  }

  /** İşlenen + bekleyen. */
  get load(): number {
    return this.processing.length + this.queue.length
  }

  /** İsteği kuyruğa alır. Sunucu sağlıksızsa veya kuyruk doluysa reddeder. */
  accept(packetId: number, createdAt: number): boolean {
    if (!this.healthy || this.load >= this.capacity + this.queueLimit) {
      this.dropped++
      return false
    }
    this.queue.push({ packetId, createdAt, remaining: 0 })
    return true
  }

  /** `dt` saniye ilerletir; bu sürede biten işleri döner. */
  tick(dt: number, rng: Rng): Job[] {
    const finished: Job[] = []
    const stillRunning: Job[] = []
    for (const job of this.processing) {
      job.remaining -= dt
      if (job.remaining <= 0) finished.push(job)
      else stillRunning.push(job)
    }
    this.processing = stillRunning
    this.served += finished.length

    // Boşalan yuvalara kuyruktan iş al.
    while (this.processing.length < this.capacity && this.queue.length > 0) {
      const next = this.queue.shift()!
      next.remaining = rng.exponential(this.meanServiceTime)
      this.processing.push(next)
    }
    return finished
  }

  /** İş ve sayaçları temizler; ağırlık ve sağlık ayarı korunur. */
  resetState(): void {
    this.processing = []
    this.queue = []
    this.served = 0
    this.dropped = 0
  }
}
