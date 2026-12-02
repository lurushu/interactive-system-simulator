import { useEffect, useRef } from 'react'
import type { ModuleRuntime } from '@/modules/useModuleRuntime'
import { SceneRenderer } from '@/renderer/SceneRenderer'

/** `?perf` ile açılınca köşede FPS ve çizim süresi görünür (tarayıcıda performansı ölçmek için). */
const SHOW_STATS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('perf')

/** Sahne tuvali: runner her kare ürettiğinde simülasyonun görüntüsünü çizer. */
export function StageCanvas({ runtime }: { runtime: ModuleRuntime | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !runtime) return

    const renderer = new SceneRenderer(canvas, runtime.drawer, { showStats: SHOW_STATS })
    const render = () => renderer.render(runtime.sim.getSnapshot())
    render()
    const unsubscribe = runtime.runner.onFrame(render)
    return () => {
      unsubscribe()
      renderer.dispose()
    }
  }, [runtime])

  return <canvas ref={canvasRef} className="block h-full w-full touch-none" />
}
