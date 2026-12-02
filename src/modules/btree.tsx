import { BTreeSim } from '@/core/modules/btree/BTreeSim'
import { DEFAULT_CONFIG } from '@/core/modules/btree/config'
import type { BTreeCommand, BTreeSnapshot } from '@/core/modules/btree/types'
import { BTREE_SCENARIOS } from '@/core/modules/btree/scenarios'
import { btreeDrawer } from '@/renderer/drawers/btreeDrawer'
import { BTreeSettings } from '@/ui/panels/ModuleSettings/BTreeSettings'
import type { ModuleView } from './types'
import { scenarioSupport } from './scenarioSupport'

export const btreeView: ModuleView<BTreeSnapshot, BTreeCommand> = {
  id: 'btree-index',
  label: 'B-Tree Index',
  description: 'Ekleme, silme ve aramada split/merge adımlarını ileri-geri oynatın.',
  createSimulation: () => new BTreeSim(DEFAULT_CONFIG),
  drawer: btreeDrawer,
  renderSettings: (sim) => <BTreeSettings sim={sim} />,
  ...scenarioSupport<BTreeSnapshot, BTreeCommand>(BTREE_SCENARIOS),
  handleKey: (key, sim) => {
    if (key === 'ArrowRight') sim.dispatch({ type: 'stepForward' })
    else if (key === 'ArrowLeft') sim.dispatch({ type: 'stepBack' })
    else return false
    return true
  },
}
