import type { ConsistentHashingConfig } from './types'

export const DEFAULT_CONFIG: ConsistentHashingConfig = {
  serverCount: 4,
  virtualNodes: 3,
  keyCount: 72,
}

export const MIN_SERVERS = 1
export const MAX_SERVERS = 8
export const MIN_VIRTUAL_NODES = 1
export const MAX_VIRTUAL_NODES = 20
/** Taşınan anahtarın renk geçişinin sürdüğü sanal süre (saniye). */
export const MIGRATION_TIME = 1.6
