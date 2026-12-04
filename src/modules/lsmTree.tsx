import { m } from '@/i18n/messages'
import { DEFAULT_CONFIG } from '@/core/modules/lsm-tree/config'
import { LsmSim } from '@/core/modules/lsm-tree/LsmSim'
import { LSM_SCENARIOS } from '@/core/modules/lsm-tree/scenarios'
import type { LsmCommand, LsmSnapshot } from '@/core/modules/lsm-tree/types'
import { lsmDrawer } from '@/renderer/drawers/lsmDrawer'
import { LsmSettings } from '@/ui/panels/ModuleSettings/LsmSettings'
import type { ModuleView } from './types'
import { scenarioSupport } from './scenarioSupport'

export const lsmTreeView: ModuleView<LsmSnapshot, LsmCommand> = {
  id: 'lsm-tree',
  label: 'LSM-Tree',
  description: m('lsm.description'),
  createSimulation: () => new LsmSim(DEFAULT_CONFIG),
  drawer: lsmDrawer,
  renderSettings: (sim) => <LsmSettings sim={sim} />,
  ...scenarioSupport<LsmSnapshot, LsmCommand>(LSM_SCENARIOS),
}
