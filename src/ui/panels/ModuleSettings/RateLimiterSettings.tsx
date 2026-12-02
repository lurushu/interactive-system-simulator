import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import { ALGORITHM_IDS, ALGORITHM_LABELS, type AlgorithmId } from '@/core/modules/rate-limiter/algorithms'
import type { RateLimiterCommand, RateLimiterSnapshot } from '@/core/modules/rate-limiter/types'
import { Button } from '../../primitives/Button'
import { SegmentedControl } from '../../primitives/SegmentedControl'
import { Slider } from '../../primitives/Slider'

const BURST_BUTTON_COUNT = 30

const ALGORITHM_HINTS: Record<AlgorithmId, string> = {
  'token-bucket': 'Jeton birikir; ani yükü kapasite kadar geçirir, sonra hıza iner.',
  'leaky-bucket': 'Fazla istekler kuyrukta bekler; çıkış hızı hep sabittir.',
  'fixed-window': 'Pencere başına kota. Pencere sınırında 2× yük geçebilir: sınıra yakın ani yük gönderin.',
  'sliding-window': 'Kayan pencere: Fixed Window\'daki sınır açığı yoktur.',
}

const ALGORITHM_OPTIONS = ALGORITHM_IDS.map((id) => ({ value: id, label: ALGORITHM_LABELS[id] }))

type Sim = Simulation<RateLimiterSnapshot, RateLimiterCommand>

/**
 * Ayarlar simülasyona komutla gider. Reset ayarları koruduğundan yerel durum
 * simülasyonla tutarlı kalır; başlangıç değerleri açılışta snapshot'tan okunur.
 */
/** Yalnızca algoritma seçici: karşılaştırma modunda her tarafın kendine özgü tek ayarı. */
export function RateLimiterAlgorithmPicker({ sim }: { sim: Sim }) {
  const [algorithm, setAlgorithm] = useState(() => sim.getSnapshot().algorithm)
  return (
    <div>
      <SegmentedControl
        options={ALGORITHM_OPTIONS}
        value={algorithm}
        onChange={(value) => {
          setAlgorithm(value)
          sim.dispatch({ type: 'setAlgorithm', algorithm: value })
        }}
      />
      <p className="mt-2 text-xs text-slate-500">{ALGORITHM_HINTS[algorithm]}</p>
    </div>
  )
}

export function RateLimiterSettings({ sim }: { sim: Sim }) {
  const [rps, setRps] = useState(() => sim.getSnapshot().rps)
  const [algorithm, setAlgorithm] = useState(() => sim.getSnapshot().algorithm)
  const [rate, setRate] = useState(() => sim.getSnapshot().rate)
  const [burst, setBurst] = useState(() => sim.getSnapshot().burst)

  return (
    <div className="flex flex-col gap-4">
      <Slider
        label="Gelen trafik"
        value={rps}
        min={0}
        max={100}
        valueText={`${rps} istek/sn`}
        onChange={(value) => {
          setRps(value)
          sim.dispatch({ type: 'setRps', value })
        }}
      />
      <Button onClick={() => sim.dispatch({ type: 'sendBurst', count: BURST_BUTTON_COUNT })}>
        ⚡ Ani yük gönder ({BURST_BUTTON_COUNT} istek)
      </Button>

      <div>
        <div className="mb-2 text-sm text-slate-300">Algoritma</div>
        <SegmentedControl
          options={ALGORITHM_OPTIONS}
          value={algorithm}
          onChange={(value) => {
            setAlgorithm(value)
            sim.dispatch({ type: 'setAlgorithm', algorithm: value })
          }}
        />
        <p className="mt-2 text-xs text-slate-500">{ALGORITHM_HINTS[algorithm]}</p>
      </div>

      <Slider
        label="İzin verilen hız"
        value={rate}
        min={1}
        max={50}
        valueText={`${rate} istek/sn`}
        onChange={(value) => {
          setRate(value)
          sim.dispatch({ type: 'setRate', value })
        }}
      />
      <Slider
        label="Burst kapasitesi"
        value={burst}
        min={1}
        max={60}
        valueText={`${burst} istek`}
        onChange={(value) => {
          setBurst(value)
          sim.dispatch({ type: 'setBurst', value })
        }}
      />
      <p className="text-xs text-slate-500">Hız veya burst değişince sınırlayıcının durumu sıfırlanır.</p>
    </div>
  )
}
