import type { RaftConfig } from './types'

export const DEFAULT_CONFIG: RaftConfig = {
  nodeCount: 5,
  electionTimeoutMin: 1.5,
  electionTimeoutMax: 3,
  heartbeatInterval: 0.5,
  latency: 0.35,
  packetLoss: 0,
  seed: 5,
}

export const MAX_LATENCY = 1.2
