import { useSyncExternalStore } from 'react'
import type { Lang } from '@/i18n'
import { useAppStore } from '@/state/appStore'

/** Seçili dil. Uygulama yalnızca istemcide çalışır; sunucu anlık görüntüsü de güncel durumu okur. */
export function useLang(): Lang {
  const read = () => useAppStore.getState().lang
  return useSyncExternalStore(useAppStore.subscribe, read, read)
}
