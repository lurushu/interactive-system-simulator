import { describe, expect, it } from 'vitest'
import { Rng } from './Rng'

describe('Rng', () => {
  it('aynı seed aynı diziyi üretir', () => {
    const a = new Rng(42)
    const b = new Rng(42)
    expect(Array.from({ length: 5 }, () => a.next())).toEqual(Array.from({ length: 5 }, () => b.next()))
  })

  it('farklı seed farklı dizi üretir', () => {
    expect(new Rng(1).next()).not.toBe(new Rng(2).next())
  })

  it('next [0,1) aralığındadır', () => {
    const rng = new Rng(7)
    for (let i = 0; i < 1000; i++) {
      const v = rng.next()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  it('int uçlar dahil aralıkta kalır ve ikisine de ulaşır', () => {
    const rng = new Rng(3)
    const seen = new Set<number>()
    for (let i = 0; i < 500; i++) seen.add(rng.int(1, 3))
    expect([...seen].sort()).toEqual([1, 2, 3])
  })

  it('exponential örnek ortalaması hedef ortalamaya yakındır', () => {
    const rng = new Rng(11)
    let sum = 0
    const n = 20000
    for (let i = 0; i < n; i++) sum += rng.exponential(0.5)
    expect(sum / n).toBeGreaterThan(0.47)
    expect(sum / n).toBeLessThan(0.53)
  })

  it('pick boş dizide hata verir', () => {
    expect(() => new Rng(1).pick([])).toThrow(RangeError)
  })
})
