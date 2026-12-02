import type { Simulation } from '@/core/engine/Simulation'
import type { Scenario, ScenarioInfo } from '@/core/engine/scenarios'
import { applyScenario } from '@/runtime/applyScenario'

/** Senaryo listesinden, ModuleView'a yayılacak `scenarios` ve `applyScenario` alanlarını üretir. */
export function scenarioSupport<TSnapshot, TCommand>(list: readonly Scenario<TCommand>[]) {
  const scenarios: readonly ScenarioInfo[] = list.map(({ id, label, description }) => ({ id, label, description }))
  return {
    scenarios,
    applyScenario(id: string, sim: Simulation<TSnapshot, TCommand>, reset: () => void): void {
      const scenario = list.find((s) => s.id === id)
      if (!scenario) throw new Error(`Bilinmeyen senaryo: ${id}`)
      applyScenario(sim, scenario, reset)
    },
  }
}
