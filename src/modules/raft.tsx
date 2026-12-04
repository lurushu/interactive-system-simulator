import { m } from '@/i18n/messages'
import { DEFAULT_CONFIG } from '@/core/modules/raft/config'
import { RaftSim } from '@/core/modules/raft/RaftSim'
import { RAFT_SCENARIOS } from '@/core/modules/raft/scenarios'
import type { RaftCommand, RaftSnapshot } from '@/core/modules/raft/types'
import { raftDrawer } from '@/renderer/drawers/raftDrawer'
import { RaftSettings } from '@/ui/panels/ModuleSettings/RaftSettings'
import type { ModuleView } from './types'
import { scenarioSupport } from './scenarioSupport'

export const raftView: ModuleView<RaftSnapshot, RaftCommand> = {
  id: 'raft',
  label: 'Raft Consensus',
  description: m('raft.description'),
  createSimulation: () => new RaftSim(DEFAULT_CONFIG),
  drawer: raftDrawer,
  renderSettings: (sim) => <RaftSettings sim={sim} />,
  ...scenarioSupport<RaftSnapshot, RaftCommand>(RAFT_SCENARIOS),
}
