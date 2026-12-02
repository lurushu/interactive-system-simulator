import { describe, expect, it } from 'vitest'
import { Camera, MAX_ZOOM, MIN_ZOOM } from './Camera'

describe('Camera', () => {
  it('başlangıçta dönüşümsüzdür', () => {
    const c = new Camera()
    expect(c.isDefault).toBe(true)
    expect(c.toWorld(10, 20)).toEqual({ x: 10, y: 20 })
  })

  it('panBy sahneyi kaydırır', () => {
    const c = new Camera()
    c.panBy(30, -10)
    expect(c.toWorld(30, -10)).toEqual({ x: 0, y: 0 })
    expect(c.isDefault).toBe(false)
  })

  it('zoomAt imlecin altındaki dünya noktasını sabit tutar', () => {
    const c = new Camera()
    c.panBy(40, 25)
    const before = c.toWorld(200, 150)
    c.zoomAt(200, 150, 1.5)
    const after = c.toWorld(200, 150)
    expect(after.x).toBeCloseTo(before.x)
    expect(after.y).toBeCloseTo(before.y)
    expect(c.zoom).toBeCloseTo(1.5)
  })

  it('zoom sınırlar içinde kalır', () => {
    const c = new Camera()
    for (let i = 0; i < 50; i++) c.zoomAt(0, 0, 2)
    expect(c.zoom).toBe(MAX_ZOOM)
    for (let i = 0; i < 50; i++) c.zoomAt(0, 0, 0.5)
    expect(c.zoom).toBe(MIN_ZOOM)
  })

  it('reset başa döndürür', () => {
    const c = new Camera()
    c.panBy(5, 5)
    c.zoomAt(1, 1, 2)
    c.reset()
    expect(c.isDefault).toBe(true)
  })
})
