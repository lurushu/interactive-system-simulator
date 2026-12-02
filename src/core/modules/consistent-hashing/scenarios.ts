import type { Scenario } from '@/core/engine/scenarios'
import type { ConsistentHashingCommand } from './types'

export const CONSISTENT_HASHING_SCENARIOS: Scenario<ConsistentHashingCommand>[] = [
  {
    id: 'add-server',
    label: 'Sunucu ekle',
    description: 'Yeni sunucu çembere girer: yalnızca komşu aralıktaki anahtarlar ona geçer.',
    reset: true,
    commands: [{ type: 'addServer' }],
  },
  {
    id: 'crash',
    label: 'Sunucu çökmesi',
    description: 'S2 çıkarılır: anahtarları saat yönündeki komşu sanal düğümlere dağılır, diğerleri yerinde kalır.',
    reset: true,
    commands: [{ type: 'removeServer', serverId: 's2' }],
  },
  {
    id: 'no-vnodes',
    label: 'Sanal düğümsüz',
    description: 'Sunucu başına tek düğüm: dağılım dengesiz, bir sunucu çok daha fazla anahtar alabilir.',
    reset: true,
    commands: [{ type: 'setVirtualNodes', count: 1 }],
  },
  {
    id: 'many-vnodes',
    label: 'Çok sanal düğüm',
    description: 'Sunucu başına 16 düğüm: dağılım dengelenir (denge metriğine bakın).',
    reset: true,
    commands: [{ type: 'setVirtualNodes', count: 16 }],
  },
]
