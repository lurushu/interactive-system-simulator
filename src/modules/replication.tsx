import { m } from '@/i18n/messages'
import { DEFAULT_CONFIG } from '@/core/modules/replication/config'
import { ReplicationSim } from '@/core/modules/replication/ReplicationSim'
import { REPLICATION_SCENARIOS } from '@/core/modules/replication/scenarios'
import type { ReplicationCommand, ReplicationSnapshot } from '@/core/modules/replication/types'
import { replicationDrawer } from '@/renderer/drawers/replicationDrawer'
import { ReplicationSettings } from '@/ui/panels/ModuleSettings/ReplicationSettings'
import type { ModuleView } from './types'
import { scenarioSupport } from './scenarioSupport'

export const replicationView: ModuleView<ReplicationSnapshot, ReplicationCommand> = {
  id: 'replication',
  label: 'DB Replication',
  description: m('repl.description'),
  createSimulation: () => new ReplicationSim(DEFAULT_CONFIG),
  drawer: replicationDrawer,
  renderSettings: (sim) => <ReplicationSettings sim={sim} />,
  ...scenarioSupport<ReplicationSnapshot, ReplicationCommand>(REPLICATION_SCENARIOS),
}
