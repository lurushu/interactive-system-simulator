import { m } from '@/i18n/messages'
import { DEFAULT_CONFIG } from '@/core/modules/bloom-filter/config'
import { BloomSim } from '@/core/modules/bloom-filter/BloomSim'
import { BLOOM_SCENARIOS } from '@/core/modules/bloom-filter/scenarios'
import type { BloomCommand, BloomSnapshot } from '@/core/modules/bloom-filter/types'
import { bloomFilterDrawer } from '@/renderer/drawers/bloomFilterDrawer'
import { BloomFilterSettings } from '@/ui/panels/ModuleSettings/BloomFilterSettings'
import type { ModuleView } from './types'
import { scenarioSupport } from './scenarioSupport'

export const bloomFilterView: ModuleView<BloomSnapshot, BloomCommand> = {
  id: 'bloom-filter',
  label: 'Bloom Filter',
  description: m('bloom.description'),
  createSimulation: () => new BloomSim(DEFAULT_CONFIG),
  drawer: bloomFilterDrawer,
  renderSettings: (sim) => <BloomFilterSettings sim={sim} />,
  ...scenarioSupport<BloomSnapshot, BloomCommand>(BLOOM_SCENARIOS),
}
