import type { Scenario } from '@/core/engine/scenarios'
import { m } from '@/i18n/messages'
import type { ReplicationCommand } from './types'

export const REPLICATION_SCENARIOS: Scenario<ReplicationCommand>[] = [
  {
    id: 'async-lag',
    label: m('scen.repl.async-lag.label'),
    description: m('scen.repl.async-lag.desc'),
    reset: true,
    commands: [
      { type: 'setMode', mode: 'async' },
      { type: 'setReplicationDelay', value: 1.5 },
      { type: 'setWriteRate', value: 8 },
      { type: 'setReadRate', value: 15 },
      { type: 'setReadFromReplicas', value: true },
    ],
  },
  {
    id: 'sync-safe',
    label: m('scen.repl.sync-safe.label'),
    description: m('scen.repl.sync-safe.desc'),
    reset: true,
    commands: [
      { type: 'setMode', mode: 'sync' },
      { type: 'setReplicationDelay', value: 1.5 },
      { type: 'setWriteRate', value: 8 },
      { type: 'setReadRate', value: 15 },
      { type: 'setReadFromReplicas', value: true },
    ],
  },
  {
    id: 'failover-loss',
    label: m('scen.repl.failover-loss.label'),
    description: m('scen.repl.failover-loss.desc'),
    reset: true,
    commands: [
      { type: 'setMode', mode: 'async' },
      { type: 'setReplicationDelay', value: 2 },
      { type: 'setWriteRate', value: 12 },
      { type: 'setReadRate', value: 5 },
    ],
  },
  {
    id: 'read-primary',
    label: m('scen.repl.read-primary.label'),
    description: m('scen.repl.read-primary.desc'),
    reset: true,
    commands: [
      { type: 'setMode', mode: 'async' },
      { type: 'setReplicationDelay', value: 1.5 },
      { type: 'setReadFromReplicas', value: false },
    ],
  },
]
