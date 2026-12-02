import { describe, expect, it } from 'vitest'
import { SimEvents } from './SimEvents'
import type { LogEvent } from './types'

describe('SimEvents', () => {
  it('olayı zaman, önem ve mesajla dinleyiciye iletir', () => {
    const events = new SimEvents()
    const got: LogEvent[] = []
    events.on((e) => got.push(e))
    events.emit(1.5, 'warning', 'S2 çöktü')
    expect(got).toEqual([{ time: 1.5, severity: 'warning', message: 'S2 çöktü' }])
  })

  it('abonelik iptal edilebilir', () => {
    const events = new SimEvents()
    let count = 0
    const off = events.on(() => count++)
    events.emit(0, 'info', 'a')
    off()
    events.emit(0, 'info', 'b')
    expect(count).toBe(1)
  })

  it('dinleyici yokken yayın hata vermez', () => {
    expect(() => new SimEvents().emit(0, 'info', 'x')).not.toThrow()
  })
})
