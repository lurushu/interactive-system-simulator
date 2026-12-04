import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import type { QuorumCommand, QuorumMode, QuorumSnapshot, Side } from '@/core/modules/quorum/types'
import { useT } from '../../hooks/useT'
import { usePolledState } from '../../hooks/usePolledState'
import { Button } from '../../primitives/Button'
import { SegmentedControl } from '../../primitives/SegmentedControl'
import { Slider } from '../../primitives/Slider'

type Sim = Simulation<QuorumSnapshot, QuorumCommand>
const SIDES: Side[] = ['A', 'B']

export function QuorumSettings({ sim }: { sim: Sim }) {
  const t = useT()
  const [mode, setMode] = useState<QuorumMode>(() => sim.getSnapshot().mode)
  const [w, setW] = useState(() => sim.getSnapshot().writeQuorum)
  const [r, setR] = useState(() => sim.getSnapshot().readQuorum)
  const [writeRate, setWriteRate] = useState(() => sim.getSnapshot().writeRate)
  const [readRate, setReadRate] = useState(() => sim.getSnapshot().readRate)
  const [writerSide, setWriterSide] = useState<Side>(() => sim.getSnapshot().writerSide)
  const [readerSide, setReaderSide] = useState<Side>(() => sim.getSnapshot().readerSide)
  const live = usePolledState(() => {
    const s = sim.getSnapshot()
    return { partitioned: s.partitioned, ...Object.fromEntries(s.nodes.map((n) => [`n${n.id}`, n.alive])) } as Record<string, boolean>
  })
  const { partitioned, ...nodeStatus } = live

  return (
    <div className="flex flex-col gap-4">
      <Button active={partitioned} onClick={() => sim.dispatch({ type: 'setPartition', active: !partitioned })}>
        {partitioned ? t('quorum.set.heal') : t('quorum.set.partition')}
      </Button>

      <div>
        <div className="mb-2 text-sm text-slate-300">{t('quorum.set.mode')}</div>
        <SegmentedControl
          columns={2}
          options={[{ value: 'cp' as QuorumMode, label: t('quorum.set.modeCp') }, { value: 'ap' as QuorumMode, label: t('quorum.set.modeAp') }]}
          value={mode}
          onChange={(value) => { setMode(value); sim.dispatch({ type: 'setMode', mode: value }) }}
        />
        <p className="mt-2 text-xs text-slate-500">{t(`quorum.hint.${mode}`)}</p>
      </div>

      <Slider label={t('quorum.set.w')} value={w} min={1} max={5} valueText={String(w)}
        onChange={(value) => { setW(value); sim.dispatch({ type: 'setWriteQuorum', value }) }} />
      <Slider label={t('quorum.set.r')} value={r} min={1} max={5} valueText={String(r)}
        onChange={(value) => { setR(value); sim.dispatch({ type: 'setReadQuorum', value }) }} />
      <Slider label={t('quorum.set.writeRate')} value={writeRate} min={0} max={20} valueText={`${writeRate}/s`}
        onChange={(value) => { setWriteRate(value); sim.dispatch({ type: 'setWriteRate', value }) }} />
      <Slider label={t('quorum.set.readRate')} value={readRate} min={0} max={30} valueText={`${readRate}/s`}
        onChange={(value) => { setReadRate(value); sim.dispatch({ type: 'setReadRate', value }) }} />

      <div>
        <div className="mb-2 text-sm text-slate-300">{t('quorum.set.writerSide')}</div>
        <SegmentedControl columns={2} options={SIDES.map((value) => ({ value, label: value }))} value={writerSide}
          onChange={(value) => { setWriterSide(value); sim.dispatch({ type: 'setWriterSide', side: value }) }} />
      </div>
      <div>
        <div className="mb-2 text-sm text-slate-300">{t('quorum.set.readerSide')}</div>
        <SegmentedControl columns={2} options={SIDES.map((value) => ({ value, label: value }))} value={readerSide}
          onChange={(value) => { setReaderSide(value); sim.dispatch({ type: 'setReaderSide', side: value }) }} />
      </div>

      <div>
        <div className="mb-2 text-sm text-slate-300">{t('quorum.set.nodes')}</div>
        <ul className="flex flex-col gap-2">
          {Object.entries(nodeStatus).map(([key, alive]) => {
            const nodeId = Number(key.slice(1))
            return (
              <li key={key} className="flex items-center gap-2">
                <span className="w-8 text-sm text-slate-300">N{nodeId + 1}</span>
                <Button active={alive} className="flex-1 px-2 py-1 text-xs"
                  onClick={() => sim.dispatch({ type: alive ? 'crashNode' : 'reviveNode', nodeId })}>
                  {alive ? t('quorum.set.up') : t('quorum.set.down')}
                </Button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
