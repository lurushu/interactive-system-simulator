import type { QuorumConfig } from './types'

export const DEFAULT_CONFIG: QuorumConfig = {
  nodes: 5,
  writeQuorum: 3,
  readQuorum: 3,
  mode: 'cp',
  writeRate: 3,
  readRate: 6,
  writerSide: 'B',
  readerSide: 'B',
  travelTime: 0.4,
  antiEntropyInterval: 1.5,
  seed: 61,
}

export const MAX_RATE = 50
/** Düğümler: 0-1 A tarafında, kalanlar B tarafında (bölünme 2 | 3). */
export const SIDE_A_COUNT = 2
