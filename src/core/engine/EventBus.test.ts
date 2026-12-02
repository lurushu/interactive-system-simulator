import { describe, expect, it } from 'vitest'
import { EventBus } from './EventBus'

interface Events {
  drop: { id: number }
  tick: number
}

describe('EventBus', () => {
  it('olayı dinleyicilere iletir', () => {
    const bus = new EventBus<Events>()
    const got: number[] = []
    bus.on('drop', (e) => got.push(e.id))
    bus.emit('drop', { id: 7 })
    expect(got).toEqual([7])
  })

  it('abonelik iptal edilebilir', () => {
    const bus = new EventBus<Events>()
    let count = 0
    const off = bus.on('tick', () => count++)
    bus.emit('tick', 1)
    off()
    bus.emit('tick', 2)
    expect(count).toBe(1)
  })

  it('clear tüm dinleyicileri siler', () => {
    const bus = new EventBus<Events>()
    let count = 0
    bus.on('tick', () => count++)
    bus.clear()
    bus.emit('tick', 1)
    expect(count).toBe(0)
  })
})
