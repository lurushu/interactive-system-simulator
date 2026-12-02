import { describe, expect, it } from 'vitest'
import { stepSpeed } from './speeds'

describe('stepSpeed', () => {
  it('sıradaki hıza geçer', () => {
    expect(stepSpeed(1, 1)).toBe(2)
    expect(stepSpeed(1, -1)).toBe(0.5)
  })

  it('uçlarda yerinde kalır', () => {
    expect(stepSpeed(4, 1)).toBe(4)
    expect(stepSpeed(0.25, -1)).toBe(0.25)
  })

  it('listede olmayan bir hızdan en yakın üst/alt hıza gider', () => {
    expect(stepSpeed(1.5, 1)).toBe(2)
    expect(stepSpeed(1.5, -1)).toBe(1)
  })
})
