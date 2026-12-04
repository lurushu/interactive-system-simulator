import { m } from '@/i18n/messages'
import { DEFAULT_CONFIG } from '@/core/modules/trie/config'
import { TrieSim } from '@/core/modules/trie/TrieSim'
import { TRIE_SCENARIOS } from '@/core/modules/trie/scenarios'
import type { TrieCommand, TrieSnapshot } from '@/core/modules/trie/types'
import { trieDrawer } from '@/renderer/drawers/trieDrawer'
import { TrieSettings } from '@/ui/panels/ModuleSettings/TrieSettings'
import type { ModuleView } from './types'
import { scenarioSupport } from './scenarioSupport'

export const trieView: ModuleView<TrieSnapshot, TrieCommand> = {
  id: 'trie',
  label: 'Trie',
  description: m('trie.description'),
  createSimulation: () => new TrieSim(DEFAULT_CONFIG),
  drawer: trieDrawer,
  renderSettings: (sim) => <TrieSettings sim={sim} />,
  ...scenarioSupport<TrieSnapshot, TrieCommand>(TRIE_SCENARIOS),
}
