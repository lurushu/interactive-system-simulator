import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { LogEntry } from '@/state/eventLogStore'
import { EventLogList } from './EventLogPanel'
import { formatLogTime } from './formatLogTime'
import { ScenarioButtons } from './ScenarioPanel'

describe('formatLogTime', () => {
  it('saniyeyi dk:sn olarak biçimler', () => {
    expect(formatLogTime(0)).toBe('00:00')
    expect(formatLogTime(75.4)).toBe('01:15')
    expect(formatLogTime(-3)).toBe('00:00')
  })
})

describe('EventLogList', () => {
  it('boşken yönlendirici metin gösterir', () => {
    expect(renderToString(<EventLogList entries={[]} />)).toContain('Henüz olay yok')
  })

  it('en yeni olayı üstte gösterir', () => {
    const entries: LogEntry[] = [
      { id: 1, time: 1, severity: 'info', message: 'ilk-olay' },
      { id: 2, time: 2, severity: 'error', message: 'son-olay' },
    ]
    const html = renderToString(<EventLogList entries={entries} />)
    expect(html.indexOf('son-olay')).toBeLessThan(html.indexOf('ilk-olay'))
  })
})

describe('ScenarioButtons', () => {
  it('her senaryo için bir buton çizer', () => {
    const html = renderToString(
      <ScenarioButtons
        scenarios={[
          { id: 'a', label: 'Senaryo A', description: 'açıklama a' },
          { id: 'b', label: 'Senaryo B', description: 'açıklama b' },
        ]}
        onApply={() => {}}
      />,
    )
    expect(html).toContain('Senaryo A')
    expect(html).toContain('Senaryo B')
  })
})
