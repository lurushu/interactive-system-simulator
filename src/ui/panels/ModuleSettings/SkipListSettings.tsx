import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import type { SkipListCommand, SkipListSnapshot } from '@/core/modules/skip-list/types'
import { useT } from '../../hooks/useT'
import { Button } from '../../primitives/Button'
import { Slider } from '../../primitives/Slider'

type Sim = Simulation<SkipListSnapshot, SkipListCommand>
const RANDOM_COUNT = 10

export function SkipListSettings({ sim }: { sim: Sim }) {
  const t = useT()
  const [key, setKey] = useState('')
  const [p, setP] = useState(() => Math.round(sim.getSnapshot().promoteProbability * 100))
  const [insertRate, setInsertRate] = useState(() => sim.getSnapshot().insertRate)
  const [searchRate, setSearchRate] = useState(() => sim.getSnapshot().searchRate)
  const parsed = Number(key)
  const valid = key.trim() !== '' && Number.isInteger(parsed) && parsed >= 1 && parsed <= 999

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="mb-2 block text-sm text-slate-300" htmlFor="skip-key">{t('skip.set.key')}</label>
        <input
          id="skip-key"
          inputMode="numeric"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && valid) sim.dispatch({ type: 'insert', key: parsed }) }}
          aria-invalid={key !== '' && !valid}
          className="w-full rounded-lg bg-slate-900 px-3 py-1.5 text-sm text-slate-100 ring-1 ring-inset ring-white/10 focus:outline-none focus:ring-sky-400/50"
        />
        <p className="mt-1.5 text-xs text-slate-500">{t('skip.set.keyRange')}</p>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          <Button disabled={!valid} onClick={() => sim.dispatch({ type: 'insert', key: parsed })}>{t('skip.set.insert')}</Button>
          <Button disabled={!valid} onClick={() => sim.dispatch({ type: 'delete', key: parsed })}>{t('skip.set.delete')}</Button>
          <Button disabled={!valid} onClick={() => sim.dispatch({ type: 'search', key: parsed })}>{t('skip.set.search')}</Button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <Button onClick={() => sim.dispatch({ type: 'insertRandom', count: RANDOM_COUNT })}>{t('skip.set.random', { count: RANDOM_COUNT })}</Button>
        <Button onClick={() => sim.dispatch({ type: 'clear' })}>{t('skip.set.clear')}</Button>
      </div>
      <Slider label={t('skip.set.p')} value={p} min={10} max={90} step={5} valueText={(p / 100).toFixed(2)}
        onChange={(value) => { setP(value); sim.dispatch({ type: 'setPromoteProbability', value: value / 100 }) }} />
      <Slider label={t('skip.set.insertRate')} value={insertRate} min={0} max={5} step={0.5} valueText={`${insertRate}/s`}
        onChange={(value) => { setInsertRate(value); sim.dispatch({ type: 'setInsertRate', value }) }} />
      <Slider label={t('skip.set.searchRate')} value={searchRate} min={0} max={5} step={0.5} valueText={`${searchRate}/s`}
        onChange={(value) => { setSearchRate(value); sim.dispatch({ type: 'setSearchRate', value }) }} />
      <p className="text-xs text-slate-500">{t('skip.set.hint')}</p>
    </div>
  )
}
