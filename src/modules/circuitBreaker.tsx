import { m } from '@/i18n/messages'
import { DEFAULT_CONFIG } from '@/core/modules/circuit-breaker/config'
import { CircuitBreakerSim } from '@/core/modules/circuit-breaker/CircuitBreakerSim'
import { CIRCUIT_BREAKER_SCENARIOS } from '@/core/modules/circuit-breaker/scenarios'
import type { CircuitBreakerCommand, CircuitBreakerSnapshot } from '@/core/modules/circuit-breaker/types'
import { circuitBreakerDrawer } from '@/renderer/drawers/circuitBreakerDrawer'
import { CircuitBreakerSettings } from '@/ui/panels/ModuleSettings/CircuitBreakerSettings'
import type { ModuleView } from './types'
import { scenarioSupport } from './scenarioSupport'

export const circuitBreakerView: ModuleView<CircuitBreakerSnapshot, CircuitBreakerCommand> = {
  id: 'circuit-breaker',
  label: 'Circuit Breaker',
  description: m('cb.description'),
  createSimulation: () => new CircuitBreakerSim(DEFAULT_CONFIG),
  drawer: circuitBreakerDrawer,
  renderSettings: (sim) => <CircuitBreakerSettings sim={sim} />,
  ...scenarioSupport<CircuitBreakerSnapshot, CircuitBreakerCommand>(CIRCUIT_BREAKER_SCENARIOS),
}
