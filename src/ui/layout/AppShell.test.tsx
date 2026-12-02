import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AppShell } from './AppShell'

// Tarayıcısız duman testi: ilk render hata vermiyor ve ana bölümler geliyor.
describe('AppShell', () => {
  it('menüyü, kontrolleri, Load Balancer ayarlarını ve metrik alanını render eder', () => {
    const html = renderToString(<AppShell />)
    for (const text of ['Rate Limiter', 'B-Tree Index', 'Duraklat', 'İstek hızı', 'Weighted RR', 'S4', 'Canlı Metrikler']) {
      expect(html).toContain(text)
    }
  })
})
