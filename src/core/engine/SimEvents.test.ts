import { describe, expect, it } from 'vitest'
import { m } from '@/i18n/messages'
import { SimEvents } from './SimEvents'
import type { LogEvent } from './types'

describe('SimEvents', () => {
  it('olayı zaman, önem ve mesajla dinleyiciye iletir', () => {
    const events = new SimEvents()
    const got: LogEvent[] = []
    events.on((e) => got.push(e))
    events.emit(1.5, 'warning', m('lb.log.crashed', { server: 'S2' }))
    expect(got).toEqual([{ time: 1.5, severity: 'warning', message: { key: 'lb.log.crashed', params: { server: 'S2' } } }])
  })

  it('abonelik iptal edilebilir', () => {
    const events = new SimEvents()
    let count = 0
    const off = events.on(() => count++)
    events.emit(0, 'info', m('log.empty'))
    off()
    events.emit(0, 'info', m('log.empty'))
    expect(count).toBe(1)
  })

  it('dinleyici yokken yayın hata vermez', () => {
    expect(() => new SimEvents().emit(0, 'info', m('log.empty'))).not.toThrow()
  })
})
