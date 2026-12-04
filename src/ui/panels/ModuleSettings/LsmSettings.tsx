import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import type { CompactionStrategy, LsmCommand, LsmSnapshot } from '@/core/modules/lsm-tree/types'
import { useT } from '../../hooks/useT'
import { Button } from '../../primitives/Button'
import { SegmentedControl } from '../../primitives/SegmentedControl'
import { Slider } from '../../primitives/Slider'

type Sim = Simulation<LsmSnapshot, LsmCommand>
const STRATEGIES: CompactionStrategy[] = ['leveled', 'tiered']

export function LsmSettings({ sim }: { sim: Sim }) {
  const t = useT()
  const [strategy, setStrategy] = useState(() => sim.getSnapshot().strategy)
  const [writeRate, setWriteRate] = useState(() => sim.getSnapshot().writeRate)
  const [readRate, setReadRate] = useState(() => sim.getSnapshot().readRate)
  const [compaction, setCompaction] = useState(() => sim.getSnapshot().compactionRate)
  const [memtable, setMemtable] = useState(() => sim.getSnapshot().memtable.capacity)
  const [bloom, setBloom] = useState(() => sim.getSnapshot().bloomFilters)

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-2 text-sm text-slate-300">{t('lsm.set.strategy')}</div>
        <SegmentedControl
          columns={2}
          options={STRATEGIES.map((value) => ({ value, label: t(`lsm.draw.strategy.${value}`) }))}
          value={strategy}
          onChange={(value) => { setStrategy(value); sim.dispatch({ type: 'setStrategy', strategy: value }) }}
        />
        <p className="mt-2 text-xs text-slate-500">{t(`lsm.hint.${strategy}`)}</p>
      </div>
      <Slider label={t('lsm.set.writeRate')} value={writeRate} min={0} max={150} valueText={`${writeRate}/s`}
        onChange={(value) => { setWriteRate(value); sim.dispatch({ type: 'setWriteRate', value }) }} />
      <Slider label={t('lsm.set.readRate')} value={readRate} min={0} max={100} valueText={`${readRate}/s`}
        onChange={(value) => { setReadRate(value); sim.dispatch({ type: 'setReadRate', value }) }} />
      <Slider label={t('lsm.set.compactionRate')} value={compaction} min={10} max={400} step={10} valueText={`${compaction}/s`}
        onChange={(value) => { setCompaction(value); sim.dispatch({ type: 'setCompactionRate', value }) }} />
      <Slider label={t('lsm.set.memtable')} value={memtable} min={5} max={60} step={5} valueText={String(memtable)}
        onChange={(value) => { setMemtable(value); sim.dispatch({ type: 'setMemtableSize', value }) }} />
      <Button active={bloom} onClick={() => { setBloom(!bloom); sim.dispatch({ type: 'setBloomFilters', enabled: !bloom }) }}>
        {t('lsm.set.bloom')}
      </Button>
      <p className="text-xs text-slate-500">{t('lsm.set.resetNote')}</p>
    </div>
  )
}
