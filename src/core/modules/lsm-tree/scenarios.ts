import type { Scenario } from '@/core/engine/scenarios'
import { m } from '@/i18n/messages'
import type { LsmCommand } from './types'

export const LSM_SCENARIOS: Scenario<LsmCommand>[] = [
  {
    id: 'balanced',
    label: m('scen.lsm.balanced.label'),
    description: m('scen.lsm.balanced.desc'),
    reset: true,
    commands: [
      { type: 'setStrategy', strategy: 'leveled' },
      { type: 'setWriteRate', value: 30 },
      { type: 'setReadRate', value: 15 },
      { type: 'setCompactionRate', value: 120 },
      { type: 'setBloomFilters', enabled: true },
    ],
  },
  {
    id: 'write-stall',
    label: m('scen.lsm.write-stall.label'),
    description: m('scen.lsm.write-stall.desc'),
    reset: true,
    commands: [
      { type: 'setStrategy', strategy: 'leveled' },
      { type: 'setWriteRate', value: 80 },
      { type: 'setReadRate', value: 5 },
      { type: 'setCompactionRate', value: 40 },
    ],
  },
  {
    id: 'tiered-writes',
    label: m('scen.lsm.tiered-writes.label'),
    description: m('scen.lsm.tiered-writes.desc'),
    reset: true,
    commands: [
      { type: 'setStrategy', strategy: 'tiered' },
      { type: 'setWriteRate', value: 60 },
      { type: 'setReadRate', value: 15 },
      { type: 'setCompactionRate', value: 120 },
    ],
  },
  {
    id: 'no-bloom',
    label: m('scen.lsm.no-bloom.label'),
    description: m('scen.lsm.no-bloom.desc'),
    reset: true,
    commands: [
      { type: 'setStrategy', strategy: 'tiered' },
      { type: 'setWriteRate', value: 40 },
      { type: 'setReadRate', value: 40 },
      { type: 'setBloomFilters', enabled: false },
    ],
  },
]
