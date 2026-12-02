/**
 * Kayan zaman penceresinde olay sayar (ör. son 2 saniyedeki tamamlanan istek sayısı).
 * Zaman, simülasyonun sanal zamanıdır.
 */
export class RateWindow {
  private readonly windowSec: number
  private times: number[] = []
  private head = 0

  constructor(windowSec: number) {
    this.windowSec = windowSec
  }

  record(time: number): void {
    this.times.push(time)
  }

  /** Pencere içindeki olay sayısı. */
  count(now: number): number {
    const cutoff = now - this.windowSec
    while (this.head < this.times.length && this.times[this.head] <= cutoff) this.head++
    // Baştaki eski kayıtları ara sıra gerçekten at (her olayda shift() yapmamak için).
    if (this.head > 1024 && this.head * 2 > this.times.length) {
      this.times = this.times.slice(this.head)
      this.head = 0
    }
    return this.times.length - this.head
  }

  /** Olay/saniye. Simülasyonun ilk `windowSec` saniyesinde değer düşük çıkar (pencere dolana kadar). */
  rate(now: number): number {
    return this.count(now) / this.windowSec
  }

  reset(): void {
    this.times = []
    this.head = 0
  }
}

/** Son N örneği tutar; ortalama ve yüzdelik (percentile) hesaplar. */
export class SampleWindow {
  private readonly maxSize: number
  private samples: number[] = []

  constructor(maxSize: number) {
    this.maxSize = maxSize
  }

  push(value: number): void {
    this.samples.push(value)
    if (this.samples.length > this.maxSize) this.samples.shift()
  }

  get size(): number {
    return this.samples.length
  }

  mean(): number {
    if (this.samples.length === 0) return 0
    return this.samples.reduce((a, b) => a + b, 0) / this.samples.length
  }

  /** `p` ∈ [0,1]. En yakın sıra (nearest-rank) yöntemi. Örnek yoksa 0. */
  percentile(p: number): number {
    if (this.samples.length === 0) return 0
    const sorted = [...this.samples].sort((a, b) => a - b)
    const rank = Math.max(1, Math.ceil(p * sorted.length))
    return sorted[rank - 1]
  }

  reset(): void {
    this.samples = []
  }
}
