import type { ModuleRuntime } from '@/modules/useModuleRuntime'
import { useEffect, useState } from 'react'
import type { Metric } from '@/core/engine/types'
import { CompareMetricsTable } from './CompareMetrics'

const REFRESH_MS = 250

/** Çalışan iki simülasyonun metriklerini düzenli aralıkla okuyup yan yana gösterir. */
export function ComparePanel({ runtime }: { runtime: ModuleRuntime }) {
  const { sim, simB, view } = runtime
  const [state, setState] = useState<{ a: Metric[]; b: Metric[]; nameA: string; nameB: string }>(() => read())

  function read() {
    return {
      a: sim.getMetrics(),
      b: simB?.getMetrics() ?? [],
      nameA: view.compare?.describe(sim.getSnapshot()) ?? 'A',
      nameB: simB ? (view.compare?.describe(simB.getSnapshot()) ?? 'B') : 'B',
    }
  }

  useEffect(() => {
    const id = setInterval(() => setState(read()), REFRESH_MS)
    return () => clearInterval(id)
    // read yalnızca runtime'a bağlı; runtime değişince yeniden kurulur.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runtime])

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-slate-400">
        <span className="text-sky-300">A</span>: {state.nameA} · <span className="text-amber-300">B</span>: {state.nameB}
      </p>
      <CompareMetricsTable {...state} />
    </div>
  )
}
