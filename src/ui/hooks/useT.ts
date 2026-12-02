import { useMemo } from 'react'
import { createTranslator, type Translate } from '@/i18n'
import { useLang } from './useLang'

/** Seçili dile göre çeviri fonksiyonu; dil değişince kullanan bileşenler yeniden çizilir. */
export function useT(): Translate {
  const lang = useLang()
  return useMemo(() => createTranslator(lang), [lang])
}
