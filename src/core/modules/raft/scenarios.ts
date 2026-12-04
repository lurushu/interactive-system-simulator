import type { Scenario } from '@/core/engine/scenarios'
import { m } from '@/i18n/messages'
import type { RaftCommand } from './types'

export const RAFT_SCENARIOS: Scenario<RaftCommand>[] = [
  {
    id: 'startup',
    label: m('scen.raft.startup.label'),
    description: m('scen.raft.startup.desc'),
    reset: true,
    commands: [
      { type: 'setLatency', value: 0.35 },
      { type: 'setPacketLoss', value: 0 },
    ],
  },
  {
    id: 'lossy',
    label: m('scen.raft.lossy.label'),
    description: m('scen.raft.lossy.desc'),
    reset: true,
    commands: [
      { type: 'setLatency', value: 0.6 },
      { type: 'setPacketLoss', value: 0.35 },
    ],
  },
  {
    id: 'quorum-loss',
    label: m('scen.raft.quorum-loss.label'),
    description: m('scen.raft.quorum-loss.desc'),
    reset: true,
    commands: [
      { type: 'crash', nodeId: 2 },
      { type: 'crash', nodeId: 3 },
      { type: 'crash', nodeId: 4 },
    ],
  },
]
