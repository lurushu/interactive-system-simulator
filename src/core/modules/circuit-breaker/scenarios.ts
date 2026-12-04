import type { Scenario } from '@/core/engine/scenarios'
import { m } from '@/i18n/messages'
import type { CircuitBreakerCommand } from './types'

export const CIRCUIT_BREAKER_SCENARIOS: Scenario<CircuitBreakerCommand>[] = [
  {
    id: 'healthy',
    label: m('scen.cb.healthy.label'),
    description: m('scen.cb.healthy.desc'),
    reset: true,
    commands: [
      { type: 'setFailureRate', value: 0 },
      { type: 'setRps', value: 12 },
    ],
  },
  {
    id: 'outage',
    label: m('scen.cb.outage.label'),
    description: m('scen.cb.outage.desc'),
    reset: true,
    commands: [
      { type: 'setFailureRate', value: 1 },
      { type: 'setRps', value: 15 },
      { type: 'setCooldown', value: 6 },
    ],
  },
  {
    id: 'flaky',
    label: m('scen.cb.flaky.label'),
    description: m('scen.cb.flaky.desc'),
    reset: true,
    commands: [
      { type: 'setFailureRate', value: 0.4 },
      { type: 'setThreshold', value: 0.5 },
      { type: 'setRps', value: 15 },
    ],
  },
  {
    id: 'strict',
    label: m('scen.cb.strict.label'),
    description: m('scen.cb.strict.desc'),
    reset: true,
    commands: [
      { type: 'setFailureRate', value: 0.25 },
      { type: 'setThreshold', value: 0.2 },
      { type: 'setRps', value: 15 },
    ],
  },
]
