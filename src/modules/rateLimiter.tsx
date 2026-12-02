import { DEFAULT_CONFIG } from '@/core/modules/rate-limiter/config'
import { RateLimiterSim } from '@/core/modules/rate-limiter/RateLimiterSim'
import type { RateLimiterCommand, RateLimiterSnapshot } from '@/core/modules/rate-limiter/types'
import { RATE_LIMITER_SCENARIOS } from '@/core/modules/rate-limiter/scenarios'
import { rateLimiterDrawer } from '@/renderer/drawers/rateLimiterDrawer'
import { RateLimiterAlgorithmPicker, RateLimiterSettings } from '@/ui/panels/ModuleSettings/RateLimiterSettings'
import type { ModuleView } from './types'
import { scenarioSupport } from './scenarioSupport'

export const rateLimiterView: ModuleView<RateLimiterSnapshot, RateLimiterCommand> = {
  id: 'rate-limiter',
  label: 'Rate Limiter',
  description: 'Token Bucket, Leaky Bucket, Fixed ve Sliding Window sınırlayıcılarını karşılaştırın.',
  createSimulation: () => new RateLimiterSim(DEFAULT_CONFIG),
  drawer: rateLimiterDrawer,
  renderSettings: (sim) => <RateLimiterSettings sim={sim} />,
  compare: {
    isPerSide: (command) => command.type === 'setAlgorithm',
    setupSideB: (sim) => sim.dispatch({ type: 'setAlgorithm', algorithm: 'leaky-bucket' }),
    describe: (snapshot) => snapshot.algorithmLabel,
    renderSideSettings: (sim) => <RateLimiterAlgorithmPicker sim={sim} />,
  },
  ...scenarioSupport<RateLimiterSnapshot, RateLimiterCommand>(RATE_LIMITER_SCENARIOS),
}
