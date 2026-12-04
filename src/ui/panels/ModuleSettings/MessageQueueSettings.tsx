import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import type { QueueCommand, QueueSnapshot } from '@/core/modules/message-queue/types'
import { useT } from '../../hooks/useT'
import { usePolledState } from '../../hooks/usePolledState'
import { Button } from '../../primitives/Button'
import { Slider } from '../../primitives/Slider'

type Sim = Simulation<QueueSnapshot, QueueCommand>

export function MessageQueueSettings({ sim }: { sim: Sim }) {
  const t = useT()
  const [producer, setProducer] = useState(() => sim.getSnapshot().producerRate)
  const [consumerRate, setConsumerRate] = useState(() => sim.getSnapshot().consumerRate)
  const [skew, setSkew] = useState(() => Math.round(sim.getSnapshot().skew * 100))
  const [partitions, setPartitions] = useState(() => sim.getSnapshot().partitions.length)
  const [consumers, setConsumers] = useState(() => sim.getSnapshot().consumers.length)
  // Tüketici durumu reset/senaryo ile de değişebildiği için simülasyondan okunur.
  const status = usePolledState(() => Object.fromEntries(sim.getSnapshot().consumers.map((c) => [`c${c.id}`, c.state !== 'down'])))

  return (
    <div className="flex flex-col gap-4">
      <Slider label={t('mq.set.producerRate')} value={producer} min={0} max={100} valueText={`${producer} ${t('unit.rps')}`}
        onChange={(value) => { setProducer(value); sim.dispatch({ type: 'setProducerRate', value }) }} />
      <Slider label={t('mq.set.consumerRate')} value={consumerRate} min={1} max={40} valueText={`${consumerRate} ${t('unit.rps')}`}
        onChange={(value) => { setConsumerRate(value); sim.dispatch({ type: 'setConsumerRate', value }) }} />
      <Slider label={t('mq.set.skew')} value={skew} min={0} max={100} step={5} valueText={`${skew}%`}
        onChange={(value) => { setSkew(value); sim.dispatch({ type: 'setSkew', value: value / 100 }) }} />
      <Slider label={t('mq.set.partitions')} value={partitions} min={1} max={8} valueText={String(partitions)}
        onChange={(value) => { setPartitions(value); sim.dispatch({ type: 'setPartitions', value }) }} />
      <Slider label={t('mq.set.consumers')} value={consumers} min={1} max={8} valueText={String(consumers)}
        onChange={(value) => { setConsumers(value); sim.dispatch({ type: 'setConsumers', value }) }} />

      <div>
        <div className="mb-2 text-sm text-slate-300">{t('mq.set.consumerStatus')}</div>
        <ul className="flex flex-col gap-2">
          {Object.entries(status).map(([key, alive]) => {
            const consumerId = Number(key.slice(1))
            return (
              <li key={key} className="flex items-center gap-2">
                <span className="w-8 text-sm text-slate-300">C{consumerId + 1}</span>
                <Button active={alive} className="flex-1 px-2 py-1 text-xs"
                  onClick={() => sim.dispatch({ type: alive ? 'crashConsumer' : 'reviveConsumer', consumerId })}>
                  {alive ? t('mq.set.up') : t('mq.set.down')}
                </Button>
              </li>
            )
          })}
        </ul>
      </div>
      <p className="text-xs text-slate-500">{t('mq.set.resetNote')}</p>
      <p className="text-xs text-slate-500">{t('mq.set.hint')}</p>
    </div>
  )
}
