import { describe, expect, it } from 'vitest'
import { createStrategy, STRATEGY_IDS, type Candidate } from './index'

const make = (specs: Array<[string, number, number]>): Candidate[] =>
  specs.map(([id, weight, load]) => ({ id, weight, load }))

describe('tüm stratejiler', () => {
  it.each(STRATEGY_IDS)('%s: aday yoksa null döner', (id) => {
    expect(createStrategy(id).select([], { clientKey: 1 })).toBeNull()
  })

  it.each(STRATEGY_IDS)('%s: tek aday varsa onu seçer', (id) => {
    const only = make([['a', 1, 0]])
    expect(createStrategy(id).select(only, { clientKey: 1 })?.id).toBe('a')
  })
})

describe('RoundRobin', () => {
  it('sırayla döner', () => {
    const s = createStrategy('round-robin')
    const c = make([['a', 1, 0], ['b', 1, 0], ['c', 1, 0]])
    const picks = Array.from({ length: 6 }, () => s.select(c, { clientKey: 1 })?.id)
    expect(picks).toEqual(['a', 'b', 'c', 'a', 'b', 'c'])
  })
})

describe('LeastConnections', () => {
  it('en az yüklüyü seçer', () => {
    const s = createStrategy('least-connections')
    const c = make([['a', 1, 5], ['b', 1, 2], ['c', 1, 9]])
    expect(s.select(c, { clientKey: 1 })?.id).toBe('b')
  })

  it('eşitlikte ilkini seçer', () => {
    const s = createStrategy('least-connections')
    const c = make([['a', 1, 3], ['b', 1, 3]])
    expect(s.select(c, { clientKey: 1 })?.id).toBe('a')
  })
})

describe('IpHash', () => {
  it('aynı istemci hep aynı sunucuya gider', () => {
    const s = createStrategy('ip-hash')
    const c = make([['a', 1, 0], ['b', 1, 0], ['c', 1, 0]])
    const first = s.select(c, { clientKey: 42 })?.id
    for (let i = 0; i < 10; i++) expect(s.select(c, { clientKey: 42 })?.id).toBe(first)
  })

  it('istemcileri tüm sunuculara dağıtır', () => {
    const s = createStrategy('ip-hash')
    const c = make([['a', 1, 0], ['b', 1, 0], ['c', 1, 0]])
    const seen = new Set<string>()
    for (let k = 1; k <= 30; k++) seen.add(s.select(c, { clientKey: k })!.id)
    expect(seen.size).toBe(3)
  })
})

describe('WeightedRoundRobin', () => {
  it('seçim oranı ağırlıkla orantılıdır', () => {
    const s = createStrategy('weighted-round-robin')
    const c = make([['a', 1, 0], ['b', 1, 0], ['c', 2, 0], ['d', 2, 0]])
    const counts: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 }
    for (let i = 0; i < 60; i++) counts[s.select(c, { clientKey: 1 })!.id]++
    expect(counts).toEqual({ a: 10, b: 10, c: 20, d: 20 })
  })

  it('ağırlıklı sunucu art arda değil, dağılarak seçilir', () => {
    const s = createStrategy('weighted-round-robin')
    const c = make([['a', 1, 0], ['b', 5, 0]])
    const picks = Array.from({ length: 6 }, () => s.select(c, { clientKey: 1 })!.id)
    expect(picks.join('')).toBe('bbabbb') // eşitlikte listedeki ilk aday kazanır
  })
})
