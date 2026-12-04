import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import type { CircuitBreakerCommand, CircuitBreakerSnapshot } from '@/core/modules/circuit-breaker/types'
import { useT } from '../../hooks/useT'
import { Slider } from '../../primitives/Slider'

type Sim = Simulation<CircuitBreakerSnapshot, CircuitBreakerCommand>

export function CircuitBreakerSettings({ sim }: { sim: Sim }) {
  const t = useT()
  const [rps, setRps] = useState(() => sim.getSnapshot().rps)
  const [failure, setFailure] = useState(() => Math.round(sim.getSnapshot().failureRate * 100))
  const [threshold, setThreshold] = useState(() => Math.round(sim.getSnapshot().threshold * 100))
  const [cooldown, setCooldown] = useState(() => sim.getSnapshot().cooldown)
  const [probes, setProbes] = useState(() => sim.getSnapshot().probes)

  return (
    <div className="flex flex-col gap-4">
      <Slider
        label={t('cb.set.traffic')}
        value={rps}
        min={1}
        max={60}
        valueText={`${rps} ${t('unit.rps')}`}
        onChange={(value) => {
          setRps(value)
          sim.dispatch({ type: 'setRps', value })
        }}
      />
      <Slider
        label={t('cb.set.failureRate')}
        value={failure}
        min={0}
        max={100}
        step={5}
        valueText={`${failure}%`}
        onChange={(value) => {
          setFailure(value)
          sim.dispatch({ type: 'setFailureRate', value: value / 100 })
        }}
      />
      <Slider
        label={t('cb.set.threshold')}
        value={threshold}
        min={10}
        max={100}
        step={5}
        valueText={`${threshold}%`}
        onChange={(value) => {
          setThreshold(value)
          sim.dispatch({ type: 'setThreshold', value: value / 100 })
        }}
      />
      <Slider
        label={t('cb.set.cooldown')}
        value={cooldown}
        min={1}
        max={20}
        valueText={t('cb.set.seconds', { value: cooldown })}
        onChange={(value) => {
          setCooldown(value)
          sim.dispatch({ type: 'setCooldown', value })
        }}
      />
      <Slider
        label={t('cb.set.probes')}
        value={probes}
        min={1}
        max={10}
        valueText={String(probes)}
        onChange={(value) => {
          setProbes(value)
          sim.dispatch({ type: 'setProbes', value })
        }}
      />
      <p className="text-xs text-slate-500">{t('cb.set.hint')}</p>
    </div>
  )
}
