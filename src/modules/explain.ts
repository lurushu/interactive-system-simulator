import { m, type Msg } from '@/i18n/messages'

/** Açıklama metni olan modüller; her biri için `explain.<id>.how|watch|try` anahtarları sözlükte bulunur. */
const EXPLAINED = [
  'load-balancer',
  'rate-limiter',
  'btree-index',
  'consistent-hashing',
  'cache',
  'circuit-breaker',
  'raft',
  'bloom-filter',
  'message-queue',
  'replication',
  'quorum',
  'lsm-tree',
  'skip-list',
  'trie',
] as const

type ExplainId = (typeof EXPLAINED)[number]

export interface Explanation {
  how: Msg
  watch: Msg
  try: Msg
}

const isExplainId = (id: string): id is ExplainId => (EXPLAINED as readonly string[]).includes(id)

/** Modülün "nasıl çalışır / nelere bakmalı / deneyin" metinleri; yoksa null. */
export function explanationFor(moduleId: string): Explanation | null {
  if (!isExplainId(moduleId)) return null
  return {
    how: m(`explain.${moduleId}.how`),
    watch: m(`explain.${moduleId}.watch`),
    try: m(`explain.${moduleId}.try`),
  }
}
