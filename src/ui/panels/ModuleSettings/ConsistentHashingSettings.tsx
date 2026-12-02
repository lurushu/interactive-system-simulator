import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import { MAX_SERVERS, MAX_VIRTUAL_NODES, MIN_SERVERS, MIN_VIRTUAL_NODES } from '@/core/modules/consistent-hashing/config'
import type { ConsistentHashingCommand, ConsistentHashingSnapshot } from '@/core/modules/consistent-hashing/types'
import { serverColor } from '@/renderer/drawers/consistentHashingDrawer'
import { usePolledState } from '../../hooks/usePolledState'
import { useT } from '../../hooks/useT'
import { Button } from '../../primitives/Button'
import { Slider } from '../../primitives/Slider'

type Sim = Simulation<ConsistentHashingSnapshot, ConsistentHashingCommand>

/** Sunucu ekle/sil ve sanal düğüm sayısı. Sunucu listesi simülasyonda değiştiği için periyodik okunur. */
export function ConsistentHashingSettings({ sim }: { sim: Sim }) {
  const t = useT()
  const [virtualNodes, setVirtualNodes] = useState(() => sim.getSnapshot().virtualNodes)
  const { serverKey } = usePolledState(
    () => ({ serverKey: sim.getSnapshot().servers.map((s) => `${s.id}:${s.label}:${s.colorIndex}`).join('|') }),
    150,
  )
  const servers = serverKey === '' ? [] : serverKey.split('|').map((part) => {
    const [id, label, colorIndex] = part.split(':')
    return { id, label, colorIndex: Number(colorIndex) }
  })

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-2 flex items-center justify-between text-sm text-slate-300">
          <span>{t('ch.set.servers')}</span>
          <Button
            className="px-2 py-1 text-xs"
            disabled={servers.length >= MAX_SERVERS}
            onClick={() => sim.dispatch({ type: 'addServer' })}
          >
            {t('ch.set.add')}
          </Button>
        </div>
        <ul className="flex flex-col gap-2">
          {servers.map((s) => (
            <li key={s.id} className="flex items-center gap-2">
              <span aria-hidden className="h-3 w-3 rounded-sm" style={{ background: serverColor(s.colorIndex) }} />
              <span className="flex-1 text-sm text-slate-300">{s.label}</span>
              <Button
                className="px-2 py-1 text-xs"
                disabled={servers.length <= MIN_SERVERS}
                aria-label={t('ch.set.removeAria', { server: s.label })}
                onClick={() => sim.dispatch({ type: 'removeServer', serverId: s.id })}
              >
                {t('common.delete')}
              </Button>
            </li>
          ))}
        </ul>
      </div>

      <Slider
        label={t('ch.set.vnodes')}
        value={virtualNodes}
        min={MIN_VIRTUAL_NODES}
        max={MAX_VIRTUAL_NODES}
        valueText={t('ch.set.vnodesValue', { count: virtualNodes })}
        onChange={(count) => {
          setVirtualNodes(count)
          sim.dispatch({ type: 'setVirtualNodes', count })
        }}
      />
      <p className="text-xs text-slate-500">
        {t('ch.set.vnodesNote')}
      </p>
    </div>
  )
}
