interface SceneToolbarProps {
  onZoomIn: () => void
  onZoomOut: () => void
  onFit: () => void
  gridVisible: boolean
  onToggleGrid: () => void
}

const buttonClass =
  'flex h-8 min-w-8 items-center justify-center rounded-md border px-2 text-sm transition-colors'

/** Sahnenin köşesindeki yakınlaştır / uzaklaştır / sığdır / ızgara düğmeleri. */
export function SceneToolbar({ onZoomIn, onZoomOut, onFit, gridVisible, onToggleGrid }: SceneToolbarProps) {
  const idle = 'border-slate-700 bg-slate-900/90 text-slate-300 hover:bg-slate-800'
  return (
    <div role="toolbar" aria-label="Sahne araçları" className="absolute bottom-3 right-3 flex gap-1">
      <button type="button" aria-label="Yakınlaştır" title="Yakınlaştır" onClick={onZoomIn} className={`${buttonClass} ${idle}`}>
        +
      </button>
      <button type="button" aria-label="Uzaklaştır" title="Uzaklaştır" onClick={onZoomOut} className={`${buttonClass} ${idle}`}>
        −
      </button>
      <button type="button" aria-label="Sığdır" title="Diyagramı sahneye sığdır" onClick={onFit} className={`${buttonClass} ${idle}`}>
        Sığdır
      </button>
      <button
        type="button"
        aria-label="Izgara"
        aria-pressed={gridVisible}
        title="Izgarayı aç/kapat"
        onClick={onToggleGrid}
        className={`${buttonClass} ${
          gridVisible ? 'border-sky-400/50 bg-sky-400/10 text-sky-300' : idle
        }`}
      >
        Izgara
      </button>
    </div>
  )
}
