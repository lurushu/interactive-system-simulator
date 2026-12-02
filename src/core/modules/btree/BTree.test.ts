import { describe, expect, it } from 'vitest'
import { Rng } from '@/core/engine/Rng'
import { BTree } from './BTree'
import type { StepKind, Trace } from './types'

const kinds = (t: Trace): StepKind[] => t.frames.map((f) => f.kind)
const build = (order: number, keys: number[]): BTree => {
  const tree = new BTree(order)
  keys.forEach((k) => tree.insert(k, false))
  return tree
}
/** Ağacı iç içe dizi olarak yazar: [[1],2,[3]] gibi okunabilir karşılaştırma için. */
const shape = (t: BTree): unknown => {
  const walk = (n: NonNullable<ReturnType<BTree['snapshot']>>): unknown =>
    n.children.length === 0 ? n.keys : { keys: n.keys, children: n.children.map(walk) }
  const s = t.snapshot()
  return s ? walk(s) : null
}

describe('BTree: ekleme', () => {
  it('taşmayan eklemede bölünme olmaz', () => {
    const tree = new BTree(4)
    ;[1, 2, 3].forEach((k) => tree.insert(k, false))
    expect(shape(tree)).toEqual([1, 2, 3])
  })

  it('taşınca böler ve ortancayı yukarı çıkarır (kök bölünür)', () => {
    const tree = build(4, [1, 2, 3])
    const trace = tree.insert(4)
    expect(shape(tree)).toEqual({ keys: [3], children: [[1, 2], [4]] })
    expect(kinds(trace)).toEqual(['start', 'visit', 'insert', 'overflow', 'split', 'done'])
  })

  it('bölünme yukarı doğru zincirleme ilerleyebilir', () => {
    const tree = build(3, [1, 2, 3, 4, 5, 6, 7])
    expect(tree.validate()).toEqual([])
    expect(shape(tree)).toEqual({
      keys: [4],
      children: [
        { keys: [2], children: [[1], [3]] },
        { keys: [6], children: [[5], [7]] },
      ],
    })
  })

  it('var olan anahtarı eklemez', () => {
    const tree = build(4, [1, 2, 3])
    const trace = tree.insert(2)
    expect(kinds(trace).at(-1)).toBe('exists')
    expect(tree.keys()).toEqual([1, 2, 3])
  })

  it('boş ağaca eklemede visit adımı olmaz', () => {
    const trace = new BTree(4).insert(5)
    expect(kinds(trace)).toEqual(['start', 'insert', 'done'])
  })
})

describe('BTree: silme', () => {
  it('yeterli anahtarı olan yapraktan basitçe siler', () => {
    const tree = build(4, [1, 2, 3, 4, 5])
    const trace = tree.delete(5)
    expect(kinds(trace)).not.toContain('underflow')
    expect(tree.keys()).toEqual([1, 2, 3, 4])
  })

  it('sağ kardeşten ödünç alır', () => {
    const tree = build(3, [1, 2, 3, 4]) // kök [2], çocuklar [1] ve [3 4]
    const trace = tree.delete(1)
    expect(kinds(trace)).toContain('borrow-right')
    expect(shape(tree)).toEqual({ keys: [3], children: [[2], [4]] })
  })

  it('sol kardeşten ödünç alır', () => {
    const tree = build(3, [1, 2, 3, 0]) // kök [2], çocuklar [0 1] ve [3]
    const trace = tree.delete(3)
    expect(kinds(trace)).toContain('borrow-left')
    expect(shape(tree)).toEqual({ keys: [1], children: [[0], [2]] })
  })

  it('kardeşler de asgari ise birleştirir ve kök küçülür', () => {
    const tree = build(3, [1, 2, 3]) // kök [2], çocuklar [1] ve [3]
    const trace = tree.delete(1)
    expect(kinds(trace)).toEqual(['start', 'visit', 'visit', 'found', 'remove', 'underflow', 'merge', 'shrink-root', 'done'])
    expect(shape(tree)).toEqual([2, 3])
  })

  it('iç düğümdeki anahtarı öncülüyle değiştirir', () => {
    const tree = build(3, [1, 2, 3]) // kök [2]
    const trace = tree.delete(2)
    expect(kinds(trace)).toContain('replace')
    expect(tree.keys()).toEqual([1, 3])
    expect(tree.validate()).toEqual([])
  })

  it('olmayan anahtarı silmeye çalışınca değişiklik yapmaz', () => {
    const tree = build(4, [1, 2, 3])
    const trace = tree.delete(99)
    expect(kinds(trace).at(-1)).toBe('not-found')
    expect(tree.keys()).toEqual([1, 2, 3])
  })

  it('son anahtarı silince ağaç boşalır', () => {
    const tree = build(4, [7])
    tree.delete(7)
    expect(tree.snapshot()).toBeNull()
    expect(tree.keys()).toEqual([])
  })
})

