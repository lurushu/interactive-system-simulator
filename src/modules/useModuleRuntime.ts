import { useEffect, useMemo } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import { SimPair } from '@/core/engine/SimPair'
import type { SceneDrawer } from '@/renderer/SceneRenderer'
import { startMetricsPublisher } from '@/runtime/MetricsPublisher'
import { CommandRecorder } from '@/runtime/CommandRecorder'
import { SimulationRunner } from '@/runtime/SimulationRunner'
import { useEventLogStore } from '@/state/eventLogStore'
import { useMetricsStore } from '@/state/metricsStore'
import type { AnyModuleView } from './types'

export interface ModuleRuntime {
  view: AnyModuleView
  /** Tek modda simülasyon; karşılaştırmada A tarafı. */
  sim: Simulation<unknown, never>
  /** Karşılaştırma modunda B tarafı; tek modda null. */
  simB: Simulation<unknown, never> | null
  runner: SimulationRunner
  /** Tek modda gönderilen komutların kaydı (kurulumu dışa aktarmak için); karşılaştırmada null. */
  recorder: CommandRecorder<unknown, never> | null
  drawer: SceneDrawer<unknown>
}

/** Modül için simülasyon + runner oluşturur; bileşen bağlıyken döngüyü ve metrik yayınını çalıştırır. */
export function useModuleRuntime(view: AnyModuleView | null, compare = false): ModuleRuntime | null {
  const runtime = useMemo<ModuleRuntime | null>(() => {
    if (!view) return null
    if (compare && view.compare) {
      // İki bağımsız simülasyon, tek runner (= tek sanal saat) ile ilerler.
      const pair = new SimPair(view.createSimulation(), view.createSimulation(), view.compare.isPerSide)
      view.compare.setupSideB(pair.b)
      return { view, sim: pair.side('a'), simB: pair.side('b'), runner: new SimulationRunner(pair), recorder: null, drawer: view.drawer }
    }
    const recorder = new CommandRecorder(view.createSimulation())
    return { view, sim: recorder, simB: null, runner: new SimulationRunner(recorder), recorder, drawer: view.drawer }
  }, [view, compare])

  useEffect(() => {
    if (!runtime) return
    const { publish, clear } = useMetricsStore.getState()
    const stopPublisher = startMetricsPublisher(runtime.runner, runtime.sim, publish)
    const log = useEventLogStore.getState()
    const stopEvents = runtime.sim.onEvent((event) => log.add(event))
    const stopReset = runtime.runner.onReset(() => log.clear())
    // Hareketi azaltma tercihi olan kullanıcıda simülasyon duraklamış açılır (Adım / Devam ile ilerler).
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) runtime.runner.setPaused(true)
    runtime.runner.start()
    return () => {
      runtime.runner.stop()
      stopPublisher()
      stopEvents()
      stopReset()
      clear()
      log.clear()
    }
  }, [runtime])

  return runtime
}
