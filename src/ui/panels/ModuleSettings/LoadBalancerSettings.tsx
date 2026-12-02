import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import { STRATEGY_IDS, STRATEGY_LABELS } from '@/core/modules/load-balancer/strategies'
import type { LoadBalancerCommand, LoadBalancerSnapshot } from '@/core/modules/load-balancer/types'
import { useT } from '../../hooks/useT'
import { Button } from '../../primitives/Button'
import { SegmentedControl } from '../../primitives/SegmentedControl'
import { Slider } from '../../primitives/Slider'

const MAX_RPS_SLIDER = 120
const MAX_WEIGHT = 9

const STRATEGY_OPTIONS = STRATEGY_IDS.map((id) => ({ value: id, label: STRATEGY_LABELS[id] }))

type Sim = Simulation<LoadBalancerSnapshot, LoadBalancerCommand>

interface ServerRow {
  id: string
  label: string
  healthy: boolean
  weight: number
}

/**
 * Ayarlar simülasyona komutla gider. Reset ayarları koruduğundan, yerel durum
 * simülasyonla tutarlı kalır; başlangıç değerleri açılışta snapshot'tan okunur.
 */
/** Yalnızca strateji seçici: karşılaştırma modunda her tarafın kendine özgü tek ayarı. */
export function LoadBalancerStrategyPicker({ sim }: { sim: Sim }) {
  const t = useT()
  const [strategy, setStrategy] = useState(() => sim.getSnapshot().strategy)
  return (
    <div>
      <SegmentedControl
        columns={2}
        options={STRATEGY_OPTIONS}
        value={strategy}
        onChange={(value) => {
          setStrategy(value)
          sim.dispatch({ type: 'setStrategy', strategy: value })
        }}
      />
      <p className="mt-2 text-xs text-slate-500">{t(`lb.hint.${strategy}`)}</p>
    </div>
  )
}

export function LoadBalancerSettings({ sim }: { sim: Sim }) {
  const t = useT()
  const [rps, setRps] = useState(() => sim.getSnapshot().rps)
  const [strategy, setStrategy] = useState(() => sim.getSnapshot().strategy)
  const [servers, setServers] = useState<ServerRow[]>(() =>
    sim.getSnapshot().servers.map(({ id, label, healthy, weight }) => ({ id, label, healthy, weight })),
  )

  const updateServer = (id: string, patch: Partial<ServerRow>) =>
    setServers((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)))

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
        <div className="mb-2 text-sm text-slate-300">{t('lb.set.strategy')}</div>
        <SegmentedControl
          columns={2}
          options={STRATEGY_OPTIONS}
          value={strategy}
          onChange={(value) => {
            setStrategy(value)
            sim.dispatch({ type: 'setStrategy', strategy: value })
          }}
        />
        <p className="mt-2 text-xs text-slate-500">{t(`lb.hint.${strategy}`)}</p>
      </div>

      <div>
        <div className="mb-2 text-sm text-slate-300">{t('lb.set.servers')}</div>
        <ul className="flex flex-col gap-2">
          {servers.map((s) => (
            <li key={s.id} className="flex items-center gap-2">
              <span className="w-8 text-sm text-slate-300">{s.label}</span>
              <Button
                active={s.healthy}
                className="flex-1 px-2 py-1 text-xs"
                onClick={() => {
                  updateServer(s.id, { healthy: !s.healthy })
                  sim.dispatch({ type: 'setServerHealthy', serverId: s.id, healthy: !s.healthy })
                }}
              >
                {s.healthy ? t('lb.set.open') : t('lb.set.closed')}
              </Button>
              <Button
                className="px-2 py-1 text-xs"
                disabled={s.weight <= 1}
                aria-label={t('lb.set.weightDown', { server: s.label })}
                onClick={() => changeWeight(s, s.weight - 1)}
              >
                −
              </Button>
              <span className="w-8 text-center text-xs tabular-nums text-slate-400">w{s.weight}</span>
              <Button
                className="px-2 py-1 text-xs"
                disabled={s.weight >= MAX_WEIGHT}
                aria-label={t('lb.set.weightUp', { server: s.label })}
                onClick={() => changeWeight(s, s.weight + 1)}
              >
                +
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )

  function changeWeight(s: ServerRow, weight: number) {
    updateServer(s.id, { weight })
    sim.dispatch({ type: 'setServerWeight', serverId: s.id, weight })
  }
}
