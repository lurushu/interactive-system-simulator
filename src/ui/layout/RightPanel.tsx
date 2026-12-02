import type { ModuleRuntime } from '@/modules/useModuleRuntime'
import { Button } from '../primitives/Button'
import { ComparePanel } from '../panels/ComparePanel'
import { ControlsPanel } from '../panels/ControlsPanel'
import { EventLogPanel } from '../panels/EventLogPanel'
import { MetricsPanel } from '../panels/MetricsPanel'
import { ScenarioButtons } from '../panels/ScenarioPanel'
import { Section } from '../primitives/Section'

interface RightPanelProps {
  runtime: ModuleRuntime | null
  compare: boolean
  onToggleCompare: () => void
}

export function RightPanel({ runtime, compare, onToggleCompare }: RightPanelProps) {
  if (!runtime) {
    return (
      <aside className="bg-slate-900 p-4 text-sm text-slate-500">
        Bu modül henüz hazır değil.
      </aside>
    )
  }

  const { view, simB } = runtime

  return (
    <aside className="flex flex-col overflow-y-auto bg-slate-900">
      <Section title="Simülasyon">
        <ControlsPanel runtime={runtime} />
      </Section>
      {view.compare && (
        <Section title="Karşılaştırma">
          <Button active={compare} aria-pressed={compare} onClick={onToggleCompare} className="w-full">
            {compare ? '✓ Karşılaştır: açık' : 'Karşılaştır (yan yana)'}
          </Button>
          <p className="mt-2 text-xs text-slate-500">
            Aynı trafik ve tek sanal saatle iki simülasyon çalışır; yalnızca seçilen algoritma farklıdır.
          </p>
        </Section>
      )}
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
      <Section title={simB ? 'Ayarlar (A + ortak trafik)' : 'Ayarlar'}>{view.renderSettings(runtime.sim)}</Section>
      {simB && view.compare && <Section title="B tarafı">{view.compare.renderSideSettings(simB)}</Section>}
      <Section title={simB ? 'Karşılaştırma Metrikleri' : 'Canlı Metrikler'}>
        {simB ? <ComparePanel runtime={runtime} /> : <MetricsPanel />}
      </Section>
      <Section title="Olay Günlüğü">
        <EventLogPanel />
      </Section>
    </aside>
  )
}
