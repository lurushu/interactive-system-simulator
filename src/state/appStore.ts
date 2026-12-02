import { create } from 'zustand'
import { DEFAULT_LANG, isLang, type Lang } from '@/i18n'

const STORAGE_KEY = 'sim.lang'

/** Kayıtlı dili, yoksa varsayılanı (Türkçe) seçer. Depolama erişilemezse sessizce varsayılana döner. */
export function detectInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isLang(saved)) return saved
  } catch {
    /* depolama kapalı */
  }
  return DEFAULT_LANG
}

interface AppState {
  lang: Lang
  setLang(lang: Lang): void
}

export const useAppStore = create<AppState>((set) => ({
  lang: detectInitialLang(),
  setLang: (lang) => {
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      /* depolama kapalı */
    }
    set({ lang })
  },
}))
