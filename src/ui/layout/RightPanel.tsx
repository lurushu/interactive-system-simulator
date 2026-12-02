import type { ModuleRuntime } from '@/modules/useModuleRuntime'
import { ControlsPanel } from '../panels/ControlsPanel'
import { EventLogPanel } from '../panels/EventLogPanel'
import { MetricsPanel } from '../panels/MetricsPanel'
import { ScenarioButtons } from '../panels/ScenarioPanel'
import { Section } from '../primitives/Section'

export function RightPanel({ runtime }: { runtime: ModuleRuntime | null }) {
  if (!runtime) {
    return (
      <aside className="bg-slate-900 p-4 text-sm text-slate-500">
        Bu modül henüz hazır değil.
      </aside>
    )
  }

  const { view } = runtime

  return (
    <aside className="flex flex-col overflow-y-auto bg-slate-900">
      <Section title="Simülasyon">
        <ControlsPanel runtime={runtime} />
      </Section>
      {view.scenarios && view.applyScenario && (
        <Section title="Hazır Senaryolar">
          <ScenarioButtons
            // Modül değişince seçili senaryo durumu sıfırlansın.
            key={view.id}
            scenarios={view.scenarios}
            onApply={(id) => view.applyScenario!(id, runtime.sim, () => runtime.runner.reset())}
          />
        </Section>
      )}
      <Section title="Ayarlar">{runtime.view.renderSettings(runtime.sim)}</Section>
      <Section title="Canlı Metrikler">
        <MetricsPanel />
      </Section>
      <Section title="Olay Günlüğü">
        <EventLogPanel />
      </Section>
    </aside>
  )
}
