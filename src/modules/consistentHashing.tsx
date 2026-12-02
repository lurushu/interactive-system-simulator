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
  description: 'Sunucu eklenip çıkarılınca yalnızca komşu anahtarların taşındığını, sanal düğümlerin dengeyi artırdığını izleyin.',
  createSimulation: () => new ConsistentHashingSim(DEFAULT_CONFIG),
  drawer: consistentHashingDrawer,
  renderSettings: (sim) => <ConsistentHashingSettings sim={sim} />,
  ...scenarioSupport<ConsistentHashingSnapshot, ConsistentHashingCommand>(CONSISTENT_HASHING_SCENARIOS),
}
