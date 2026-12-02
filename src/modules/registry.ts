import { btreeView } from './btree'
import { cacheView } from './cache'
import { consistentHashingView } from './consistentHashing'
import { loadBalancerView } from './loadBalancer'
import { rateLimiterView } from './rateLimiter'
import type { ModuleInfo } from './types'

/**
 * Menüyü ve sahneyi besleyen tek liste. Yeni modül = buraya bir satır.
 * `createSimulation` içermeyen bir `ModuleInfo` eklenirse menüde "yakında" olarak görünür.
 */
export const MODULES: readonly ModuleInfo[] = [loadBalancerView, rateLimiterView, btreeView, consistentHashingView, cacheView]
