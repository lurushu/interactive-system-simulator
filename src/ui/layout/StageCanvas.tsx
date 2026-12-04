import { useEffect, useRef, useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import type { ModuleRuntime } from '@/modules/useModuleRuntime'
import { BUTTON_ZOOM_FACTOR, SceneRenderer } from '@/renderer/SceneRenderer'
import { useAppStore } from '@/state/appStore'
import { useLang } from '../hooks/useLang'
import { useT } from '../hooks/useT'
import { SceneToolbar } from './SceneToolbar'

/** `?perf` ile açılınca köşede FPS ve çizim süresi görünür (tarayıcıda performansı ölçmek için). */
const SHOW_STATS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('perf')

/**
 * Sahne tuvali: runner her kare ürettiğinde simülasyonun görüntüsünü çizer. Köşede araç çubuğu vardır.
 * `sim` verilmezse runtime.sim çizilir; karşılaştırma modunda B tarafı için runtime.simB verilir.
 */
export function StageCanvas({ runtime, sim: simProp }: { runtime: ModuleRuntime | null; sim?: Simulation<unknown, never> }) {
  const sim = simProp ?? runtime?.sim
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<SceneRenderer | null>(null)
  const [gridVisible, setGridVisible] = useState(true)
  const t = useT()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !runtime || !sim) return

    const renderer = new SceneRenderer(canvas, runtime.drawer, { showStats: SHOW_STATS, lang: useAppStore.getState().lang })
    rendererRef.current = renderer
    const render = () => renderer.render(sim.getSnapshot())
    render()
    const unsubscribe = runtime.runner.onFrame(render)
    return () => {
      unsubscribe()
      renderer.dispose()
      rendererRef.current = null
    }
  }, [runtime, sim])

  // Dil değişince canvas yazıları anında yenilenir.
  const lang = useLang()
  useEffect(() => {
    rendererRef.current?.setLang(lang)
  }, [lang, runtime])

  // Renderer yeniden kurulunca (modül değişince) seçili ızgara durumu ona da uygulanır.
  useEffect(() => {
    rendererRef.current?.setGridVisible(gridVisible)
  }, [gridVisible, runtime])

  return (
    <>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={runtime ? `${runtime.view.label}: ${t(runtime.view.description)}` : undefined}
        className="block h-full w-full touch-none"
      />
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
