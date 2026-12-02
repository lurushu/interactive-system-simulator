import { useState } from 'react'
import type { ScenarioInfo } from '@/core/engine/scenarios'
import { Button } from '../primitives/Button'

interface ScenarioButtonsProps {
  scenarios: readonly ScenarioInfo[]
  onApply: (id: string) => void
}

/** Senaryo butonları; son seçilenin açıklaması altında görünür. */
export function ScenarioButtons({ scenarios, onApply }: ScenarioButtonsProps) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const active = scenarios.find((s) => s.id === activeId)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {scenarios.map((s) => (
          <Button
            key={s.id}
            title={s.description}
            active={s.id === activeId}
            onClick={() => {
              setActiveId(s.id)
              onApply(s.id)
            }}
          >
            {s.label}
          </Button>
        ))}
      </div>
      {active && <p className="text-xs leading-snug text-slate-400">{active.description}</p>}
    </div>
  )
}
