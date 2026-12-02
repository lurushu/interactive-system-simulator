import type { ModuleRuntime } from '@/modules/useModuleRuntime'
import { SPEEDS } from '@/runtime/speeds'
import { usePolledState } from '../hooks/usePolledState'
import { Button } from '../primitives/Button'
import { SegmentedControl } from '../primitives/SegmentedControl'

const SPEED_OPTIONS = SPEEDS.map((value) => ({ value, label: `${value}×` }))

/** Oynat/duraklat, hız ve sıfırlama. Klavye kısayolları da durumu değiştirdiği için runner'dan periyodik okunur. */
export function ControlsPanel({ runtime }: { runtime: ModuleRuntime }) {
  const { runner } = runtime
  const { paused, speed } = usePolledState(() => ({ paused: runner.paused, speed: runner.speed }), 80)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Button onClick={() => runner.setPaused(!runner.paused)} active={paused} className="flex-1">
          {paused ? '▶ Devam' : '⏸ Duraklat'}
        </Button>
        <Button onClick={() => runner.reset()}>↺ Sıfırla</Button>
      </div>
      <SegmentedControl options={SPEED_OPTIONS} value={speed} onChange={(value) => runner.setSpeed(value)} />
    </div>
  )
}