describe('BTree: arama', () => {
  it('bulunca found ile biter, ağacı değiştirmez', () => {
    const tree = build(4, [10, 20, 5, 6, 12, 30, 7, 17])
    const before = JSON.stringify(tree.snapshot())
    const trace = tree.search(12)
    expect(kinds(trace).at(-1)).toBe('found')
    expect(trace.frames.at(-1)!.highlight.keys).toEqual([12])
    expect(JSON.stringify(tree.snapshot())).toBe(before)
  })

  it('bulunamazsa yaprakta not-found ile biter', () => {
    const tree = build(4, [10, 20, 5, 6, 12, 30, 7, 17])
    expect(kinds(tree.search(11)).at(-1)).toBe('not-found')
  })
})

describe('BTree: iz', () => {
  it('ilk kare başlangıç durumunu, son kare nihai ağacı gösterir', () => {
    const tree = build(3, [1, 2, 3])
    const before = JSON.stringify(tree.snapshot())
    const trace = tree.delete(1)
    expect(trace.frames[0].kind).toBe('start')
    expect(JSON.stringify(trace.frames[0].tree)).toBe(before)
    expect(JSON.stringify(trace.frames.at(-1)!.tree)).toBe(JSON.stringify(tree.snapshot()))
  })

  it('kareler birbirinden bağımsızdır (sonraki işlem eski kareleri bozmaz)', () => {
    const tree = build(3, [1, 2, 3])
    const trace = tree.insert(4)
    const frozen = JSON.stringify(trace.frames)
    tree.insert(5, false)
    tree.delete(1, false)
    expect(JSON.stringify(trace.frames)).toBe(frozen)
  })

  it('sessiz işlem iz üretmez ama ağacı günceller', () => {
    const tree = new BTree(4)
    expect(tree.insert(1, false).frames).toEqual([])
    expect(tree.keys()).toEqual([1])
  })

  it('geçersiz dereceyi reddeder', () => {
    expect(() => new BTree(2)).toThrow(RangeError)
    expect(() => new BTree(3.5)).toThrow(RangeError)
  })
})

describe('BTree: rastgele işlemlerde değişmezler', () => {
  it.each([3, 4, 5, 6, 7])('derece %i: 600 rastgele işlem sonrası da geçerli B-Tree, Set ile aynı içerik', (order) => {
    const rng = new Rng(order * 101)
    const tree = new BTree(order)
    const reference = new Set<number>()

    for (let i = 0; i < 600; i++) {
      const key = rng.int(0, 60)
      const insert = rng.chance(0.55)
      const trace = insert ? tree.insert(key) : tree.delete(key)
      if (insert) reference.add(key)
      else reference.delete(key)

      expect(tree.validate()).toEqual([])
      expect(tree.keys()).toEqual([...reference].sort((a, b) => a - b))
      expect(JSON.stringify(trace.frames.at(-1)!.tree)).toBe(JSON.stringify(tree.snapshot()))
    }
  })
})
