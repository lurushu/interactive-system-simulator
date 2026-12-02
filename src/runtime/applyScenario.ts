import type { Simulation } from '@/core/engine/Simulation'
import type { Scenario } from '@/core/engine/scenarios'

/** Senaryoyu uygular: gerekiyorsa önce `reset` (runner'ın, sanal saati de sıfırlayan sürümü), sonra komutlar. */
export function applyScenario<TCommand>(
  sim: Pick<Simulation<unknown, TCommand>, 'dispatch'>,
  scenario: Scenario<TCommand>,
  reset: () => void,
): void {
  if (scenario.reset) reset()
  for (const command of scenario.commands) sim.dispatch(command)
}
