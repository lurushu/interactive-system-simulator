import { bloomFilterView } from './bloomFilter'
import { btreeView } from './btree'
import { cacheView } from './cache'
import { circuitBreakerView } from './circuitBreaker'
import { consistentHashingView } from './consistentHashing'
import { lsmTreeView } from './lsmTree'
import { skipListView } from './skipList'
import { trieView } from './trie'
import { loadBalancerView } from './loadBalancer'
import { raftView } from './raft'
import { messageQueueView } from './messageQueue'
import { replicationView } from './replication'
import { quorumView } from './quorum'
import { rateLimiterView } from './rateLimiter'
import type { ModuleInfo } from './types'

/**
 * Menüyü ve sahneyi besleyen tek liste. Yeni modül = buraya bir satır.
 * `createSimulation` içermeyen bir `ModuleInfo` eklenirse menüde "yakında" olarak görünür.
 */
export const MODULES: readonly ModuleInfo[] = [loadBalancerView, rateLimiterView, btreeView, consistentHashingView, cacheView, circuitBreakerView, raftView, bloomFilterView, messageQueueView, replicationView, quorumView, lsmTreeView, skipListView, trieView]
