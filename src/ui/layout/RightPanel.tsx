import type { ModuleRuntime } from '@/modules/useModuleRuntime'
import { ControlsPanel } from '../panels/ControlsPanel'
import { MetricsPanel } from '../panels/MetricsPanel'
import { Section } from '../primitives/Section'

export function RightPanel({ runtime }: { runtime: ModuleRuntime | null }) {
  if (!runtime) {
    return (
      <aside className="bg-slate-900 p-4 text-sm text-slate-500">
        Bu modül henüz hazır değil.
      </aside>
    )
  }

  return (
    <aside className="flex flex-col overflow-y-auto bg-slate-900">
      <Section title="Simülasyon">
        <ControlsPanel runtime={runtime} />
      </Section>
      <Section title="Ayarlar">{runtime.view.renderSettings(runtime.sim)}</Section>
      <Section title="Canlı Metrikler">
        <MetricsPanel />
      </Section>
    </aside>
  )
}
