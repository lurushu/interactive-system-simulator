import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import { MAX_CAPACITY, MAX_SKEW, MIN_CAPACITY } from '@/core/modules/cache/config'
import { POLICY_IDS, POLICY_LABELS } from '@/core/modules/cache/policies'
import type { CacheCommand, CacheSnapshot } from '@/core/modules/cache/types'
import { useT } from '../../hooks/useT'
import { Button } from '../../primitives/Button'
import { SegmentedControl } from '../../primitives/SegmentedControl'
import { Slider } from '../../primitives/Slider'

const SCAN_COUNT = 30
const MAX_RPS_SLIDER = 100

const POLICY_OPTIONS = POLICY_IDS.map((id) => ({ value: id, label: POLICY_LABELS[id] }))

type Sim = Simulation<CacheSnapshot, CacheCommand>

export function CacheSettings({ sim }: { sim: Sim }) {
  const t = useT()
  const [rps, setRps] = useState(() => sim.getSnapshot().rps)
  const [policy, setPolicy] = useState(() => sim.getSnapshot().policy)
  const [capacity, setCapacity] = useState(() => sim.getSnapshot().capacity)
  const [skew, setSkew] = useState(() => sim.getSnapshot().skew)

  return (
    <div className="flex flex-col gap-4">
      <Slider
        label={t('common.requestRate')}
        value={rps}
        min={0}
        max={MAX_RPS_SLIDER}
        valueText={`${rps} ${t('unit.rps')}`}
        onChange={(value) => {
          setRps(value)
          sim.dispatch({ type: 'setRps', value })
        }}
      />

      <div>
        <div className="mb-2 text-sm text-slate-300">{t('cache.set.policy')}</div>
        <SegmentedControl
          options={POLICY_OPTIONS}
          value={policy}
          onChange={(value) => {
            setPolicy(value)
            sim.dispatch({ type: 'setPolicy', policy: value })
          }}
        />
        <p className="mt-2 text-xs text-slate-500">{t(`cache.hint.${policy}`)} {t('cache.set.policyNote')}</p>
      </div>

      <Slider
        label={t('cache.set.capacity')}
        value={capacity}
        min={MIN_CAPACITY}
        max={MAX_CAPACITY}
        valueText={t('cache.set.capacityValue', { slots: capacity })}
        onChange={(value) => {
          setCapacity(value)
          sim.dispatch({ type: 'setCapacity', value })
        }}
      />
      <Slider
        label={t('cache.set.skew')}
        value={skew}
        min={0}
        max={MAX_SKEW}
        step={0.1}
        valueText={skew === 0 ? t('cache.set.skewFlat') : skew.toFixed(1)}
        onChange={(value) => {
          setSkew(value)
          sim.dispatch({ type: 'setSkew', value })
        }}
      />
      <p className="-mt-2 text-xs text-slate-500">{t('cache.set.skewNote')}</p>

      <Button onClick={() => sim.dispatch({ type: 'sendScan', count: SCAN_COUNT })}>
        {t('cache.set.scan', { count: SCAN_COUNT })}
      </Button>
    </div>
  )
}
