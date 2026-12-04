import { describe, expect, it } from 'vitest'
import { buildHash, parseHash } from './urlState'

describe('urlState', () => {
  it('buildHash ve parseHash birbirinin tersidir', () => {
    const state = { module: 'raft', scenario: 'quorum-loss', compare: true }
    expect(parseHash(buildHash(state))).toEqual(state)
  })

  it('boş durum boş hash üretir', () => {
    expect(buildHash({ module: null, scenario: null, compare: false })).toBe('')
  })

  it('modül yoksa senaryo ve karşılaştırma yazılmaz', () => {
    expect(buildHash({ module: null, scenario: 'x', compare: true })).toBe('')
  })

  it('# işaretsiz ve bozuk girdiyi tolere eder', () => {
    expect(parseHash('module=btree')).toEqual({ module: 'btree', scenario: null, compare: false })
    expect(parseHash('#%%%&&=')).toEqual({ module: null, scenario: null, compare: false })
    expect(parseHash('')).toEqual({ module: null, scenario: null, compare: false })
  })
})
