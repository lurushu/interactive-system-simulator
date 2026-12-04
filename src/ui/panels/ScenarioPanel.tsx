import { useState } from 'react'
import type { ScenarioInfo } from '@/core/engine/scenarios'
import { useT } from '../hooks/useT'
import { Button } from '../primitives/Button'

interface ScenarioButtonsProps {
  scenarios: readonly ScenarioInfo[]
  onApply: (id: string) => void
  /** Verilirse seçili senaryoyu dışarıdan yönetir (ör. adres çubuğundan gelen); verilmezse kendi durumunu tutar. */
  activeId?: string | null
}

/** Senaryo butonları; son seçilenin açıklaması altında görünür. */
export function ScenarioButtons({ scenarios, onApply, activeId: controlledId }: ScenarioButtonsProps) {
  const t = useT()
  const [ownId, setActiveId] = useState<string | null>(null)
  const activeId = controlledId !== undefined ? controlledId : ownId
  const active = scenarios.find((s) => s.id === activeId)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        {scenarios.map((s) => (
          <Button
            key={s.id}
            title={t(s.description)}
            active={s.id === activeId}
            onClick={() => {
              setActiveId(s.id)
              onApply(s.id)
            }}
          >
            {t(s.label)}
          </Button>
        ))}
      </div>
      {active && <p className="text-xs leading-relaxed text-slate-500">{t(active.description)}</p>}
    </div>
  )
}
