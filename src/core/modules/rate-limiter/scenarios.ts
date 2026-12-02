import type { Scenario } from '@/core/engine/scenarios'
import type { RateLimiterCommand } from './types'

export const RATE_LIMITER_SCENARIOS: Scenario<RateLimiterCommand>[] = [
  {
    id: 'steady',
    label: 'Sabit trafik',
    description: 'Gelen hız izin verilen hızın altında: neredeyse hiç red yok.',
    reset: true,
    commands: [
      { type: 'setAlgorithm', algorithm: 'token-bucket' },
      { type: 'setRate', value: 10 },
      { type: 'setBurst', value: 20 },
      { type: 'setRps', value: 8 },
    ],
  },
  {
    id: 'burst-token',
    label: 'Ani yük: Token Bucket',
    description: '60 istekli ani yük: depodaki token kadarı geçer, kalanı reddedilir.',
    reset: true,
    commands: [
      { type: 'setAlgorithm', algorithm: 'token-bucket' },
      { type: 'setRate', value: 10 },
      { type: 'setBurst', value: 20 },
      { type: 'setRps', value: 5 },
      { type: 'sendBurst', count: 60 },
    ],
  },
  {
    id: 'burst-leaky',
    label: 'Ani yük: Leaky Bucket',
    description: 'Aynı ani yük: istekler kuyrukta bekler ve sabit hızla sızar, sunucu düzgün trafik görür.',
    reset: true,
    commands: [
      { type: 'setAlgorithm', algorithm: 'leaky-bucket' },
      { type: 'setRate', value: 10 },
      { type: 'setBurst', value: 20 },
      { type: 'setRps', value: 5 },
      { type: 'sendBurst', count: 60 },
    ],
  },
  {
    id: 'window-edge',
    label: 'Pencere kenarı',
    description: 'Fixed Window, 25 istek/sn: pencere sınırında sayaç sıfırlanınca kısa patlamalar geçer.',
    reset: true,
    commands: [
      { type: 'setAlgorithm', algorithm: 'fixed-window' },
      { type: 'setRate', value: 10 },
      { type: 'setBurst', value: 20 },
      { type: 'setRps', value: 25 },
    ],
  },
  {
    id: 'ddos',
    label: 'Saldırı (DDoS)',
    description: '300 istek/sn: sunucu korunur, geçen hız izin verilen hızda kalır.',
    reset: true,
    commands: [
      { type: 'setAlgorithm', algorithm: 'sliding-window' },
      { type: 'setRate', value: 10 },
      { type: 'setBurst', value: 20 },
      { type: 'setRps', value: 300 },
    ],
  },
]
