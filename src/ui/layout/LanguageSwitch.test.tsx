import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { m } from '@/i18n/messages'
import { useAppStore } from '@/state/appStore'
import { EventLogList } from '../panels/EventLogPanel'
import { ScenarioButtons } from '../panels/ScenarioPanel'
import { LanguageSwitch } from './Sidebar'
import { SceneToolbar } from './SceneToolbar'

const noop = () => {}

const setLang = (lang: 'tr' | 'en') => useAppStore.setState({ lang })

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

afterEach(() => {
  useAppStore.setState({ lang: 'tr' })
})

describe('dil değişince arayüz metinleri', () => {
  it('TR | EN düğmesi seçili dili aria-pressed ile bildirir', () => {
    const html = renderToString(<LanguageSwitch />)
    expect(html).toMatch(/aria-pressed="true"[^>]*>tr</)
    expect(html).toMatch(/aria-pressed="false"[^>]*>en</)
    setLang('en')
    const en = renderToString(<LanguageSwitch />)
    expect(en).toMatch(/aria-pressed="true"[^>]*>en</)
  })

  it('araç çubuğu etiketleri dile göre değişir', () => {
    const render = () => renderToString(<SceneToolbar onZoomIn={noop} onZoomOut={noop} onFit={noop} gridVisible onToggleGrid={noop} />)
    expect(render()).toContain('aria-label="Yakınlaştır"')
    setLang('en')
    expect(render()).toContain('aria-label="Zoom in"')
  })

  it('olay günlüğündeki mevcut kayıtlar yeni dilde görünür', () => {
    const entries = [{ id: 1, time: 1, severity: 'error' as const, message: m('lb.log.crashed', { server: 'S3' }) }]
    expect(renderToString(<EventLogList entries={entries} />)).toContain('S3 çöktü')
    setLang('en')
    expect(renderToString(<EventLogList entries={entries} />)).toContain('S3 crashed')
  })

  it('senaryo düğmeleri dile göre değişir', () => {
    const scenarios = [{ id: 'a', label: m('scen.lb.balanced.label'), description: m('scen.lb.balanced.desc') }]
    expect(renderToString(<ScenarioButtons scenarios={scenarios} onApply={noop} />)).toContain('Dengeli trafik')
    setLang('en')
    expect(renderToString(<ScenarioButtons scenarios={scenarios} onApply={noop} />)).toContain('Balanced traffic')
  })
})
