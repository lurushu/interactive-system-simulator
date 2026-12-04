import type { TrieConfig } from './types'

export const DEFAULT_CONFIG: TrieConfig = {
  insertRate: 0.6,
  searchRate: 0.6,
  initialWords: 8,
  seed: 91,
}

export const MAX_WORDS = 30
export const MAX_WORD_LENGTH = 10
export const MAX_RATE = 10
export const OP_DISPLAY_TIME = 3
export const MAX_COMPLETIONS = 8

/** Önek paylaşımı gösteren örnek kelimeler (ortak köklü gruplar). */
export const SAMPLE_WORDS: readonly string[] = [
  'car', 'card', 'care', 'careful', 'cart', 'cat', 'catch', 'cater',
  'dog', 'dot', 'door', 'dorm', 'double', 'down',
  'tea', 'team', 'tear', 'ten', 'tent', 'term', 'test', 'text',
  'to', 'top', 'tow', 'town', 'toy', 'tree', 'trip', 'true',
]
