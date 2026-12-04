import { bloom } from './bloom'
import { btree } from './btree'
import { cache } from './cache'
import { circuitBreaker } from './circuitBreaker'
import { common } from './common'
import { consistentHashing } from './consistentHashing'
import { explain } from './explain'
import { loadBalancer } from './loadBalancer'
import { lsm } from './lsm'
import { skipList } from './skipList'
import { raft } from './raft'
import { messageQueue } from './messageQueue'
import { replication } from './replication'
import { quorum } from './quorum'
import { rateLimiter } from './rateLimiter'
import { scenarios } from './scenarios'

/** Türkçe sözlük: anahtar kümesinin kaynağıdır. */
export const tr = { ...common, ...loadBalancer, ...rateLimiter, ...btree, ...consistentHashing, ...cache, ...circuitBreaker, ...raft, ...bloom, ...messageQueue, ...replication, ...quorum, ...explain, ...lsm, ...skipList, ...scenarios }
