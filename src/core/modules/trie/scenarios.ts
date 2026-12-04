import type { Scenario } from '@/core/engine/scenarios'
import { m } from '@/i18n/messages'
import type { TrieCommand } from './types'

export const TRIE_SCENARIOS: Scenario<TrieCommand>[] = [
  {
    id: 'basic',
    label: m('scen.trie.basic.label'),
    description: m('scen.trie.basic.desc'),
    reset: true,
    commands: [
      { type: 'clear' },
      { type: 'insert', word: 'car' },
      { type: 'insert', word: 'card' },
      { type: 'insert', word: 'care' },
      { type: 'insert', word: 'cat' },
      { type: 'setInsertRate', value: 0 },
      { type: 'setSearchRate', value: 0 },
    ],
  },
  {
    id: 'autocomplete',
    label: m('scen.trie.autocomplete.label'),
    description: m('scen.trie.autocomplete.desc'),
    reset: true,
    commands: [
      { type: 'loadSample', count: 30 },
      { type: 'setInsertRate', value: 0 },
      { type: 'setSearchRate', value: 0.5 },
    ],
  },
  {
    id: 'sharing',
    label: m('scen.trie.sharing.label'),
    description: m('scen.trie.sharing.desc'),
    reset: true,
    commands: [
      { type: 'clear' },
      { type: 'insert', word: 'test' },
      { type: 'insert', word: 'tester' },
      { type: 'insert', word: 'testing' },
      { type: 'insert', word: 'tested' },
      { type: 'setInsertRate', value: 0 },
      { type: 'setSearchRate', value: 0 },
    ],
  },
  {
    id: 'growing',
    label: m('scen.trie.growing.label'),
    description: m('scen.trie.growing.desc'),
    reset: true,
    commands: [
      { type: 'clear' },
      { type: 'setInsertRate', value: 1.5 },
      { type: 'setSearchRate', value: 0.3 },
    ],
  },
]
