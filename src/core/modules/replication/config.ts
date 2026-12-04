import type { ReplicationConfig } from './types'

export const DEFAULT_CONFIG: ReplicationConfig = {
  replicas: 3,
  mode: 'async',
  writeRate: 6,
  readRate: 12,
  replicationDelay: 0.8,
  readFromReplicas: true,
  failoverTime: 2,
  travelTime: 0.35,
  seed: 41,
}

export const MAX_RATE = 100
export const MAX_DELAY = 3
