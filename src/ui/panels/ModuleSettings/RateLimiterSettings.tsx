import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import { ALGORITHM_IDS, ALGORITHM_LABELS } from '@/core/modules/rate-limiter/algorithms'
import type { RateLimiterCommand, RateLimiterSnapshot } from '@/core/modules/rate-limiter/types'
import { useT } from '../../hooks/useT'
import { Button } from '../../primitives/Button'
import { SegmentedControl } from '../../primitives/SegmentedControl'
import { Slider } from '../../primitives/Slider'

const BURST_BUTTON_COUNT = 30

const ALGORITHM_OPTIONS = ALGORITHM_IDS.map((id) => ({ value: id, label: ALGORITHM_LABELS[id] }))

type Sim = Simulation<RateLimiterSnapshot, RateLimiterCommand>

/**
 * Ayarlar simülasyona komutla gider. Reset ayarları koruduğundan yerel durum
 * simülasyonla tutarlı kalır; başlangıç değerleri açılışta snapshot'tan okunur.
 */
/** Yalnızca algoritma seçici: karşılaştırma modunda her tarafın kendine özgü tek ayarı. */
export function RateLimiterAlgorithmPicker({ sim }: { sim: Sim }) {
  const t = useT()
  const [algorithm, setAlgorithm] = useState(() => sim.getSnapshot().algorithm)
  return (
    <div>
      <SegmentedControl
        columns={2}
        options={ALGORITHM_OPTIONS}
        value={algorithm}
        onChange={(value) => {
          setAlgorithm(value)
          sim.dispatch({ type: 'setAlgorithm', algorithm: value })
        }}
      />
      <p className="mt-2 text-xs text-slate-500">{t(`rl.hint.${algorithm}`)}</p>
    </div>
  )
}

export function RateLimiterSettings({ sim }: { sim: Sim }) {
  const t = useT()
  const [rps, setRps] = useState(() => sim.getSnapshot().rps)
  const [algorithm, setAlgorithm] = useState(() => sim.getSnapshot().algorithm)
  const [rate, setRate] = useState(() => sim.getSnapshot().rate)
  const [burst, setBurst] = useState(() => sim.getSnapshot().burst)

  return (
    <div className="flex flex-col gap-4">
      <Slider
        label={t('rl.set.traffic')}
        value={rps}
        min={0}
        max={100}
        valueText={`${rps} ${t('unit.rps')}`}
        onChange={(value) => {
          setRps(value)
          sim.dispatch({ type: 'setRps', value })
        }}
      />
      <Button onClick={() => sim.dispatch({ type: 'sendBurst', count: BURST_BUTTON_COUNT })}>
        {t('rl.set.sendBurst', { count: BURST_BUTTON_COUNT })}
      </Button>

      <div>
        <div className="mb-2 text-sm text-slate-300">{t('rl.set.algorithm')}</div>
        <SegmentedControl
          columns={2}
          options={ALGORITHM_OPTIONS}
          value={algorithm}
          onChange={(value) => {
            setAlgorithm(value)
            sim.dispatch({ type: 'setAlgorithm', algorithm: value })
          }}
        />
        <p className="mt-2 text-xs text-slate-500">{t(`rl.hint.${algorithm}`)}</p>
      </div>

      <Slider
        label={t('rl.set.rate')}
        value={rate}
        min={1}
        max={50}
        valueText={`${rate} ${t('unit.rps')}`}
        onChange={(value) => {
          setRate(value)
          sim.dispatch({ type: 'setRate', value })
        }}
      />
      <Slider
        label={t('rl.set.burst')}
        value={burst}
        min={1}
        max={60}
        valueText={t('rl.set.burstValue', { burst })}
        onChange={(value) => {
          setBurst(value)
          sim.dispatch({ type: 'setBurst', value })
        }}
      />
      <p className="text-xs text-slate-500">{t('rl.set.resetNote')}</p>
    </div>
  )
}
