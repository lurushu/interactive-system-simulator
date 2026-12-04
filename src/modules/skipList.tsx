import { m } from '@/i18n/messages'
import { DEFAULT_CONFIG } from '@/core/modules/skip-list/config'
import { SkipListSim } from '@/core/modules/skip-list/SkipListSim'
import { SKIP_LIST_SCENARIOS } from '@/core/modules/skip-list/scenarios'
import type { SkipListCommand, SkipListSnapshot } from '@/core/modules/skip-list/types'
import { skipListDrawer } from '@/renderer/drawers/skipListDrawer'
import { SkipListSettings } from '@/ui/panels/ModuleSettings/SkipListSettings'
import type { ModuleView } from './types'
import { scenarioSupport } from './scenarioSupport'

export const skipListView: ModuleView<SkipListSnapshot, SkipListCommand> = {
  id: 'skip-list',
  label: 'Skip List',
  description: m('skip.description'),
  createSimulation: () => new SkipListSim(DEFAULT_CONFIG),
  drawer: skipListDrawer,
  renderSettings: (sim) => <SkipListSettings sim={sim} />,
  ...scenarioSupport<SkipListSnapshot, SkipListCommand>(SKIP_LIST_SCENARIOS),
}
