import type { Scenario } from '@/core/engine/scenarios'
import { m } from '@/i18n/messages'
import type { BTreeCommand } from './types'

export const BTREE_SCENARIOS: Scenario<BTreeCommand>[] = [
  {
    id: 'split-cascade',
    label: m('scen.bt.split-cascade.label'),
    description: m('scen.bt.split-cascade.desc'),
    reset: false,
    commands: [
      { type: 'clear' },
      ...[10, 20, 30, 40, 50, 60, 70, 80].map((key): BTreeCommand => ({ type: 'insert', key })),
    ],
  },
  {
    id: 'bulk-random',
    label: m('scen.bt.bulk-random.label'),
    description: m('scen.bt.bulk-random.desc'),
    reset: true,
    commands: [{ type: 'clear' }, { type: 'insertRandom', count: 30 }],
  },
  {
    id: 'delete-merge',
    label: m('scen.bt.delete-merge.label'),
    description: m('scen.bt.delete-merge.desc'),
    reset: true,
    commands: [{ type: 'delete', key: 5 }],
  },
  {
    id: 'shrink',
    label: m('scen.bt.shrink.label'),
    description: m('scen.bt.shrink.desc'),
    reset: true,
    commands: [
      { type: 'delete', key: 5 },
      { type: 'delete', key: 6 },
      { type: 'delete', key: 7 },
      { type: 'delete', key: 10 },
    ],
  },
]
