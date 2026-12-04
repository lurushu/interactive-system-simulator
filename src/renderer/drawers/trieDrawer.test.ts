import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '@/core/modules/trie/config'
import { TrieSim } from '@/core/modules/trie/TrieSim'
import { fakeContext, testTheme, testT } from '../testUtils'
import { layoutTrie, trieDrawer } from './trieDrawer'

const view = { width: 900, height: 500, theme: testTheme, t: testT }

describe('layoutTrie', () => {
  const build = (words: string[]) => {
    const sim = new TrieSim({ ...DEFAULT_CONFIG, initialWords: 0, insertRate: 0, searchRate: 0 })
    for (const word of words) sim.dispatch({ type: 'insert', word })
    return layoutTrie(sim.getSnapshot().root)
  }

  it('her yaprak ayrı bir sütuna yerleşir', () => {
    const { placed } = build(['ab', 'ac', 'b'])
    const leaves = placed.filter((p) => p.node.children.length === 0)
    expect(leaves).toHaveLength(3)
    expect(new Set(leaves.map((p) => p.pos.x)).size).toBe(3)
  })

  it('iç düğüm, ilk ve son çocuğunun ortasında durur', () => {
    const { placed } = build(['ab', 'ac', 'ad'])
    const parent = placed.find((p) => p.node.char === 'a')!
    const kids = placed.filter((p) => p.parent === parent.pos)
    expect(kids).toHaveLength(3)
    expect(parent.pos.x).toBeCloseTo((kids[0].pos.x + kids[2].pos.x) / 2)
  })

  it('derinlik en uzun kelimenin uzunluğudur', () => {
    expect(build(['a', 'abcd']).depth).toBe(4)
  })
})

describe('trieDrawer', () => {
  it('ekleme, önek araması, silme ve boş ağaçta hata vermeden çizer', () => {
    const sim = new TrieSim({ ...DEFAULT_CONFIG, insertRate: 3, searchRate: 3 })
    const { ctx, calls } = fakeContext()
    for (let i = 0; i < 600; i++) {
      if (i === 300) sim.dispatch({ type: 'delete', word: 'car' })
      sim.tick(1 / 60)
      trieDrawer.draw(ctx, sim.getSnapshot(), view)
    }
    sim.dispatch({ type: 'clear' })
    expect(() => trieDrawer.draw(ctx, sim.getSnapshot(), view)).not.toThrow()
    expect(calls).toContain('arc')
  })

  it('sınırlar ağaç büyüdükçe genişler', () => {
    const small = new TrieSim({ ...DEFAULT_CONFIG, initialWords: 2, insertRate: 0, searchRate: 0 })
    const large = new TrieSim({ ...DEFAULT_CONFIG, initialWords: 30, insertRate: 0, searchRate: 0 })
    const w = (s: TrieSim) => trieDrawer.getBounds!(s.getSnapshot(), view)!.width
    expect(w(large)).toBeGreaterThan(w(small))
  })
})
