import type { Scenario } from '@/core/engine/scenarios'
import { m } from '@/i18n/messages'
import type { QuorumCommand } from './types'

export const QUORUM_SCENARIOS: Scenario<QuorumCommand>[] = [
  {
    id: 'strong',
    label: m('scen.quorum.strong.label'),
    description: m('scen.quorum.strong.desc'),
    reset: true,
    commands: [
      { type: 'setMode', mode: 'cp' },
      { type: 'setWriteQuorum', value: 3 },
      { type: 'setReadQuorum', value: 3 },
      { type: 'setPartition', active: false },
    ],
  },
  {
    id: 'weak',
    label: m('scen.quorum.weak.label'),
    description: m('scen.quorum.weak.desc'),
    reset: true,
    commands: [
      { type: 'setMode', mode: 'cp' },
      { type: 'setWriteQuorum', value: 1 },
      { type: 'setReadQuorum', value: 1 },
      { type: 'setWriteRate', value: 6 },
      { type: 'setReadRate', value: 10 },
      { type: 'setPartition', active: false },
    ],
  },
  {
    id: 'cp-partition',
    label: m('scen.quorum.cp-partition.label'),
    description: m('scen.quorum.cp-partition.desc'),
    reset: true,
    commands: [
      { type: 'setMode', mode: 'cp' },
      { type: 'setWriteQuorum', value: 3 },
      { type: 'setReadQuorum', value: 3 },
      { type: 'setWriterSide', side: 'A' },
      { type: 'setReaderSide', side: 'A' },
      { type: 'setPartition', active: true },
    ],
  },
  {
    id: 'ap-split-brain',
    label: m('scen.quorum.ap-split-brain.label'),
    description: m('scen.quorum.ap-split-brain.desc'),
    reset: true,
    commands: [
      { type: 'setMode', mode: 'ap' },
      { type: 'setWriteQuorum', value: 1 },
      { type: 'setReadQuorum', value: 1 },
      { type: 'setWriterSide', side: 'A' },
      { type: 'setReaderSide', side: 'B' },
      { type: 'setPartition', active: true },
    ],
  },
]
