import { describe, expect, it } from 'vitest'
import { gridLayout, GRID_STEP, MIN_SCREEN_STEP } from './grid'

describe('gridLayout', () => {
  it('zoom 1\'de aralık dünya aralığına eşittir', () => {
    expect(gridLayout({ x: 0, y: 0, zoom: 1 })).toEqual({ step: GRID_STEP, offsetX: 0, offsetY: 0 })
  })

  it('kaydırma noktaları kaydırır (negatif de olsa ofset 0..step arasında)', () => {
    const g = gridLayout({ x: 30, y: -10, zoom: 1 })
    expect(g.offsetX).toBe(6)
    expect(g.offsetY).toBe(14)
  })

  it('yakınlaşınca aralık büyür', () => {
    expect(gridLayout({ x: 0, y: 0, zoom: 2 }).step).toBe(GRID_STEP * 2)
  })

  it('uzaklaşınca aralık, sıklık sınırının altına inmesin diye katlanır', () => {
    for (const zoom of [0.1, 0.2, 0.25, 0.5]) {
      const { step } = gridLayout({ x: 0, y: 0, zoom })
      expect(step).toBeGreaterThanOrEqual(MIN_SCREEN_STEP)
      // Katlama 2'nin kuvveti olduğundan noktalar hep dünya ızgarasının üzerinde kalır.
      expect(Math.log2(step / (GRID_STEP * zoom))).toBeCloseTo(Math.round(Math.log2(step / (GRID_STEP * zoom))))
    }
  })
})
