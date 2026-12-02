import { describe, expect, it } from 'vitest'
import { EpisodeTracker } from './episodes'

describe('EpisodeTracker', () => {
  it('ilk olay dönemi başlatır, devamı başlatmaz', () => {
    const t = new EpisodeTracker(1)
    expect(t.hit('a', 0)).toBe(true)
    expect(t.hit('a', 0.2)).toBe(false)
    expect(t.hit('a', 0.4)).toBe(false)
  })

  it('sessizlik süresi dolunca dönemi olay sayısıyla kapatır', () => {
    const t = new EpisodeTracker(1)
    t.hit('a', 0)
    t.hit('a', 0.5)
    expect(t.expire(1.4)).toEqual([]) // son olaydan 0.9 sn
    expect(t.expire(1.6)).toEqual([{ key: 'a', count: 2 }])
    expect(t.expire(9)).toEqual([]) // bir kez kapanır
  })

  it('kapanan dönemden sonraki olay yeni dönem başlatır', () => {
    const t = new EpisodeTracker(1)
    t.hit('a', 0)
    t.expire(5)
    expect(t.hit('a', 6)).toBe(true)
  })

  it('anahtarlar bağımsızdır', () => {
    const t = new EpisodeTracker(1)
    t.hit('a', 0)
    t.hit('b', 1.5)
    expect(t.expire(2)).toEqual([{ key: 'a', count: 1 }])
    expect(t.hit('b', 2)).toBe(false)
  })

  it('reset tüm dönemleri siler', () => {
    const t = new EpisodeTracker(1)
    t.hit('a', 0)
    t.reset()
    expect(t.hit('a', 0)).toBe(true)
  })
})
