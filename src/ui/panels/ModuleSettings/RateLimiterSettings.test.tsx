import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { rateLimiterView } from '@/modules/rateLimiter'

// Tarayıcısız duman testi: panel simülasyonun mevcut ayarlarıyla hatasız render ediliyor.
describe('RateLimiterSettings', () => {
  it('algoritmaları, kaydırıcıları ve ani yük düğmesini gösterir', () => {
    const sim = rateLimiterView.createSimulation()
    const html = renderToString(rateLimiterView.renderSettings(sim))
    for (const text of ['Token Bucket', 'Leaky Bucket', 'Fixed Window', 'Sliding Window', 'Gelen trafik', 'Burst kapasitesi', 'Ani yük gönder']) {
      expect(html).toContain(text)
    }
  })
})
