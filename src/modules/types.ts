import type { ReactNode } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import type { ScenarioInfo } from '@/core/engine/scenarios'
import type { SceneDrawer } from '@/renderer/SceneRenderer'

/** Menüde görünen her modülün ortak bilgisi. */
export interface ModuleInfo {
  id: string
  label: string
  description: string
}

/** Hazır bir modül: simülasyon (core) + sahne çizicisi (renderer) + ayar paneli (ui). */
export interface ModuleView<TSnapshot, TCommand> extends ModuleInfo {
  createSimulation(): Simulation<TSnapshot, TCommand>
  drawer: SceneDrawer<TSnapshot>
  /** Sağ paneldeki modüle özgü ayarlar. Simülasyona yalnızca `dispatch` ile komut gönderir. */
  renderSettings(sim: Simulation<TSnapshot, TCommand>): ReactNode
  /** Modüle özgü klavye kısayolu (ör. ←/→). Tuş işlendiyse true dönmelidir. */
  handleKey?(key: string, sim: Simulation<TSnapshot, TCommand>): boolean
  /** Hazır senaryolar (butonlar için özet). Uygulamak için `applyScenario`. */
  scenarios?: readonly ScenarioInfo[]
  /** `reset`: runner'ın simülasyon + sanal saati sıfırlayan fonksiyonu. */
  applyScenario?(id: string, sim: Simulation<TSnapshot, TCommand>, reset: () => void): void
}

/**
 * Tipi silinmiş modül görünümü. Genel kod (AppShell, hook) modüle özgü tipleri bilmez.
 * TSnapshot→unknown (okuma, kovaryant) ve TCommand→never (yazma, kontravaryant) güvenlidir;
 * method sözdizimi sayesinde TypeScript drawer.draw ve renderSettings parametrelerini de kabul eder.
 */
export type AnyModuleView = ModuleView<unknown, never>

export function isReady(module: ModuleInfo): module is AnyModuleView {
  return 'createSimulation' in module
}
