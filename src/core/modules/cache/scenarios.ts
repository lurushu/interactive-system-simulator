import type { Scenario } from '@/core/engine/scenarios'
import type { CacheCommand } from './types'

export const CACHE_SCENARIOS: Scenario<CacheCommand>[] = [
  {
    id: 'hot-keys',
    label: 'Sıcak anahtarlar',
    description: 'Birkaç anahtar çok isteniyor: hit oranı yükselir, gecikme düşer.',
    reset: true,
    commands: [
      { type: 'setPolicy', policy: 'lru' },
      { type: 'setCapacity', value: 6 },
      { type: 'setSkew', value: 1.2 },
      { type: 'setRps', value: 15 },
    ],
  },
  {
    id: 'uniform',
    label: 'Düz trafik',
    description: 'Her anahtar eşit olasılıklı: küçük önbellek işe yaramaz, hit oranı kapasite/anahtar sayısına yakın kalır.',
    reset: true,
    commands: [
      { type: 'setPolicy', policy: 'lru' },
      { type: 'setCapacity', value: 6 },
      { type: 'setSkew', value: 0 },
      { type: 'setRps', value: 15 },
    ],
  },
  {
    id: 'lfu-hot',
    label: 'LFU ile sıcak anahtarlar',
    description: 'Aynı trafik, LFU: sık erişilen anahtarlar sayaçlarıyla korunur.',
    reset: true,
    commands: [
      { type: 'setPolicy', policy: 'lfu' },
      { type: 'setCapacity', value: 6 },
      { type: 'setSkew', value: 1.2 },
      { type: 'setRps', value: 15 },
    ],
  },
  {
    id: 'small-cache',
    label: 'Küçük önbellek',
    description: '3 slot: sürekli tahliye, hit oranı düşük.',
    reset: true,
    commands: [
      { type: 'setCapacity', value: 3 },
      { type: 'setSkew', value: 1 },
      { type: 'setRps', value: 15 },
    ],
  },
  {
    id: 'big-cache',
    label: 'Büyük önbellek',
    description: '16 slot: sıcak küme tamamen sığar, hit oranı çok yüksek.',
    reset: true,
    commands: [
      { type: 'setCapacity', value: 16 },
      { type: 'setSkew', value: 1 },
      { type: 'setRps', value: 15 },
    ],
  },
]
