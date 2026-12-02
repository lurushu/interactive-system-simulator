import { useEffect } from 'react'
import { handleShortcut } from '@/modules/shortcuts'
import type { ModuleRuntime } from '@/modules/useModuleRuntime'

/** Form elemanları odaktayken (yazı yazma, kaydırıcı, düğme) kısayollar devreye girmez. */
const INTERACTIVE = 'input, textarea, select, button, [contenteditable="true"]'

export function useKeyboardShortcuts(runtime: ModuleRuntime | null): void {
  useEffect(() => {
    if (!runtime) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof Element && e.target.closest(INTERACTIVE)) return
      if (handleShortcut(e.key, runtime)) e.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [runtime])
}
