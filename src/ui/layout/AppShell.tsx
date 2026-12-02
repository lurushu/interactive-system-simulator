import { useEffect, useState } from 'react'
import { MODULES } from '@/modules/registry'
import { isReady } from '@/modules/types'
import { useModuleRuntime } from '@/modules/useModuleRuntime'
import { useLang } from '../hooks/useLang'
import { useT } from '../hooks/useT'
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts'
import { RightPanel } from './RightPanel'
import { Sidebar } from './Sidebar'
import { SideBadge } from './SideBadge'
import { StageCanvas } from './StageCanvas'

/**
 * Geniş ekran (lg+): sol menü | sahne | sağ panel.
 * Dar ekran: üstte sekme çubuğu, ortada sahne, altta kaydırılabilir panel.
 */
export function AppShell() {
  const [activeId, setActiveId] = useState(MODULES[0].id)
  const active = MODULES.find((m) => m.id === activeId) ?? MODULES[0]
  const [compareRequested, setCompareRequested] = useState(false)
  const ready = isReady(active) ? active : null
  // Karşılaştırma yalnızca destekleyen modüllerde (Load Balancer, Rate Limiter) açılır.
  const compare = compareRequested && !!ready?.compare
  const runtime = useModuleRuntime(ready, compare)
  useKeyboardShortcuts(runtime)
  const t = useT()
  const lang = useLang()
  // Ekran okuyucular ve tarayıcı için sayfa dili ve sekme başlığı seçili dili izler.
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = t('app.title')
  }, [lang, t])

  return (
    <div className="grid h-screen grid-cols-1 grid-rows-[auto_minmax(0,1fr)_minmax(0,42vh)] bg-slate-950 text-slate-200 lg:grid-cols-[15rem_1fr_20rem] lg:grid-rows-1">
      <Sidebar modules={MODULES} activeId={activeId} onSelect={setActiveId} />
      <main className="relative min-h-0 min-w-0 border-y border-slate-800 lg:border-x lg:border-y-0">
        {runtime?.simB ? (
          <div className="grid h-full grid-rows-2">
            <div className="relative min-h-0 border-b border-slate-800">
              <StageCanvas runtime={runtime} sim={runtime.sim} />
              <SideBadge side="A" view={runtime.view} sim={runtime.sim} />
            </div>
            <div className="relative min-h-0">
              <StageCanvas runtime={runtime} sim={runtime.simB} />
              <SideBadge side="B" view={runtime.view} sim={runtime.simB} />
            </div>
          </div>
        ) : (
          <StageCanvas runtime={runtime} />
        )}
        {!runtime && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
            <p className="text-slate-300">{t('app.soon', { label: active.label })}</p>
            <p className="max-w-sm text-sm text-slate-500">{t(active.description)}</p>
          </div>
        )}
      </main>
      <RightPanel
        key={`${active.id}-${compare}`}
        runtime={runtime}
        compare={compare}
        onToggleCompare={() => setCompareRequested((v) => !v)}
      />
    </div>
  )
}
