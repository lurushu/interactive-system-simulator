import type { Scenario } from '@/core/engine/scenarios'
import type { BTreeCommand } from './types'

export const BTREE_SCENARIOS: Scenario<BTreeCommand>[] = [
  {
    id: 'split-cascade',
    label: 'Bölünme zinciri',
    description: 'Boş ağaca sıralı anahtarlar: düğümler bölünür, kök yükselir.',
    reset: false,
    commands: [
      { type: 'clear' },
      ...[10, 20, 30, 40, 50, 60, 70, 80].map((key): BTreeCommand => ({ type: 'insert', key })),
    ],
  },
  {
    id: 'bulk-random',
    label: 'Rastgele 30 anahtar',
    description: 'Ağaç büyür: yüksekliğin yavaş, genişliğin hızlı arttığını izleyin.',
    reset: true,
    commands: [{ type: 'clear' }, { type: 'insertRandom', count: 30 }],
  },
  {
    id: 'delete-merge',
    label: 'Silme ve birleştirme',
    description: 'Küçük ağaçtan anahtar silinir: ödünç alma ve birleştirme adımlarını görün.',
    reset: true,
    commands: [{ type: 'delete', key: 5 }],
  },
  {
    id: 'shrink',
    label: 'Ağaç küçülüyor',
    description: 'Art arda silmeler: kök küçülür, ağaç bir seviye alçalır.',
    reset: true,
    commands: [
      { type: 'delete', key: 5 },
      { type: 'delete', key: 6 },
      { type: 'delete', key: 7 },
      { type: 'delete', key: 10 },
    ],
  },
]
