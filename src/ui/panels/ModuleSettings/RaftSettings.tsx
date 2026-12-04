import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import type { RaftCommand, RaftSnapshot } from '@/core/modules/raft/types'
import { useT } from '../../hooks/useT'
import { usePolledState } from '../../hooks/usePolledState'
import { Button } from '../../primitives/Button'
import { Slider } from '../../primitives/Slider'

type Sim = Simulation<RaftSnapshot, RaftCommand>

export function RaftSettings({ sim }: { sim: Sim }) {
  const t = useT()
  const [latency, setLatency] = useState(() => Math.round(sim.getSnapshot().latency * 1000))
  const [loss, setLoss] = useState(() => Math.round(sim.getSnapshot().packetLoss * 100))
  // Düğümler kendiliğinden de çökebildiği için (Lideri çökert) durum simülasyondan okunur.
  const nodes = usePolledState(() => {
    const s = sim.getSnapshot()
    return Object.fromEntries(s.nodes.map((n) => [`n${n.id}`, n.alive]))
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Button onClick={() => sim.dispatch({ type: 'crashLeader' })}>{t('raft.set.crashLeader')}</Button>
        <Button onClick={() => sim.dispatch({ type: 'clientRequest' })}>{t('raft.set.request')}</Button>
      </div>

      <div>
        <div className="mb-2 text-sm text-slate-300">{t('raft.set.nodes')}</div>
        <ul className="flex flex-col gap-2">
          {Object.entries(nodes).map(([key, alive]) => {
            const nodeId = Number(key.slice(1))
            return (
              <li key={key} className="flex items-center gap-2">
                <span className="w-8 text-sm text-slate-300">N{nodeId + 1}</span>
                <Button
                  active={alive}
                  className="flex-1 px-2 py-1 text-xs"
                  onClick={() => sim.dispatch({ type: alive ? 'crash' : 'revive', nodeId })}
                >
                  {alive ? t('raft.set.up') : t('raft.set.down')}
                </Button>
              </li>
            )
          })}
        </ul>
      </div>

      <Slider
        label={t('raft.set.latency')}
        value={latency}
        min={100}
        max={1000}
        step={50}
        valueText={`${latency} ${t('unit.ms')}`}
        onChange={(value) => {
          setLatency(value)
          sim.dispatch({ type: 'setLatency', value: value / 1000 })
        }}
      />
      <Slider
        label={t('raft.set.loss')}
        value={loss}
        min={0}
        max={80}
        step={5}
        valueText={`${loss}%`}
        onChange={(value) => {
          setLoss(value)
          sim.dispatch({ type: 'setPacketLoss', value: value / 100 })
        }}
      />
      <p className="text-xs text-slate-500">{t('raft.set.hint')}</p>
    </div>
  )
}
