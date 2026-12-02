import { describe, expect, it } from 'vitest'
import { RateWindow, SampleWindow } from './stats'

describe('RateWindow', () => {
  it('yalnızca pencere içindeki olayları sayar', () => {
    const w = new RateWindow(2)
    w.record(0.1)
    w.record(1.0)
    w.record(2.5)
    expect(w.count(2.6)).toBe(2) // 0.1 pencere dışında (2.6 - 2 = 0.6)
    expect(w.rate(2.6)).toBe(1)
  })

  it('reset temizler', () => {
    const w = new RateWindow(1)
    w.record(0.5)
    w.reset()
    expect(w.count(0.6)).toBe(0)
  })

  it('çok olayda da doğru sayar (iç temizlik sonrası)', () => {
    const w = new RateWindow(1000) // tam sayı zamanlar: kayan nokta belirsizliği yok
    for (let i = 0; i < 5000; i++) w.record(i)
    expect(w.count(4999)).toBe(1000) // pencere (3999, 4999]
  })
})

describe('SampleWindow', () => {
  it('ortalama ve yüzdelik hesaplar', () => {
    const s = new SampleWindow(100)
    for (let i = 1; i <= 100; i++) s.push(i)
    expect(s.mean()).toBe(50.5)
    expect(s.percentile(0.95)).toBe(95)
  })

  it('en fazla maxSize örnek tutar (eskiyi atar)', () => {
    const s = new SampleWindow(3)
    ;[1, 2, 3, 4].forEach((v) => s.push(v))
    expect(s.size).toBe(3)
    expect(s.mean()).toBe(3)
  })

  it('örnek yokken 0 döner', () => {
    const s = new SampleWindow(5)
    expect(s.mean()).toBe(0)
    expect(s.percentile(0.95)).toBe(0)
  })
})
