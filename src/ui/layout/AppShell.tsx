import { useEffect, useRef, useState } from 'react'
import { MODULES } from '@/modules/registry'
import { buildHash, parseHash, readUrlState } from '@/state/urlState'
import { isReady } from '@/modules/types'
import { useModuleRuntime } from '@/modules/useModuleRuntime'
import { useLang } from '../hooks/useLang'
import { useT } from '../hooks/useT'
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts'
import { RightPanel } from './RightPanel'
import { Sidebar } from './Sidebar'
import { SideBadge } from './SideBadge'
import { StageCanvas } from './StageCanvas'

/**
 * Geniş ekran (lg+): sol menü | sahne | sağ panel.
 * Dar ekran: üstte sekme çubuğu, ortada sahne, altta kaydırılabilir panel.
 */
export function AppShell() {
  // Başlangıç durumu adres çubuğundaki bağlantıdan gelir (paylaşılabilir link).
  const [initial] = useState(readUrlState)
  const [activeId, setActiveId] = useState(() => MODULES.find((m) => m.id === initial.module)?.id ?? MODULES[0].id)
  const active = MODULES.find((m) => m.id === activeId) ?? MODULES[0]
  const [compareRequested, setCompareRequested] = useState(initial.compare)
  const [scenarioId, setScenarioId] = useState<string | null>(initial.scenario)
  /** Bağlantıdan gelen senaryo, simülasyon hazır olunca bir kez uygulanır. */
  const pendingScenario = useRef<string | null>(initial.scenario)
  /** Ayar paneli kaydırıcıları yerel durum tutar; senaryo değerleri değiştirince panel yeniden kurulsun diye artar. */
  const [settingsEpoch, setSettingsEpoch] = useState(0)
  /** Bağlantı elle değişince (aynı modülde bile) bekleyen senaryonun yeniden uygulanmasını tetikler. */
  const [urlNonce, setUrlNonce] = useState(0)
  const ready = isReady(active) ? active : null
  // Karşılaştırma yalnızca destekleyen modüllerde (Load Balancer, Rate Limiter) açılır.
  const compare = compareRequested && !!ready?.compare
  const runtime = useModuleRuntime(ready, compare)
  useKeyboardShortcuts(runtime)

  useEffect(() => {
    const id = pendingScenario.current
    if (!id || !runtime?.view.applyScenario) return
    pendingScenario.current = null
    if (runtime.view.scenarios?.some((s) => s.id === id)) {
      runtime.view.applyScenario(id, runtime.sim, () => runtime.runner.reset())
      setSettingsEpoch((n) => n + 1)
    } else {
      setScenarioId(null)
    }
  }, [runtime, urlNonce])

  // Adres çubuğundaki bağlantı elle değiştirilirse (ör. başka bir link yapıştırılırsa) arayüz onu izler.
  useEffect(() => {
    const onHashChange = () => {
      const next = parseHash(window.location.hash)
      const id = MODULES.find((m) => m.id === next.module)?.id
      if (!id) return
      setActiveId(id)
      setCompareRequested(next.compare)
      setScenarioId(next.scenario)
      pendingScenario.current = next.scenario
      setUrlNonce((n) => n + 1)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  // Durum değişince adres çubuğunu günceller (geçmişe yeni kayıt eklemeden).
  useEffect(() => {
    const hash = buildHash({ module: active.id, scenario: scenarioId, compare })
    history.replaceState(null, '', `${window.location.pathname}${window.location.search}${hash}`)
  }, [active.id, scenarioId, compare])

  const selectModule = (id: string) => {
    pendingScenario.current = null
    setScenarioId(null)
    setActiveId(id)
  }
  const t = useT()
  const lang = useLang()
  // Ekran okuyucular ve tarayıcı için sayfa dili ve sekme başlığı seçili dili izler.
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = t('app.title')
  }, [lang, t])

  return (
    <div className="grid h-screen grid-cols-1 grid-rows-[auto_minmax(0,1fr)_minmax(0,42vh)] bg-slate-950 text-slate-200 lg:grid-cols-[14.5rem_1fr_21rem] lg:grid-rows-1">
      <Sidebar modules={MODULES} activeId={activeId} onSelect={selectModule} />
      <main className="relative min-h-0 min-w-0 border-y border-white/5 lg:border-x lg:border-y-0">
        {runtime?.simB ? (
          <div className="grid h-full grid-rows-2">
            <div className="relative min-h-0 border-b border-white/5">
              <StageCanvas runtime={runtime} sim={runtime.sim} />
              <SideBadge side="A" view={runtime.view} sim={runtime.sim} />
            </div>
            <div className="relative min-h-0">
              <StageCanvas runtime={runtime} sim={runtime.simB} />
              <SideBadge side="B" view={runtime.view} sim={runtime.simB} />
            </div>
          </div>
        ) : (
          <StageCanvas runtime={runtime} />
        )}
        {!runtime && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
            <p className="text-slate-300">{t('app.soon', { label: active.label })}</p>
            <p className="max-w-sm text-sm text-slate-500">{t(active.description)}</p>
          </div>
        )}
      </main>
      <RightPanel
        key={`${active.id}-${compare}`}
        runtime={runtime}
        compare={compare}
        onToggleCompare={() => setCompareRequested((v) => !v)}
        scenarioId={scenarioId}
        settingsEpoch={settingsEpoch}
        onSetupImported={() => {
          setScenarioId(null)
          setSettingsEpoch((n) => n + 1)
        }}
        onScenarioApplied={(id) => {
          setScenarioId(id)
          setSettingsEpoch((n) => n + 1)
        }}
      />
    </div>
  )
}
