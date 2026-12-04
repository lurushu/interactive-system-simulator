import { describe, expect, it } from 'vitest'
import { pinchStep } from './pinch'

describe('pinchStep', () => {
  it('parmaklar açılınca yakınlaştırır', () => {
    const s = pinchStep([{ x: 90, y: 100 }, { x: 110, y: 100 }], [{ x: 80, y: 100 }, { x: 120, y: 100 }])
    expect(s.factor).toBeCloseTo(2)
    expect(s.center).toEqual({ x: 100, y: 100 })
    expect(s.dx).toBe(0)
  })

  it('parmaklar kapanınca uzaklaştırır', () => {
    const s = pinchStep([{ x: 0, y: 0 }, { x: 100, y: 0 }], [{ x: 25, y: 0 }, { x: 75, y: 0 }])
    expect(s.factor).toBeCloseTo(0.5)
  })

  it('birlikte kayan parmaklar yalnızca kaydırır', () => {
    const s = pinchStep([{ x: 0, y: 0 }, { x: 100, y: 0 }], [{ x: 10, y: 20 }, { x: 110, y: 20 }])
    expect(s.factor).toBeCloseTo(1)
    expect(s.dx).toBe(10)
    expect(s.dy).toBe(20)
  })

  it('üst üste parmaklarda yakınlaştırma uygulanmaz', () => {
    const s = pinchStep([{ x: 5, y: 5 }, { x: 5, y: 5 }], [{ x: 0, y: 0 }, { x: 50, y: 0 }])
    expect(s.factor).toBe(1)
  })
})
