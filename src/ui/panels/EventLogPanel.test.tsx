import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { LogEntry } from '@/state/eventLogStore'
import { m } from '@/i18n/messages'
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
      { id: 1, time: 1, severity: 'info', message: m('lb.log.rps', { rps: 111 }) },
      { id: 2, time: 2, severity: 'error', message: m('lb.log.rps', { rps: 222 }) },
    ]
    const html = renderToString(<EventLogList entries={entries} />)
    expect(html.indexOf('222')).toBeLessThan(html.indexOf('111'))
  })
})

describe('ScenarioButtons', () => {
  it('her senaryo için bir buton çizer', () => {
    const html = renderToString(
      <ScenarioButtons
        scenarios={[
          { id: 'a', label: m('scen.lb.balanced.label'), description: m('scen.lb.balanced.desc') },
          { id: 'b', label: m('scen.lb.sticky.label'), description: m('scen.lb.sticky.desc') },
        ]}
        onApply={() => {}}
      />,
    )
    expect(html).toContain('Dengeli trafik')
    expect(html).toContain('Yapışkan oturum')
  })
})
