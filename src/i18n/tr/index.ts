import { btree } from './btree'
import { cache } from './cache'
import { common } from './common'
import { consistentHashing } from './consistentHashing'
import { loadBalancer } from './loadBalancer'
import { rateLimiter } from './rateLimiter'
import { scenarios } from './scenarios'

/** Türkçe sözlük: anahtar kümesinin kaynağıdır. */
export const tr = { ...common, ...loadBalancer, ...rateLimiter, ...btree, ...consistentHashing, ...cache, ...scenarios }
