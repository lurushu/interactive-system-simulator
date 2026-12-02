import type { Scenario } from '@/core/engine/scenarios'
import { m } from '@/i18n/messages'
import type { CacheCommand } from './types'

export const CACHE_SCENARIOS: Scenario<CacheCommand>[] = [
  {
    id: 'hot-keys',
    label: m('scen.cache.hot-keys.label'),
    description: m('scen.cache.hot-keys.desc'),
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
    label: m('scen.cache.uniform.label'),
    description: m('scen.cache.uniform.desc'),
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
    label: m('scen.cache.lfu-hot.label'),
    description: m('scen.cache.lfu-hot.desc'),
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
    label: m('scen.cache.small-cache.label'),
    description: m('scen.cache.small-cache.desc'),
    reset: true,
    commands: [
      { type: 'setCapacity', value: 3 },
      { type: 'setSkew', value: 1 },
      { type: 'setRps', value: 15 },
    ],
  },
  {
    id: 'big-cache',
    label: m('scen.cache.big-cache.label'),
    description: m('scen.cache.big-cache.desc'),
    reset: true,
    commands: [
      { type: 'setCapacity', value: 16 },
      { type: 'setSkew', value: 1 },
      { type: 'setRps', value: 15 },
    ],
  },
]
