import { m } from '@/i18n/messages'
import { DEFAULT_CONFIG } from '@/core/modules/consistent-hashing/config'
import { ConsistentHashingSim } from '@/core/modules/consistent-hashing/ConsistentHashingSim'
import { CONSISTENT_HASHING_SCENARIOS } from '@/core/modules/consistent-hashing/scenarios'
import type { ConsistentHashingCommand, ConsistentHashingSnapshot } from '@/core/modules/consistent-hashing/types'
import { consistentHashingDrawer } from '@/renderer/drawers/consistentHashingDrawer'
import { ConsistentHashingSettings } from '@/ui/panels/ModuleSettings/ConsistentHashingSettings'
import { scenarioSupport } from './scenarioSupport'
import type { ModuleView } from './types'

export const consistentHashingView: ModuleView<ConsistentHashingSnapshot, ConsistentHashingCommand> = {
  id: 'consistent-hashing',
  label: 'Consistent Hashing',
  description: m('ch.description'),
  createSimulation: () => new ConsistentHashingSim(DEFAULT_CONFIG),
  drawer: consistentHashingDrawer,
  renderSettings: (sim) => <ConsistentHashingSettings sim={sim} />,
  ...scenarioSupport<ConsistentHashingSnapshot, ConsistentHashingCommand>(CONSISTENT_HASHING_SCENARIOS),
}
