import type { QueueConfig } from './types'

export const DEFAULT_CONFIG: QueueConfig = {
  partitions: 4,
  consumers: 2,
  producerRate: 20,
  consumerRate: 8,
  skew: 0,
  capacity: 40,
  rebalanceTime: 1.5,
  travelTime: 0.4,
  seed: 33,
}

export const MAX_PARTITIONS = 8
export const MAX_CONSUMERS = 8
export const MAX_RATE = 200
