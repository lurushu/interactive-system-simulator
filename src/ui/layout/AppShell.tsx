import { useState } from 'react'
import { MODULES } from '@/modules/registry'
import { isReady } from '@/modules/types'
import { useModuleRuntime } from '@/modules/useModuleRuntime'
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts'
import { RightPanel } from './RightPanel'
import { Sidebar } from './Sidebar'
import { StageCanvas } from './StageCanvas'

/**
 * Geniş ekran (lg+): sol menü | sahne | sağ panel.
 * Dar ekran: üstte sekme çubuğu, ortada sahne, altta kaydırılabilir panel.
 */
export function AppShell() {
  const [activeId, setActiveId] = useState(MODULES[0].id)
  const active = MODULES.find((m) => m.id === activeId) ?? MODULES[0]
  const runtime = useModuleRuntime(isReady(active) ? active : null)
  useKeyboardShortcuts(runtime)

  return (
    <div className="grid h-screen grid-cols-1 grid-rows-[auto_minmax(0,1fr)_minmax(0,42vh)] bg-slate-950 text-slate-200 lg:grid-cols-[15rem_1fr_20rem] lg:grid-rows-1">
      <Sidebar modules={MODULES} activeId={activeId} onSelect={setActiveId} />
      <main className="relative min-h-0 min-w-0 border-y border-slate-800 lg:border-x lg:border-y-0">
        <StageCanvas runtime={runtime} />
        {!runtime && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
            <p className="text-slate-300">{active.label} modülü yakında</p>
            <p className="max-w-sm text-sm text-slate-500">{active.description}</p>
          </div>
        )}
      </main>
      <RightPanel key={active.id} runtime={runtime} />
    </div>
  )
}
