import { createTranslator } from '@/i18n'
import type { SceneTheme } from './SceneRenderer'

/** Çizici testleri için sabit tema. */
export const testTheme: SceneTheme = {
  bg: '#000', surface: '#111', border: '#222', text: '#eee', muted: '#999',
  accent: '#0af', ok: '#0f0', drop: '#f00', queued: '#fa0',
}

/** Çağrıları kaydeden sahte 2D bağlam: DOM olmadan çizici mantığını sınar. */
export function fakeContext() {
  const calls: string[] = []
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (target, prop: string) => {
      if (prop in target) return target[prop]
      // Metin ölçümü (ör. açıklama satırlarını bölmek için): her karakter 6 px.
      if (prop === 'measureText') return (text: string) => ({ width: text.length * 6 })
      return () => {
        calls.push(prop)
      }
    },
    set: (target, prop: string, value) => {
      target[prop] = value
      return true
    },
  }) as unknown as CanvasRenderingContext2D
  return { ctx, calls }
}

/** Çizici testlerinde Türkçe çeviri. */
export const testT = createTranslator('tr')
