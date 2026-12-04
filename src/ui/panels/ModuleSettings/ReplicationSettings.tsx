import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import type { ReplicationCommand, ReplicationMode, ReplicationSnapshot } from '@/core/modules/replication/types'
import { useT } from '../../hooks/useT'
import { usePolledState } from '../../hooks/usePolledState'
import { Button } from '../../primitives/Button'
import { SegmentedControl } from '../../primitives/SegmentedControl'
import { Slider } from '../../primitives/Slider'

type Sim = Simulation<ReplicationSnapshot, ReplicationCommand>
const MODES: ReplicationMode[] = ['async', 'semi-sync', 'sync']

export function ReplicationSettings({ sim }: { sim: Sim }) {
  const t = useT()
  const [mode, setMode] = useState(() => sim.getSnapshot().mode)
  const [writeRate, setWriteRate] = useState(() => sim.getSnapshot().writeRate)
  const [readRate, setReadRate] = useState(() => sim.getSnapshot().readRate)
  const [delay, setDelay] = useState(() => Math.round(sim.getSnapshot().replicationDelay * 1000))
  const [readReplicas, setReadReplicas] = useState(() => sim.getSnapshot().readFromReplicas)
  const status = usePolledState(() => Object.fromEntries(sim.getSnapshot().nodes.map((n) => [`n${n.id}`, n.alive])))

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-2 text-sm text-slate-300">{t('repl.set.mode')}</div>
        <SegmentedControl
          columns={3}
          options={MODES.map((value) => ({ value, label: t(`repl.mode.${value}`) }))}
          value={mode}
          onChange={(value) => { setMode(value); sim.dispatch({ type: 'setMode', mode: value }) }}
        />
        <p className="mt-2 text-xs text-slate-500">{t(`repl.hint.${mode}`)}</p>
      </div>
      <Slider label={t('repl.set.writeRate')} value={writeRate} min={0} max={40} valueText={`${writeRate}/s`}
        onChange={(value) => { setWriteRate(value); sim.dispatch({ type: 'setWriteRate', value }) }} />
      <Slider label={t('repl.set.readRate')} value={readRate} min={0} max={60} valueText={`${readRate}/s`}
        onChange={(value) => { setReadRate(value); sim.dispatch({ type: 'setReadRate', value }) }} />
      <Slider label={t('repl.set.delay')} value={delay} min={100} max={3000} step={100} valueText={`${delay} ${t('unit.ms')}`}
        onChange={(value) => { setDelay(value); sim.dispatch({ type: 'setReplicationDelay', value: value / 1000 }) }} />
      <Button active={readReplicas} onClick={() => { setReadReplicas(!readReplicas); sim.dispatch({ type: 'setReadFromReplicas', value: !readReplicas }) }}>
        {t('repl.set.readReplicas')}
      </Button>

      <Button onClick={() => sim.dispatch({ type: 'crashPrimary' })}>{t('repl.set.crashPrimary')}</Button>
      <div>
        <div className="mb-2 text-sm text-slate-300">{t('repl.set.nodes')}</div>
        <ul className="flex flex-col gap-2">
          {Object.entries(status).map(([key, alive]) => {
            const nodeId = Number(key.slice(1))
            return (
              <li key={key} className="flex items-center gap-2">
                <span className="w-8 text-sm text-slate-300">N{nodeId + 1}</span>
                <Button active={alive} className="flex-1 px-2 py-1 text-xs"
                  onClick={() => sim.dispatch({ type: alive ? 'crashNode' : 'reviveNode', nodeId })}>
                  {alive ? t('repl.set.up') : t('repl.set.down')}
                </Button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
