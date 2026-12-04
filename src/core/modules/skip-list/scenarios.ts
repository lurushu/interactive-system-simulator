import type { Scenario } from '@/core/engine/scenarios'
import { m } from '@/i18n/messages'
import type { SkipListCommand } from './types'

export const SKIP_LIST_SCENARIOS: Scenario<SkipListCommand>[] = [
  {
    id: 'basic',
    label: m('scen.skip.basic.label'),
    description: m('scen.skip.basic.desc'),
    reset: true,
    commands: [
      { type: 'setPromoteProbability', value: 0.5 },
      { type: 'setInsertRate', value: 0.5 },
      { type: 'setSearchRate', value: 0.8 },
    ],
  },
  {
    id: 'large',
    label: m('scen.skip.large.label'),
    description: m('scen.skip.large.desc'),
    reset: true,
    commands: [
      { type: 'setInsertRate', value: 0 },
      { type: 'insertRandom', count: 30 },
      { type: 'setSearchRate', value: 1.5 },
    ],
  },
  {
    id: 'p-low',
    label: m('scen.skip.p-low.label'),
    description: m('scen.skip.p-low.desc'),
    reset: true,
    commands: [
      { type: 'setPromoteProbability', value: 0.1 },
      { type: 'setInsertRate', value: 0 },
      { type: 'insertRandom', count: 30 },
      { type: 'setSearchRate', value: 1.5 },
    ],
  },
  {
    id: 'p-high',
    label: m('scen.skip.p-high.label'),
    description: m('scen.skip.p-high.desc'),
    reset: true,
    commands: [
      { type: 'setPromoteProbability', value: 0.75 },
      { type: 'setInsertRate', value: 0 },
      { type: 'insertRandom', count: 30 },
      { type: 'setSearchRate', value: 1.5 },
    ],
  },
]
