import { useEffect, useRef, useState } from 'react'
import type { ModuleRuntime } from '@/modules/useModuleRuntime'
import { BUTTON_ZOOM_FACTOR, SceneRenderer } from '@/renderer/SceneRenderer'
import { SceneToolbar } from './SceneToolbar'

/** `?perf` ile açılınca köşede FPS ve çizim süresi görünür (tarayıcıda performansı ölçmek için). */
const SHOW_STATS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('perf')

/** Sahne tuvali: runner her kare ürettiğinde simülasyonun görüntüsünü çizer. Köşede araç çubuğu vardır. */
export function StageCanvas({ runtime }: { runtime: ModuleRuntime | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<SceneRenderer | null>(null)
  const [gridVisible, setGridVisible] = useState(true)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !runtime) return

    const renderer = new SceneRenderer(canvas, runtime.drawer, { showStats: SHOW_STATS })
    rendererRef.current = renderer
    const render = () => renderer.render(runtime.sim.getSnapshot())
    render()
    const unsubscribe = runtime.runner.onFrame(render)
    return () => {
      unsubscribe()
      renderer.dispose()
      rendererRef.current = null
    }
  }, [runtime])

  // Renderer yeniden kurulunca (modül değişince) seçili ızgara durumu ona da uygulanır.
  useEffect(() => {
    rendererRef.current?.setGridVisible(gridVisible)
  }, [gridVisible, runtime])

  return (
    <>
      <canvas ref={canvasRef} className="block h-full w-full touch-none" />
      {runtime && (
        <SceneToolbar
          onZoomIn={() => rendererRef.current?.zoomBy(BUTTON_ZOOM_FACTOR)}
          onZoomOut={() => rendererRef.current?.zoomBy(1 / BUTTON_ZOOM_FACTOR)}
          onFit={() => rendererRef.current?.fit()}
          gridVisible={gridVisible}
          onToggleGrid={() => setGridVisible((v) => !v)}
        />
      )}
    </>
  )
}
