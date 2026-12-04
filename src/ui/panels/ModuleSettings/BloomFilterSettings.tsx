import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import type { BloomCommand, BloomSnapshot } from '@/core/modules/bloom-filter/types'
import { useT } from '../../hooks/useT'
import { Button } from '../../primitives/Button'
import { Slider } from '../../primitives/Slider'

type Sim = Simulation<BloomSnapshot, BloomCommand>
const BATCH = 20

export function BloomFilterSettings({ sim }: { sim: Sim }) {
  const t = useT()
  const [bits, setBits] = useState(() => sim.getSnapshot().bits.length)
  const [hashes, setHashes] = useState(() => sim.getSnapshot().hashes)
  const [insertRate, setInsertRate] = useState(() => sim.getSnapshot().insertRate)
  const [queryRate, setQueryRate] = useState(() => sim.getSnapshot().queryRate)

  return (
    <div className="flex flex-col gap-4">
      <Button onClick={() => sim.dispatch({ type: 'insertBatch', count: BATCH })}>{t('bloom.set.batch', { count: BATCH })}</Button>
      <Slider
        label={t('bloom.set.bits')}
        value={bits}
        min={16}
        max={512}
        step={16}
        valueText={String(bits)}
        onChange={(value) => {
          setBits(value)
          sim.dispatch({ type: 'setBits', value })
        }}
      />
      <Slider
        label={t('bloom.set.hashes')}
        value={hashes}
        min={1}
        max={10}
        valueText={String(hashes)}
        onChange={(value) => {
          setHashes(value)
          sim.dispatch({ type: 'setHashes', value })
        }}
      />
      <Slider
        label={t('bloom.set.insertRate')}
        value={insertRate}
        min={0}
        max={20}
        valueText={`${insertRate}/s`}
        onChange={(value) => {
          setInsertRate(value)
          sim.dispatch({ type: 'setInsertRate', value })
        }}
      />
      <Slider
        label={t('bloom.set.queryRate')}
        value={queryRate}
        min={0}
        max={40}
        valueText={`${queryRate}/s`}
        onChange={(value) => {
          setQueryRate(value)
          sim.dispatch({ type: 'setQueryRate', value })
        }}
      />
      <p className="text-xs text-slate-500">{t('bloom.set.resetNote')}</p>
      <p className="text-xs text-slate-500">{t('bloom.set.hint')}</p>
    </div>
  )
}
