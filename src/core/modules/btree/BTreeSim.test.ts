import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from './config'
import { BTreeSim } from './BTreeSim'
import type { BTreeConfig } from './types'

const make = (patch: Partial<BTreeConfig> = {}) => new BTreeSim({ ...DEFAULT_CONFIG, ...patch })
const keysOf = (sim: BTreeSim) => {
  const out: number[] = []
  const walk = (n: NonNullable<ReturnType<BTreeSim['getSnapshot']>['tree']>) => {
    n.keys.forEach((k, i) => {
      if (n.children.length) walk(n.children[i])
      out.push(k)
    })
    if (n.children.length) walk(n.children[n.children.length - 1])
  }
  const t = sim.getSnapshot().tree
  if (t) walk(t)
  return out
}

describe('BTreeSim', () => {
  it('örnek anahtarlarla açılır ve iz yoktur', () => {
    const snap = make().getSnapshot()
    expect(keysOf(make())).toEqual([5, 6, 7, 10, 12, 17, 20, 30])
    expect(snap.kind).toBe('idle')
    expect(snap.frameCount).toBe(0)
    expect(snap.operation).toBeNull()
  })

  it('işlem iz başlatır ve ilk kareyi gösterir', () => {
    const sim = make({ autoPlay: false })
    sim.dispatch({ type: 'insert', key: 25 })
    const snap = sim.getSnapshot()
    expect(snap.operation).toEqual({ type: 'insert', key: 25 })
    expect(snap.frameIndex).toBe(0)
    expect(snap.kind).toBe('start')
    expect(snap.frameCount).toBeGreaterThan(2)
    expect(snap.playing).toBe(false)
    // İlk karede ağaç hâlâ eski haldir.
    expect(keysOf(sim)).not.toContain(25)
  })

  it('ileri/geri adımlar kareleri gezer ve sınırlarda durur', () => {
    const sim = make({ autoPlay: false })
    sim.dispatch({ type: 'insert', key: 25 })
    const last = sim.getSnapshot().frameCount - 1
    sim.dispatch({ type: 'stepBack' })
    expect(sim.getSnapshot().frameIndex).toBe(0)
    for (let i = 0; i < last + 5; i++) sim.dispatch({ type: 'stepForward' })
    expect(sim.getSnapshot().frameIndex).toBe(last)
    expect(keysOf(sim)).toContain(25)
    sim.dispatch({ type: 'stepBack' })
    expect(sim.getSnapshot().frameIndex).toBe(last - 1)
  })

  it('geri gidince önceki ağaç durumu aynen geri gelir', () => {
    const sim = make({ autoPlay: false })
    sim.dispatch({ type: 'insert', key: 25 })
    const first = JSON.stringify(sim.getSnapshot().tree)
    sim.dispatch({ type: 'seek', index: 999 })
    expect(JSON.stringify(sim.getSnapshot().tree)).not.toBe(first)
    sim.dispatch({ type: 'seek', index: 0 })
    expect(JSON.stringify(sim.getSnapshot().tree)).toBe(first)
  })

  it('otomatik oynatma tick ile ilerler ve sonda durur', () => {
    const sim = make({ autoPlay: true, stepInterval: 1 })
    sim.dispatch({ type: 'insert', key: 25 })
    expect(sim.getSnapshot().playing).toBe(true)
    sim.tick(0.5)
    expect(sim.getSnapshot().frameIndex).toBe(0)
    sim.tick(0.5)
    expect(sim.getSnapshot().frameIndex).toBe(1)
    sim.tick(100)
    const snap = sim.getSnapshot()
    expect(snap.frameIndex).toBe(snap.frameCount - 1)
    expect(snap.playing).toBe(false)
  })

  it('elle adım atmak otomatik oynatmayı durdurur', () => {
    const sim = make({ autoPlay: true })
    sim.dispatch({ type: 'insert', key: 25 })
    sim.dispatch({ type: 'stepForward' })
    expect(sim.getSnapshot().playing).toBe(false)
  })

  it('setPlaying sondayken baştan oynatır', () => {
    const sim = make({ autoPlay: false })
    sim.dispatch({ type: 'insert', key: 25 })
    sim.dispatch({ type: 'seek', index: 999 })
    sim.dispatch({ type: 'setPlaying', playing: true })
    const snap = sim.getSnapshot()
    expect(snap.frameIndex).toBe(0)
    expect(snap.playing).toBe(true)
  })

  it('oynatma sürerken yeni işlem gelirse ağaç tutarlı kalır', () => {
    const sim = make({ autoPlay: true })
    sim.dispatch({ type: 'insert', key: 25 })
    sim.tick(1)
    sim.dispatch({ type: 'insert', key: 26 })
    sim.dispatch({ type: 'seek', index: 999 })
    expect(keysOf(sim)).toEqual([5, 6, 7, 10, 12, 17, 20, 25, 26, 30])
  })

  it('arama ağacı değiştirmez, found ile biter', () => {
    const sim = make({ autoPlay: false })
    sim.dispatch({ type: 'search', key: 12 })
    sim.dispatch({ type: 'seek', index: 999 })
    expect(sim.getSnapshot().kind).toBe('found')
    expect(keysOf(sim)).toEqual([5, 6, 7, 10, 12, 17, 20, 30])
  })

  it('silme işlemi sonunda anahtar gider', () => {
    const sim = make({ autoPlay: false })
    sim.dispatch({ type: 'delete', key: 10 })
    sim.dispatch({ type: 'seek', index: 999 })
    expect(keysOf(sim)).not.toContain(10)
  })

  it('insertRandom izsiz anahtar ekler', () => {
    const sim = make()
    sim.dispatch({ type: 'insertRandom', count: 10 })
    expect(keysOf(sim)).toHaveLength(18)
    expect(sim.getSnapshot().frameCount).toBe(0)
  })

  it('clear ağacı boşaltır', () => {
    const sim = make()
    sim.dispatch({ type: 'clear' })
    const snap = sim.getSnapshot()
    expect(snap.tree).toBeNull()
    expect(snap.stats).toEqual({ keys: 0, nodes: 0, height: 0 })
    expect(snap.message.key).toBe('bt.msg.empty')
  })

  it('setOrder ağacı yeni dereceyle yeniden kurar', () => {
    const sim = make()
    sim.dispatch({ type: 'setOrder', order: 3 })
    const snap = sim.getSnapshot()
    expect(snap.order).toBe(3)
    expect(snap.maxKeys).toBe(2)
    expect(keysOf(sim)).toEqual([5, 6, 7, 10, 12, 17, 20, 30])
  })

  it('reset örnek ağaca döner ama derece ve oynatma ayarını korur', () => {
    const sim = make()
    sim.dispatch({ type: 'setOrder', order: 5 })
    sim.dispatch({ type: 'setAutoPlay', autoPlay: false })
    sim.dispatch({ type: 'clear' })
    sim.reset()
    const snap = sim.getSnapshot()
    expect(snap.order).toBe(5)
    expect(snap.autoPlay).toBe(false)
    expect(snap.stats.keys).toBe(8)
    expect(snap.frameCount).toBe(0)
  })

  it('metrikler gösterilen ağacı yansıtır', () => {
    const sim = make({ autoPlay: false })
    const value = (key: string) => sim.getMetrics().find((m) => m.key === key)!.value
    expect(value('keys')).toBe(8)
    sim.dispatch({ type: 'insert', key: 25 })
    expect(value('keys')).toBe(8) // 0. karede henüz eklenmedi
    sim.dispatch({ type: 'seek', index: 999 })
    expect(value('keys')).toBe(9)
  })

  it('geçersiz komutları reddeder', () => {
    const sim = make()
    expect(() => sim.dispatch({ type: 'insert', key: -1 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'insert', key: 1000 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'insert', key: 1.5 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setOrder', order: 2 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'setOrder', order: 8 })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'insertRandom', count: 0 })).toThrow(RangeError)
  })
})
