import { useT } from '../hooks/useT'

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
  const t = useT()
  const idle = 'border-slate-700 bg-slate-900/90 text-slate-300 hover:bg-slate-800'
  return (
    <div role="toolbar" aria-label={t('toolbar.label')} className="absolute bottom-3 right-3 flex gap-1">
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
          gridVisible ? 'border-sky-400/50 bg-sky-400/10 text-sky-300' : idle
        }`}
      >
        {t('toolbar.grid')}
      </button>
    </div>
  )
}
