/**
 * Seed'li sözde rastgele sayı üreteci (mulberry32).
 * Aynı seed → aynı dizi; testler ve "tekrar oynat" bu sayede deterministik olur.
 */
export class Rng {
  private state: number

  constructor(seed: number) {
    this.state = seed >>> 0
  }

  /** [0, 1) aralığında sayı. */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0
    let t = this.state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  /** [min, max] aralığında (uçlar dahil) tamsayı. */
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1))
  }

  /** Ortalaması `mean` olan üstel dağılımdan örnek (varış aralığı, servis süresi için). */
  exponential(mean: number): number {
    return -Math.log(1 - this.next()) * mean
  }

  /** `probability` olasılıkla true. */
  chance(probability: number): boolean {
    return this.next() < probability
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new RangeError('Boş dizi')
    return items[this.int(0, items.length - 1)]
  }
}
