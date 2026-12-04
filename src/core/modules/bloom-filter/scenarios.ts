import type { Scenario } from '@/core/engine/scenarios'
import { m } from '@/i18n/messages'
import type { BloomCommand } from './types'

export const BLOOM_SCENARIOS: Scenario<BloomCommand>[] = [
  {
    id: 'sparse',
    label: m('scen.bloom.sparse.label'),
    description: m('scen.bloom.sparse.desc'),
    reset: true,
    commands: [
      { type: 'setBits', value: 256 },
      { type: 'setHashes', value: 3 },
      { type: 'setInsertRate', value: 1 },
      { type: 'setQueryRate', value: 8 },
    ],
  },
  {
    id: 'saturation',
    label: m('scen.bloom.saturation.label'),
    description: m('scen.bloom.saturation.desc'),
    reset: true,
    commands: [
      { type: 'setBits', value: 64 },
      { type: 'setHashes', value: 3 },
      { type: 'setInsertRate', value: 8 },
      { type: 'setQueryRate', value: 10 },
    ],
  },
  {
    id: 'too-many-hashes',
    label: m('scen.bloom.too-many-hashes.label'),
    description: m('scen.bloom.too-many-hashes.desc'),
    reset: true,
    commands: [
      { type: 'setBits', value: 128 },
      { type: 'setHashes', value: 10 },
      { type: 'setInsertRate', value: 4 },
      { type: 'setQueryRate', value: 10 },
    ],
  },
  {
    id: 'optimal',
    label: m('scen.bloom.optimal.label'),
    description: m('scen.bloom.optimal.desc'),
    reset: true,
    commands: [
      { type: 'setBits', value: 256 },
      { type: 'setHashes', value: 5 },
      { type: 'setInsertRate', value: 3 },
      { type: 'setQueryRate', value: 10 },
    ],
  },
]
