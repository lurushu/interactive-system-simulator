import { describe, expect, it } from 'vitest'
import { Clock } from './Clock'

describe('Clock', () => {
  it('hız çarpanını uygular ve zamanı biriktirir', () => {
    const clock = new Clock()
    clock.speed = 2
    expect(clock.advance(0.5)).toBe(1)
    expect(clock.advance(0.25)).toBe(0.5)
    expect(clock.time).toBe(1.5)
  })

  it('duraklatılmışken zaman ilerlemez', () => {
    const clock = new Clock()
    clock.paused = true
    expect(clock.advance(1)).toBe(0)
    expect(clock.time).toBe(0)
  })

  it('geçersiz hızı reddeder', () => {
    const clock = new Clock()
    expect(() => (clock.speed = -1)).toThrow(RangeError)
    expect(() => (clock.speed = NaN)).toThrow(RangeError)
  })

  it('reset zamanı sıfırlar, hızı korur', () => {
    const clock = new Clock()
    clock.speed = 4
    clock.advance(1)
    clock.reset()
    expect(clock.time).toBe(0)
    expect(clock.speed).toBe(4)
  })
})
