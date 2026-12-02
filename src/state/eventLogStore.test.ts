import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_LOG_ENTRIES, useEventLogStore } from './eventLogStore'

describe('eventLogStore', () => {
  beforeEach(() => useEventLogStore.getState().clear())

  it('olayları sırayla, kararlı kimlikle ekler', () => {
    const { add } = useEventLogStore.getState()
    add({ time: 1, severity: 'info', message: 'a' })
    add({ time: 2, severity: 'error', message: 'b' })
    const { entries } = useEventLogStore.getState()
    expect(entries.map((e) => e.message)).toEqual(['a', 'b'])
    expect(new Set(entries.map((e) => e.id)).size).toBe(2)
  })

  it('en fazla MAX_LOG_ENTRIES tutar, eskileri atar', () => {
    const { add } = useEventLogStore.getState()
    for (let i = 0; i < MAX_LOG_ENTRIES + 20; i++) add({ time: i, severity: 'info', message: String(i) })
    const { entries } = useEventLogStore.getState()
    expect(entries).toHaveLength(MAX_LOG_ENTRIES)
    expect(entries[0].message).toBe('20')
  })

  it('clear temizler', () => {
    useEventLogStore.getState().add({ time: 0, severity: 'info', message: 'x' })
    useEventLogStore.getState().clear()
    expect(useEventLogStore.getState().entries).toEqual([])
  })
})
