import { useT } from '../hooks/useT'

interface SceneToolbarProps {
  onZoomIn: () => void
  onZoomOut: () => void
  onFit: () => void
  gridVisible: boolean
  onToggleGrid: () => void
}

const buttonClass =
  'flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-xs font-medium transition-colors'

/** Sahnenin köşesindeki yakınlaştır / uzaklaştır / sığdır / ızgara düğmeleri. */
export function SceneToolbar({ onZoomIn, onZoomOut, onFit, gridVisible, onToggleGrid }: SceneToolbarProps) {
  const t = useT()
  const idle = 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
  return (
    <div role="toolbar" aria-label={t('toolbar.label')} className="absolute bottom-4 right-4 flex gap-0.5 rounded-lg bg-slate-900/80 p-1 ring-1 ring-inset ring-white/8 backdrop-blur">
      <button type="button" aria-label={t('toolbar.zoomIn')} title={t('toolbar.zoomIn')} onClick={onZoomIn} className={`${buttonClass} ${idle}`}>
        +
      </button>
      <button type="button" aria-label={t('toolbar.zoomOut')} title={t('toolbar.zoomOut')} onClick={onZoomOut} className={`${buttonClass} ${idle}`}>
        −
      </button>
      <button type="button" aria-label={t('toolbar.fit')} title={t('toolbar.fitTitle')} onClick={onFit} className={`${buttonClass} ${idle}`}>
        {t('toolbar.fit')}
      </button>
      <button
        type="button"
        aria-label={t('toolbar.grid')}
        aria-pressed={gridVisible}
        title={t('toolbar.gridTitle')}
        onClick={onToggleGrid}
        className={`${buttonClass} ${
          gridVisible ? 'bg-sky-400/15 text-sky-200' : idle
        }`}
      >
        {t('toolbar.grid')}
      </button>
    </div>
  )
}
