import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { btreeView } from '@/modules/btree'

// Tarayıcısız duman testi: panel hem iz yokken hem iz varken hatasız render ediliyor.
describe('BTreeSettings', () => {
  it('işlem düğmelerini, oynatma kontrollerini ve derece seçimini gösterir', () => {
    const sim = btreeView.createSimulation()
    const html = renderToString(btreeView.renderSettings(sim))
    for (const text of ['Ekle', 'Sil', 'Ara', 'Oynat', 'Başa sar', 'm=3', 'm=7', 'Rastgele ekle', 'Hazır']) {
      expect(html).toContain(text)
    }
  })

  it('iz varken adım kaydırıcısını ve adım mesajını gösterir', () => {
    const sim = btreeView.createSimulation()
    sim.dispatch({ type: 'insert', key: 25 })
    const html = renderToString(btreeView.renderSettings(sim))
    expect(html).toContain('25 ekleniyor')
    expect(html).toContain('type="range"')
  })
})
