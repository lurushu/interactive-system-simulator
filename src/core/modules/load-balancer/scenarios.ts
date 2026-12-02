import type { Scenario } from '@/core/engine/scenarios'
import { m } from '@/i18n/messages'
import type { LoadBalancerCommand } from './types'

export const LOAD_BALANCER_SCENARIOS: Scenario<LoadBalancerCommand>[] = [
  {
    id: 'balanced',
    label: m('scen.lb.balanced.label'),
    description: m('scen.lb.balanced.desc'),
    reset: true,
    commands: [
      { type: 'setStrategy', strategy: 'round-robin' },
      { type: 'setRps', value: 20 },
    ],
  },
  {
    id: 'overload-rr',
    label: m('scen.lb.overload-rr.label'),
    description: m('scen.lb.overload-rr.desc'),
    reset: true,
    commands: [
      { type: 'setStrategy', strategy: 'round-robin' },
      { type: 'setRps', value: 40 },
    ],
  },
  {
    id: 'overload-weighted',
    label: m('scen.lb.overload-weighted.label'),
    description: m('scen.lb.overload-weighted.desc'),
    reset: true,
    commands: [
      { type: 'setStrategy', strategy: 'weighted-round-robin' },
      { type: 'setRps', value: 40 },
    ],
  },
  {
    id: 'server-crash',
    label: m('scen.lb.server-crash.label'),
    description: m('scen.lb.server-crash.desc'),
    reset: true,
    commands: [
      { type: 'setStrategy', strategy: 'least-connections' },
      { type: 'setRps', value: 28 },
      { type: 'setServerHealthy', serverId: 's3', healthy: false },
    ],
  },
  {
    id: 'sticky',
    label: m('scen.lb.sticky.label'),
    description: m('scen.lb.sticky.desc'),
    reset: true,
    commands: [
      { type: 'setStrategy', strategy: 'ip-hash' },
      { type: 'setRps', value: 20 },
    ],
  },
]
