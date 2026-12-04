import { stepSpeed } from '@/runtime/speeds'
import type { ModuleRuntime } from './useModuleRuntime'

/**
 * Klavye kısayolunu çalıştırır; tuş işlendiyse true döner (çağıran preventDefault yapar).
 * Genel kısayollar burada; modüle özgü olanlar (ör. B-Tree'de ←/→) modülün `handleKey`'indedir.
 *
 *   Boşluk: duraklat/devam · R: sıfırla · + / -: hız
 */
export function handleShortcut(key: string, runtime: ModuleRuntime): boolean {
  const { runner } = runtime
  switch (key) {
    case ' ':
      runner.setPaused(!runner.paused)
      return true
    case 'r':
    case 'R':
      runner.reset()
      return true
    case '.':
      runner.step()
      return true
    case '+':
    case '=':
      runner.setSpeed(stepSpeed(runner.speed, 1))
      return true
    case '-':
    case '_':
      runner.setSpeed(stepSpeed(runner.speed, -1))
      return true
    default:
      return runtime.view.handleKey?.(key, runtime.sim) ?? false
  }
}
