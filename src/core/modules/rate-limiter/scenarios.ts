import type { Scenario } from '@/core/engine/scenarios'
import { m } from '@/i18n/messages'
import type { RateLimiterCommand } from './types'

export const RATE_LIMITER_SCENARIOS: Scenario<RateLimiterCommand>[] = [
  {
    id: 'steady',
    label: m('scen.rl.steady.label'),
    description: m('scen.rl.steady.desc'),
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
    label: m('scen.rl.burst-token.label'),
    description: m('scen.rl.burst-token.desc'),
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
    label: m('scen.rl.burst-leaky.label'),
    description: m('scen.rl.burst-leaky.desc'),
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
    label: m('scen.rl.window-edge.label'),
    description: m('scen.rl.window-edge.desc'),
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
    label: m('scen.rl.ddos.label'),
    description: m('scen.rl.ddos.desc'),
    reset: true,
    commands: [
      { type: 'setAlgorithm', algorithm: 'sliding-window' },
      { type: 'setRate', value: 10 },
      { type: 'setBurst', value: 20 },
      { type: 'setRps', value: 300 },
    ],
  },
]
