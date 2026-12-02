import type { Msg } from '@/i18n/messages'

/**
 * Hazır senaryo: bir modülü bilinen ilginç bir duruma getiren komut listesi.
 * Saf veridir; nasıl uygulanacağını runtime/applyScenario belirler.
 */
export interface Scenario<TCommand> {
  id: string
  label: Msg
  /** Butonun altında / ipucunda gösterilen kısa açıklama: ne görmeyi bekleyin. */
  description: Msg
  /** true ise senaryo önce simülasyonu başa sarar (temiz bir başlangıç için). */
  reset: boolean
  commands: TCommand[]
}

/** Arayüzün butonları çizmek için ihtiyaç duyduğu, komut tipinden bağımsız özet. */
export type ScenarioInfo = Pick<Scenario<unknown>, 'id' | 'label' | 'description'>
