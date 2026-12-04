import { Fragment } from 'react'
import type { ModuleRuntime } from '@/modules/useModuleRuntime'
import { useT } from '../hooks/useT'
import { Button } from '../primitives/Button'
import { ComparePanel } from '../panels/ComparePanel'
import { ControlsPanel } from '../panels/ControlsPanel'
import { EventLogPanel } from '../panels/EventLogPanel'
import { MetricsPanel } from '../panels/MetricsPanel'
import { ScenarioButtons } from '../panels/ScenarioPanel'
import { Section } from '../primitives/Section'
import { ShareButton } from '../panels/ShareButton'
import { ExplainPanel } from '../panels/ExplainPanel'
import { SetupFileControls } from '../panels/SetupFileControls'

interface RightPanelProps {
  runtime: ModuleRuntime | null
  compare: boolean
  onToggleCompare: () => void
  scenarioId: string | null
  /** Her senaryo uygulandığında artar: kaydırıcıların yerel durumunu yeniden okutmak için. */
  settingsEpoch: number
  onScenarioApplied: (id: string) => void
  /** Kurulum dosyası içe aktarıldı: ayar paneli yeniden okunmalı, senaryo seçimi artık geçerli değil. */
  onSetupImported: () => void
}

export function RightPanel({ runtime, compare, onToggleCompare, scenarioId, settingsEpoch, onScenarioApplied, onSetupImported }: RightPanelProps) {
  const t = useT()
  if (!runtime) {
    return (
      <aside className="bg-slate-950 p-5 text-sm text-slate-500">
        {t('panel.notReady')}
      </aside>
    )
  }

  const { view, simB } = runtime

  return (
    <aside className="flex flex-col overflow-y-auto bg-slate-950">
      <Section title={t('panel.simulation')}>
        <ControlsPanel runtime={runtime} />
      </Section>
      {view.compare && (
        <Section title={t('panel.compare')}>
          <Button active={compare} aria-pressed={compare} onClick={onToggleCompare} className="w-full">
            {compare ? t('panel.compareOn') : t('panel.compareOff')}
          </Button>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-500">{t('panel.compareNote')}</p>
        </Section>
      )}
      {view.scenarios && view.applyScenario && (
        <Section title={t('panel.scenarios')}>
          <ScenarioButtons
            // Modül değişince seçili senaryo durumu sıfırlansın.
            key={view.id}
            scenarios={view.scenarios}
            activeId={scenarioId}
            onApply={(id) => {
              view.applyScenario!(id, runtime.sim, () => runtime.runner.reset())
              onScenarioApplied(id)
            }}
          />
        </Section>
      )}
      <Section title={t('panel.about')}>
        <ExplainPanel moduleId={view.id} />
      </Section>
      <Section title={t('panel.share')}>
        <ShareButton />
      </Section>
      <Section title={t('panel.setup')}>
        <SetupFileControls runtime={runtime} onImported={onSetupImported} />
      </Section>
      <Section title={simB ? t('panel.settingsShared') : t('panel.settings')}>
        <Fragment key={settingsEpoch}>{view.renderSettings(runtime.sim)}</Fragment>
      </Section>
      {simB && view.compare && (
        <Section title={t('panel.sideB')}>
          <Fragment key={settingsEpoch}>{view.compare.renderSideSettings(simB)}</Fragment>
        </Section>
      )}
      <Section title={simB ? t('panel.compareMetrics') : t('panel.metrics')}>
        {simB ? <ComparePanel runtime={runtime} /> : <MetricsPanel />}
      </Section>
      <Section title={t('panel.log')}>
        <EventLogPanel />
      </Section>
    </aside>
  )
}
