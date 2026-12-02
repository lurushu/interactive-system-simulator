import type { Simulation } from '@/core/engine/Simulation'
import type { AnyModuleView } from '@/modules/types'
import { usePolledState } from '../hooks/usePolledState'

/** Karşılaştırma modunda sahnenin köşesinde hangi taraf ve hangi algoritma olduğunu gösterir. */
export function SideBadge({ side, view, sim }: { side: 'A' | 'B'; view: AnyModuleView; sim: Simulation<unknown, never> }) {
  const { name } = usePolledState(() => ({ name: view.compare?.describe(sim.getSnapshot()) ?? '' }), 200)
  return (
    <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-xs ring-1 ring-inset ring-white/8 backdrop-blur">
      <span className="font-semibold text-sky-300">{side}</span>
      <span className="text-slate-300">{name}</span>
    </div>
  )
}
