import { beforeEach, describe, expect, it } from 'vitest'
import { m } from '@/i18n/messages'
import { MAX_LOG_ENTRIES, useEventLogStore } from './eventLogStore'

describe('eventLogStore', () => {
  beforeEach(() => useEventLogStore.getState().clear())

  it('olayları sırayla, kararlı kimlikle ekler', () => {
    const { add } = useEventLogStore.getState()
    add({ time: 1, severity: 'info', message: m('lb.log.rps', { rps: 1 }) })
    add({ time: 2, severity: 'error', message: m('lb.log.rps', { rps: 2 }) })
    const { entries } = useEventLogStore.getState()
    expect(entries.map((e) => e.message.params?.rps)).toEqual([1, 2])
    expect(new Set(entries.map((e) => e.id)).size).toBe(2)
  })

  it('en fazla MAX_LOG_ENTRIES tutar, eskileri atar', () => {
    const { add } = useEventLogStore.getState()
    for (let i = 0; i < MAX_LOG_ENTRIES + 20; i++) add({ time: i, severity: 'info', message: m('lb.log.rps', { rps: i }) })
    const { entries } = useEventLogStore.getState()
    expect(entries).toHaveLength(MAX_LOG_ENTRIES)
    expect(entries[0].message.params?.rps).toBe(20)
  })

  it('clear temizler', () => {
    useEventLogStore.getState().add({ time: 0, severity: 'info', message: m('log.empty') })
    useEventLogStore.getState().clear()
    expect(useEventLogStore.getState().entries).toEqual([])
  })
})
