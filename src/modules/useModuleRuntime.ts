import { useEffect, useMemo } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import type { SceneDrawer } from '@/renderer/SceneRenderer'
import { startMetricsPublisher } from '@/runtime/MetricsPublisher'
import { SimulationRunner } from '@/runtime/SimulationRunner'
import { useMetricsStore } from '@/state/metricsStore'
import type { AnyModuleView } from './types'

export interface ModuleRuntime {
  view: AnyModuleView
  sim: Simulation<unknown, never>
  runner: SimulationRunner
  drawer: SceneDrawer<unknown>
}

/** Modül için simülasyon + runner oluşturur; bileşen bağlıyken döngüyü ve metrik yayınını çalıştırır. */
export function useModuleRuntime(view: AnyModuleView | null): ModuleRuntime | null {
  const runtime = useMemo<ModuleRuntime | null>(() => {
    if (!view) return null
    const sim = view.createSimulation()
    return { view, sim, runner: new SimulationRunner(sim), drawer: view.drawer }
  }, [view])

  useEffect(() => {
    if (!runtime) return
    const { publish, clear } = useMetricsStore.getState()
    const stopPublisher = startMetricsPublisher(runtime.runner, runtime.sim, publish)
    runtime.runner.start()
    return () => {
      runtime.runner.stop()
      stopPublisher()
      clear()
    }
  }, [runtime])

  return runtime
}
