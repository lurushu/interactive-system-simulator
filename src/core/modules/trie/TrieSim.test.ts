import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from './config'
import { TrieSim } from './TrieSim'
import type { TrieConfig } from './types'

const make = (over: Partial<TrieConfig> = {}) => new TrieSim({ ...DEFAULT_CONFIG, insertRate: 0, searchRate: 0, initialWords: 0, ...over })
const insertAll = (sim: TrieSim, words: string[]) => words.forEach((word) => sim.dispatch({ type: 'insert', word }))

describe('TrieSim', () => {
  it('ortak önekleri paylaşır: yalnızca yeni harfler için düğüm oluşur', () => {
    const sim = make()
    insertAll(sim, ['car'])
    expect(sim.getSnapshot().nodes).toBe(4) // kök + c,a,r
    sim.dispatch({ type: 'insert', word: 'card' })
    expect(sim.getSnapshot().lastOp?.created).toBe(1)
    sim.dispatch({ type: 'insert', word: 'care' })
    expect(sim.getSnapshot().nodes).toBe(6)
  })

  it('arama: yalnızca tam kelimeleri bulur, önek tek başına kelime değildir', () => {
    const sim = make()
    insertAll(sim, ['card'])
    sim.dispatch({ type: 'search', word: 'card' })
    expect(sim.getSnapshot().lastOp?.found).toBe(true)
    sim.dispatch({ type: 'search', word: 'car' })
    expect(sim.getSnapshot().lastOp?.found).toBe(false)
    sim.dispatch({ type: 'search', word: 'cards' })
    expect(sim.getSnapshot().lastOp?.found).toBe(false)
  })

  it('önek araması o önekle başlayan kelimeleri sıralı döner', () => {
    const sim = make()
    insertAll(sim, ['care', 'car', 'card', 'dog'])
    sim.dispatch({ type: 'prefix', prefix: 'car' })
    expect(sim.getSnapshot().lastOp?.completions).toEqual(['car', 'card', 'care'])
    sim.dispatch({ type: 'prefix', prefix: 'x' })
    expect(sim.getSnapshot().lastOp?.completions).toEqual([])
  })

  it('silme kelimeyi kaldırır ve boş dalı budar ama paylaşılan öneki korur', () => {
    const sim = make()
    insertAll(sim, ['car', 'card'])
    sim.dispatch({ type: 'delete', word: 'card' })
    expect(sim.getSnapshot().words).toBe(1)
    expect(sim.getSnapshot().nodes).toBe(4) // d düğümü budandı, car duruyor
    sim.dispatch({ type: 'delete', word: 'car' })
    expect(sim.getSnapshot().nodes).toBe(1)
    expect(sim.getSnapshot().root.children).toEqual([])
  })

  it('başka kelimenin öneki olan kelime silinince alt dallar korunur', () => {
    const sim = make()
    insertAll(sim, ['car', 'card'])
    sim.dispatch({ type: 'delete', word: 'car' })
    sim.dispatch({ type: 'search', word: 'card' })
    expect(sim.getSnapshot().lastOp?.found).toBe(true)
    expect(sim.getSnapshot().words).toBe(1)
  })

  it('aynı kelimeyi iki kez eklemek sayıyı artırmaz', () => {
    const sim = make()
    insertAll(sim, ['cat', 'cat'])
    expect(sim.getSnapshot().words).toBe(1)
  })

  it('örnek kelimeler yüklenir ve önek paylaşımı > 1 olur', () => {
    const sim = make()
    sim.dispatch({ type: 'loadSample', count: 30 })
    const s = sim.getSnapshot()
    expect(s.words).toBe(30)
    expect(s.sharing).toBeGreaterThan(1)
  })

  it('otomatik ekleme örnek listeyi sırayla tüketir ve biter', () => {
    const sim = make({ insertRate: 20 })
    for (let i = 0; i < 60 * 30; i++) sim.tick(1 / 60)
    expect(sim.getSnapshot().words).toBe(30)
  })

  it('geçersiz kelimeleri reddeder', () => {
    const sim = make()
    expect(() => sim.dispatch({ type: 'insert', word: '' })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'insert', word: 'a1' })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'insert', word: 'abcdefghijk' })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'loadSample', count: 0 })).toThrow(RangeError)
  })
})
