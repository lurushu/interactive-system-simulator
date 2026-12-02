import { DEFAULT_CONFIG } from '@/core/modules/cache/config'
import { CacheSim } from '@/core/modules/cache/CacheSim'
import { CACHE_SCENARIOS } from '@/core/modules/cache/scenarios'
import type { CacheCommand, CacheSnapshot } from '@/core/modules/cache/types'
import { cacheDrawer } from '@/renderer/drawers/cacheDrawer'
import { CacheSettings } from '@/ui/panels/ModuleSettings/CacheSettings'
import { scenarioSupport } from './scenarioSupport'
import type { ModuleView } from './types'

export const cacheView: ModuleView<CacheSnapshot, CacheCommand> = {
  id: 'cache',
  label: 'Cache (LRU / LFU)',
  description: 'Cache-aside akışında hit/miss, LRU ve LFU tahliye stratejilerinin hit oranı ve gecikmeye etkisini karşılaştırın.',
  createSimulation: () => new CacheSim(DEFAULT_CONFIG),
  drawer: cacheDrawer,
  renderSettings: (sim) => <CacheSettings sim={sim} />,
  ...scenarioSupport<CacheSnapshot, CacheCommand>(CACHE_SCENARIOS),
}
