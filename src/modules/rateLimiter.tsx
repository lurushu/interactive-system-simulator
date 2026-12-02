import { DEFAULT_CONFIG } from '@/core/modules/rate-limiter/config'
import { RateLimiterSim } from '@/core/modules/rate-limiter/RateLimiterSim'
import type { RateLimiterCommand, RateLimiterSnapshot } from '@/core/modules/rate-limiter/types'
import { rateLimiterDrawer } from '@/renderer/drawers/rateLimiterDrawer'
import { RateLimiterSettings } from '@/ui/panels/ModuleSettings/RateLimiterSettings'
import type { ModuleView } from './types'

export const rateLimiterView: ModuleView<RateLimiterSnapshot, RateLimiterCommand> = {
  id: 'rate-limiter',
  label: 'Rate Limiter',
  description: 'Token Bucket, Leaky Bucket, Fixed ve Sliding Window sınırlayıcılarını karşılaştırın.',
  createSimulation: () => new RateLimiterSim(DEFAULT_CONFIG),
  drawer: rateLimiterDrawer,
  renderSettings: (sim) => <RateLimiterSettings sim={sim} />,
}
