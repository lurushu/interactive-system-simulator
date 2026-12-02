import { describe, expect, it } from 'vitest'
import { RING_SIZE, hash32, ringPosition } from './hash'
import { HashRing } from './HashRing'

describe('hash', () => {
  it('deterministiktir ve 0..359 aralığındadır', () => {
    expect(hash32('abc')).toBe(hash32('abc'))
    for (let i = 0; i < 500; i++) {
      const p = ringPosition(`k${i}`)
      expect(p).toBeGreaterThanOrEqual(0)
      expect(p).toBeLessThan(RING_SIZE)
    }
  })
})

describe('HashRing', () => {
  it('boş çemberde lookup null döner', () => {
    expect(new HashRing(3).lookup(10)).toBeNull()
  })

  it('her sunucu için sanal düğüm sayısı kadar düğüm oluşur, hepsi benzersiz açıdadır', () => {
    const ring = new HashRing(5)
    ;['a', 'b', 'c'].forEach((id) => ring.addServer(id))
    const nodes = ring.nodesSorted()
    expect(nodes).toHaveLength(15)
    expect(new Set(nodes.map((n) => n.angle)).size).toBe(15)
    expect(nodes.every((n, i) => i === 0 || nodes[i - 1].angle < n.angle)).toBe(true)
  })

  it('saat yönünde ilk düğümü bulur; tam üstündeyse o düğümü, sona geçince başa sarar', () => {
    const ring = new HashRing(1)
    ring.addServer('a')
    ring.addServer('b')
    const [first, second] = ring.nodesSorted()
    expect(ring.lookup(first.angle)).toEqual(first)
    expect(ring.lookup(first.angle + 1)).toEqual(second)
    expect(ring.lookup((second.angle + 1) % RING_SIZE)).toEqual(first) // sarma
  })

  it('sunucu eklenince yalnızca yeni sunucuya anahtar geçer (diğerleri yer değiştirmez)', () => {
    const ring = new HashRing(4)
    ;['a', 'b', 'c'].forEach((id) => ring.addServer(id))
    const owner = (a: number) => ring.lookup(a)!.serverId
    const before = Array.from({ length: RING_SIZE }, (_, a) => owner(a))
    ring.addServer('d')
    for (let a = 0; a < RING_SIZE; a++) {
      const now = owner(a)
      if (now !== before[a]) expect(now).toBe('d')
    }
  })

  it('sunucu çıkarılınca yalnızca onun anahtarları el değiştirir', () => {
    const ring = new HashRing(4)
    ;['a', 'b', 'c', 'd'].forEach((id) => ring.addServer(id))
    const owner = (a: number) => ring.lookup(a)!.serverId
    const before = Array.from({ length: RING_SIZE }, (_, a) => owner(a))
    ring.removeServer('b')
    for (let a = 0; a < RING_SIZE; a++) {
      if (before[a] !== 'b') expect(owner(a)).toBe(before[a])
      else expect(owner(a)).not.toBe('b')
    }
  })

  it('ekle-çıkar eski düzeni geri getirir (konumlar kararlı)', () => {
    const ring = new HashRing(3)
    ;['a', 'b'].forEach((id) => ring.addServer(id))
    const snapshot = JSON.stringify(ring.nodesSorted())
    ring.addServer('c')
    ring.removeServer('c')
    expect(JSON.stringify(ring.nodesSorted())).toBe(snapshot)
  })

  it('sanal düğüm sayısı artınca mevcut düğümler yerinde kalır, azalınca en yüksek indeksliler gider', () => {
    const ring = new HashRing(2)
    ring.addServer('a')
    const original = ring.nodesSorted().map((n) => n.angle)
    ring.setVirtualNodes(5)
    expect(ring.nodesSorted()).toHaveLength(5)
    for (const angle of original) expect(ring.nodesSorted().some((n) => n.angle === angle)).toBe(true)
    ring.setVirtualNodes(2)
    expect(ring.nodesSorted().map((n) => n.angle).sort((x, y) => x - y)).toEqual([...original].sort((x, y) => x - y))
  })

  it('geçersiz girdileri reddeder', () => {
    expect(() => new HashRing(0)).toThrow(RangeError)
    const ring = new HashRing(1)
    ring.addServer('a')
    expect(() => ring.addServer('a')).toThrow()
    expect(() => ring.removeServer('zz')).toThrow()
    expect(() => ring.setVirtualNodes(361)).toThrow(RangeError)
  })

  it('çakışan açılar bir sonraki boş dereceye kayar (360 düğümü doldurabilir)', () => {
    const ring = new HashRing(60)
    for (let i = 0; i < 6; i++) ring.addServer(`s${i}`)
    expect(new Set(ring.nodesSorted().map((n) => n.angle)).size).toBe(360)
  })
})
