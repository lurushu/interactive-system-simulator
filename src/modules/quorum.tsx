import { m } from '@/i18n/messages'
import { DEFAULT_CONFIG } from '@/core/modules/quorum/config'
import { QuorumSim } from '@/core/modules/quorum/QuorumSim'
import { QUORUM_SCENARIOS } from '@/core/modules/quorum/scenarios'
import type { QuorumCommand, QuorumSnapshot } from '@/core/modules/quorum/types'
import { quorumDrawer } from '@/renderer/drawers/quorumDrawer'
import { QuorumSettings } from '@/ui/panels/ModuleSettings/QuorumSettings'
import type { ModuleView } from './types'
import { scenarioSupport } from './scenarioSupport'

export const quorumView: ModuleView<QuorumSnapshot, QuorumCommand> = {
  id: 'quorum',
  label: 'Quorum & CAP',
  description: m('quorum.description'),
  createSimulation: () => new QuorumSim(DEFAULT_CONFIG),
  drawer: quorumDrawer,
  renderSettings: (sim) => <QuorumSettings sim={sim} />,
  ...scenarioSupport<QuorumSnapshot, QuorumCommand>(QUORUM_SCENARIOS),
}
