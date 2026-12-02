import { describe, expect, it } from 'vitest'
import { Rng } from '@/core/engine/Rng'
import { Server } from './Server'

const make = () =>
  new Server({ id: 's', label: 'S', weight: 1, capacity: 2, queueLimit: 1, meanServiceTime: 0.5 })

describe('Server', () => {
  it('kapasite + kuyruk dolunca reddeder', () => {
    const s = make()
    expect([1, 2, 3, 4].map((id) => s.accept(id, 0))).toEqual([true, true, true, false])
    expect(s.dropped).toBe(1)
  })

  it('tick, kuyruktaki işleri boş yuvalara alır', () => {
    const s = make()
    const rng = new Rng(1)
    ;[1, 2, 3].forEach((id) => s.accept(id, 0))
    s.tick(0, rng)
    expect(s.active).toBe(2)
    expect(s.queued).toBe(1)
  })

  it('biten işi döner, kuyruktakini başlatır', () => {
    const s = make()
    const rng = new Rng(1)
    ;[1, 2, 3].forEach((id) => s.accept(id, 0))
    s.tick(0, rng) // 2 iş başlar
    const finished = s.tick(1000, rng) // ikisi de biter, kuyruktaki 3. başlar
    expect(finished).toHaveLength(2)
    expect(s.served).toBe(2)
    expect(s.active).toBe(1)
    expect(s.queued).toBe(0)
  })

  it('sağlıksız sunucu yeni istek almaz', () => {
    const s = make()
    s.healthy = false
    expect(s.accept(1, 0)).toBe(false)
  })

  it('resetState iş ve sayaçları siler, ayarı korur', () => {
    const s = make()
    s.weight = 5
    s.healthy = false
    s.accept(1, 0)
    s.resetState()
    expect(s.load).toBe(0)
    expect(s.dropped).toBe(0)
    expect(s.weight).toBe(5)
    expect(s.healthy).toBe(false)
  })
})
