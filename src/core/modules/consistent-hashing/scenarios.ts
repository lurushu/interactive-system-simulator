import type { Scenario } from '@/core/engine/scenarios'
import { m } from '@/i18n/messages'
import type { ConsistentHashingCommand } from './types'

export const CONSISTENT_HASHING_SCENARIOS: Scenario<ConsistentHashingCommand>[] = [
  {
    id: 'add-server',
    label: m('scen.ch.add-server.label'),
    description: m('scen.ch.add-server.desc'),
    reset: true,
    commands: [{ type: 'addServer' }],
  },
  {
    id: 'crash',
    label: m('scen.ch.crash.label'),
    description: m('scen.ch.crash.desc'),
    reset: true,
    commands: [{ type: 'removeServer', serverId: 's2' }],
  },
  {
    id: 'no-vnodes',
    label: m('scen.ch.no-vnodes.label'),
    description: m('scen.ch.no-vnodes.desc'),
    reset: true,
    commands: [{ type: 'setVirtualNodes', count: 1 }],
  },
  {
    id: 'many-vnodes',
    label: m('scen.ch.many-vnodes.label'),
    description: m('scen.ch.many-vnodes.desc'),
    reset: true,
    commands: [{ type: 'setVirtualNodes', count: 16 }],
  },
]
