import { describe, expect, it } from 'vitest'
import { Cache } from './Cache'

const keys = (c: Cache) => c.ordered().map((e) => e.key)

describe('Cache: genel', () => {
  it('miss false, put sonrası hit true; ilk put tahliye etmez', () => {
    const c = new Cache(2, 'lru')
    expect(c.get(1)).toBe(false)
    expect(c.put(1)).toBeNull()
    expect(c.get(1)).toBe(true)
    expect(c.size).toBe(1)
  })

  it('var olan anahtarı put etmek tahliye yapmaz ve boyutu artırmaz', () => {
    const c = new Cache(2, 'lru')
    c.put(1)
    c.put(2)
    expect(c.put(1)).toBeNull()
    expect(c.size).toBe(2)
  })

  it('geçersiz kapasiteyi reddeder', () => {
    expect(() => new Cache(0, 'lru')).toThrow(RangeError)
    expect(() => new Cache(2.5, 'lfu')).toThrow(RangeError)
  })

  it('kapasite küçülünce kurbanlar sırayla atılır, büyüyünce hiçbir şey atılmaz', () => {
    const c = new Cache(4, 'lru')
    ;[1, 2, 3, 4].forEach((k) => c.put(k))
    expect(c.resize(2)).toEqual([1, 2])
    expect(keys(c)).toEqual([3, 4])
    expect(c.resize(5)).toEqual([])
  })

  it('politika değişince önbellek boşalır', () => {
    const c = new Cache(3, 'lru')
    c.put(1)
    c.setPolicy('lfu')
    expect(c.size).toBe(0)
    expect(c.policyId).toBe('lfu')
  })
})

describe('LRU', () => {
  it('en uzun süredir kullanılmayanı atar', () => {
    const c = new Cache(3, 'lru')
    ;[1, 2, 3].forEach((k) => c.put(k))
    c.get(1) // 1 yenilendi, en eski 2
    expect(c.put(4)).toBe(2)
    expect(keys(c)).toEqual([3, 1, 4])
  })

  it('sıra: ilk eleman bir sonraki kurbandır', () => {
    const c = new Cache(3, 'lru')
    ;[1, 2, 3].forEach((k) => c.put(k))
    expect(keys(c)[0]).toBe(1)
    c.get(1)
    expect(keys(c)[0]).toBe(2)
  })
})

describe('LFU', () => {
  it('en az erişileni atar', () => {
    const c = new Cache(3, 'lfu')
    ;[1, 2, 3].forEach((k) => c.put(k))
    c.get(1)
    c.get(1)
    c.get(3)
    expect(c.put(4)).toBe(2) // 2 yalnızca ilk eklemeyle erişildi
  })

  it('eşit sıklıkta en eskisini atar', () => {
    const c = new Cache(2, 'lfu')
    c.put(1)
    c.put(2)
    expect(c.put(3)).toBe(1)
  })

  it('sayaç, önbellekte kaldığı sürede erişimleri sayar', () => {
    const c = new Cache(2, 'lfu')
    c.put(1)
    c.get(1)
    c.get(1)
    expect(c.ordered().find((e) => e.key === 1)!.count).toBe(3)
  })
})

describe('LRU ve LFU farkı: tarama', () => {
  function run(policy: 'lru' | 'lfu') {
    const c = new Cache(4, policy)
    ;[1, 2, 3, 4].forEach((k) => c.put(k))
    for (let i = 0; i < 5; i++) [1, 2].forEach((k) => c.get(k)) // sıcak: 1 ve 2
    for (let k = 10; k < 20; k++) c.put(k) // 10 farklı anahtarlık tarama
    return c
  }

  it('LRU tarama sonrası sıcak anahtarları kaybeder', () => {
    const c = run('lru')
    expect(c.has(1) || c.has(2)).toBe(false)
  })

  it('LFU sıcak anahtarları korur', () => {
    const c = run('lfu')
    expect(c.has(1) && c.has(2)).toBe(true)
  })
})
