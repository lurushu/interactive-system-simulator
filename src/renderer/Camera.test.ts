import { describe, expect, it } from 'vitest'
import { Camera, MAX_FIT_ZOOM, MAX_ZOOM, MIN_ZOOM } from './Camera'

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

describe('Camera.fitToView', () => {
  const bounds = { x: 0, y: 0, width: 400, height: 200 }

  it('geniş sahnede yüksekliğe göre sığdırır ve yatayda ortalar', () => {
    const c = new Camera()
    c.fitToView(bounds, { width: 1000, height: 300 })
    expect(c.zoom).toBeCloseTo(1.5) // 300/200 sınırlayıcı, 1000/400 değil
    // Sınırlar ekranın tam ortasına gelir.
    const center = { x: c.x + (bounds.width * c.zoom) / 2, y: c.y + (bounds.height * c.zoom) / 2 }
    expect(center.x).toBeCloseTo(500)
    expect(center.y).toBeCloseTo(150)
  })

  it('dünya noktaları görünür alanın içinde kalır', () => {
    const c = new Camera()
    c.fitToView(bounds, { width: 600, height: 500 }, { top: 50, right: 20, bottom: 30, left: 20 })
    const corners = [
      c.toWorld(20, 50), // görünür alanın sol üstü
      c.toWorld(580, 470), // sağ altı
    ]
    expect(corners[0].x).toBeLessThanOrEqual(bounds.x + 1e-9)
    expect(corners[1].x).toBeGreaterThanOrEqual(bounds.x + bounds.width - 1e-9)
    expect(corners[0].y).toBeLessThanOrEqual(bounds.y + 1e-9)
    expect(corners[1].y).toBeGreaterThanOrEqual(bounds.y + bounds.height - 1e-9)
  })

  it('küçük diyagramı MAX_FIT_ZOOM üstüne büyütmez', () => {
    const c = new Camera()
    c.fitToView({ x: 0, y: 0, width: 10, height: 10 }, { width: 2000, height: 2000 })
    expect(c.zoom).toBe(MAX_FIT_ZOOM)
  })

  it('çok büyük diyagramı MIN_ZOOM altına küçültmez', () => {
    const c = new Camera()
    c.fitToView({ x: 0, y: 0, width: 1e6, height: 1e6 }, { width: 500, height: 500 })
    expect(c.zoom).toBe(MIN_ZOOM)
  })

  it('sınırın başlangıcı sıfır olmayınca da ortalar', () => {
    const c = new Camera()
    c.fitToView({ x: -100, y: -50, width: 200, height: 100 }, { width: 400, height: 200 })
    const center = c.toWorld(200, 100)
    expect(center.x).toBeCloseTo(0)
    expect(center.y).toBeCloseTo(0)
  })

  it('geçersiz sınır veya sığacak alan yoksa kamerayı sıfırlar', () => {
    const c = new Camera()
    c.panBy(9, 9)
    c.fitToView({ x: 0, y: 0, width: 0, height: 10 }, { width: 100, height: 100 })
    expect(c.isDefault).toBe(true)
    c.panBy(9, 9)
    c.fitToView(bounds, { width: 50, height: 50 }, { top: 30, right: 0, bottom: 30, left: 0 })
    expect(c.isDefault).toBe(true)
  })
})
