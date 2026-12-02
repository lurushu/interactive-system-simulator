import { describe, expect, it } from 'vitest'
import { ALGORITHM_IDS, createLimiter, type RateLimiter } from './index'

/** `now` anında n istek gönderir, kararları döner. */
const offerMany = (l: RateLimiter, now: number, n: number) => Array.from({ length: n }, () => l.offer(now))
const count = (decisions: string[], d: string) => decisions.filter((x) => x === d).length

describe('tüm algoritmalar', () => {
  it.each(ALGORITHM_IDS)('%s: boştayken ilk istek geçer', (id) => {
    expect(createLimiter(id, { rate: 10, burst: 5 }).offer(0)).toBe('allowed')
  })

  it.each(ALGORITHM_IDS)('%s: durum kapasiteyi aşmaz', (id) => {
    const l = createLimiter(id, { rate: 10, burst: 5 })
    offerMany(l, 0, 50)
    const s = l.getState(0)
    expect(s.level).toBeLessThanOrEqual(s.capacity)
    expect(s.level).toBeGreaterThanOrEqual(0)
  })
})

describe('TokenBucket', () => {
  it('dolu kova burst kadar anında geçirir, sonrasını reddeder', () => {
    const d = offerMany(createLimiter('token-bucket', { rate: 1, burst: 5 }), 0, 8)
    expect(count(d, 'allowed')).toBe(5)
    expect(count(d, 'rejected')).toBe(3)
  })

  it('jeton rate hızıyla dolar ve kapasiteyi aşmaz', () => {
    const l = createLimiter('token-bucket', { rate: 2, burst: 5 })
    offerMany(l, 0, 5) // kova boş
    expect(l.offer(0.25)).toBe('rejected') // 0.5 jeton
    expect(l.offer(0.5)).toBe('allowed') // 1 jeton
    expect(l.getState(1000).level).toBe(5) // uzun beklemede kapasiteyle sınırlı
  })
})

describe('LeakyBucket', () => {
  it('fazlayı kuyruğa alır, kuyruk dolunca reddeder', () => {
    const d = offerMany(createLimiter('leaky-bucket', { rate: 10, burst: 3 }), 0, 5)
    expect(d).toEqual(['allowed', 'queued', 'queued', 'queued', 'rejected'])
  })

  it('kuyruğu sabit hızla boşaltır', () => {
    const l = createLimiter('leaky-bucket', { rate: 10, burst: 3 }) // 0.1 sn aralık
    offerMany(l, 0, 4) // 1 geçti, 3 kuyrukta
    expect(l.advance(0.05)).toBe(0)
    expect(l.advance(0.1)).toBe(1)
    expect(l.advance(0.35)).toBe(2) // 0.2 ve 0.3'te
    expect(l.getState(0.35).level).toBe(0)
  })

  it('boştayken gelen istek bekletilmeden geçer', () => {
    const l = createLimiter('leaky-bucket', { rate: 10, burst: 3 })
    l.offer(0)
    expect(l.offer(5)).toBe('allowed')
  })
})

describe('FixedWindow', () => {
  it('pencere başına burst kadar geçirir, yeni pencerede sıfırlar', () => {
    const l = createLimiter('fixed-window', { rate: 10, burst: 10 }) // pencere 1 sn
    expect(count(offerMany(l, 0.1, 15), 'allowed')).toBe(10)
    expect(count(offerMany(l, 1.1, 15), 'allowed')).toBe(10)
  })

  it('pencere sınırında kısa sürede 2× yük geçer', () => {
    const l = createLimiter('fixed-window', { rate: 10, burst: 10 })
    const before = offerMany(l, 0.95, 10)
    const after = offerMany(l, 1.0, 10)
    expect(count([...before, ...after], 'allowed')).toBe(20)
  })

  it('pencere ilerlemesini bildirir', () => {
    const l = createLimiter('fixed-window', { rate: 10, burst: 10 })
    expect(l.getState(0.25).windowProgress).toBeCloseTo(0.25)
  })
})

describe('SlidingWindow', () => {
  it('pencere sınırında 2× yükü engeller', () => {
    const l = createLimiter('sliding-window', { rate: 10, burst: 10 })
    const before = offerMany(l, 0.95, 10)
    const after = offerMany(l, 1.0, 10)
    expect(count([...before, ...after], 'allowed')).toBe(10)
  })

  it('eski istekler pencereden çıkınca kota geri gelir', () => {
    const l = createLimiter('sliding-window', { rate: 10, burst: 10 })
    offerMany(l, 0, 10)
    expect(l.offer(0.5)).toBe('rejected')
    expect(l.offer(1.01)).toBe('allowed')
  })
})
