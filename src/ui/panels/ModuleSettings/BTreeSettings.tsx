import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import { MAX_KEY, MAX_ORDER, MIN_KEY, MIN_ORDER } from '@/core/modules/btree/config'
import type { BTreeCommand, BTreeSnapshot } from '@/core/modules/btree/types'
import { usePolledState } from '../../hooks/usePolledState'
import { useT } from '../../hooks/useT'
import { Button } from '../../primitives/Button'
import { SegmentedControl } from '../../primitives/SegmentedControl'
import { Slider } from '../../primitives/Slider'

const RANDOM_COUNT = 5
const ORDER_OPTIONS = Array.from({ length: MAX_ORDER - MIN_ORDER + 1 }, (_, i) => ({
  value: MIN_ORDER + i,
  label: `m=${MIN_ORDER + i}`,
}))

type Sim = Simulation<BTreeSnapshot, BTreeCommand>

/** Oynatma durumu kendiliğinden değiştiği için (otomatik oynatma biter) periyodik okunur. */
function readPlayback(sim: Sim) {
  const s = sim.getSnapshot()
  return {
    playing: s.playing,
    autoPlay: s.autoPlay,
    order: s.order,
    frameIndex: s.frameIndex,
    frameCount: s.frameCount,
    message: s.message,
  }
}

export function BTreeSettings({ sim }: { sim: Sim }) {
  const t = useT()
  const [input, setInput] = useState('25')
  const ui = usePolledState(() => readPlayback(sim))

  const key = input.trim() === '' ? NaN : Number(input)
  const validKey = Number.isInteger(key) && key >= MIN_KEY && key <= MAX_KEY
  const last = ui.frameCount - 1
  const hasTrace = ui.frameCount > 0

  const run = (type: 'insert' | 'delete' | 'search') => {
    if (validKey) sim.dispatch({ type, key })
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-2 text-sm text-slate-300">{t('bt.set.key', { min: MIN_KEY, max: MAX_KEY })}</div>
        <input
          type="number"
          min={MIN_KEY}
          max={MAX_KEY}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && run('insert')}
          aria-label={t('bt.set.keyAria')}
          className="mb-2 w-full rounded-lg bg-slate-900 px-3 py-1.5 text-sm tabular-nums text-slate-100 ring-1 ring-inset ring-white/10 outline-none focus:ring-sky-400/60"
        />
        <div className="flex gap-2">
          <Button className="flex-1" disabled={!validKey} onClick={() => run('insert')}>{t('bt.op.insert')}</Button>
          <Button className="flex-1" disabled={!validKey} onClick={() => run('delete')}>{t('bt.op.delete')}</Button>
          <Button className="flex-1" disabled={!validKey} onClick={() => run('search')}>{t('bt.op.search')}</Button>
        </div>
        <div className="mt-2 flex gap-2">
          <Button className="flex-1 text-xs" onClick={() => sim.dispatch({ type: 'insertRandom', count: RANDOM_COUNT })}>
            {t('bt.set.randomAdd', { count: RANDOM_COUNT })}
          </Button>
          <Button className="text-xs" onClick={() => sim.dispatch({ type: 'clear' })}>{t('bt.set.clear')}</Button>
        </div>
      </div>

      <div>
        <div className="mb-2 text-sm text-slate-300">{t('bt.set.playback')}</div>
        <div className="flex gap-2">
          <Button disabled={!hasTrace} aria-label={t('bt.set.rewind')} onClick={() => sim.dispatch({ type: 'seek', index: 0 })}>⏮</Button>
          <Button disabled={!hasTrace || ui.frameIndex === 0} aria-label={t('bt.set.prev')} onClick={() => sim.dispatch({ type: 'stepBack' })}>◀</Button>
          <Button
            className="flex-1"
            active={ui.playing}
            disabled={!hasTrace}
            onClick={() => sim.dispatch({ type: 'setPlaying', playing: !ui.playing })}
          >
            {ui.playing ? t('ctrl.pause') : t('bt.set.play')}
          </Button>
          <Button disabled={!hasTrace || ui.frameIndex >= last} aria-label={t('bt.set.next')} onClick={() => sim.dispatch({ type: 'stepForward' })}>▶|</Button>
          <Button disabled={!hasTrace} aria-label={t('bt.set.end')} onClick={() => sim.dispatch({ type: 'seek', index: last })}>⏭</Button>
        </div>
        {ui.frameCount > 1 && (
          <div className="mt-3">
            <Slider
              label={t('bt.set.step')}
              value={ui.frameIndex}
              min={0}
              max={last}
              valueText={`${ui.frameIndex + 1} / ${ui.frameCount}`}
              onChange={(index) => sim.dispatch({ type: 'seek', index })}
            />
          </div>
        )}
        <p className="mt-3 min-h-10 rounded-md bg-slate-950/60 p-2 text-xs text-slate-300">{t(ui.message)}</p>
        <Button
          className="mt-2 w-full text-xs"
          active={ui.autoPlay}
          onClick={() => sim.dispatch({ type: 'setAutoPlay', autoPlay: !ui.autoPlay })}
        >
          {t('bt.set.autoPlay', { state: ui.autoPlay ? t('common.on') : t('common.off') })}
        </Button>
      </div>

      <div>
        <div className="mb-2 text-sm text-slate-300">{t('bt.set.order')}</div>
        <SegmentedControl
          options={ORDER_OPTIONS}
          value={ui.order}
          onChange={(order) => sim.dispatch({ type: 'setOrder', order })}
        />
        <p className="mt-2 text-xs text-slate-500">{t('bt.set.orderNote')}</p>
      </div>
    </div>
  )
}
