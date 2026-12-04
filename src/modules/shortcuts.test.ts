import { describe, expect, it } from 'vitest'
import { SimulationRunner } from '@/runtime/SimulationRunner'
import { handleShortcut } from './shortcuts'
import { btreeView } from './btree'
import { loadBalancerView } from './loadBalancer'
import type { AnyModuleView } from './types'
import type { ModuleRuntime } from './useModuleRuntime'

function runtimeFor(view: AnyModuleView): ModuleRuntime {
  const sim = view.createSimulation()
  return { view, sim, simB: null, runner: new SimulationRunner(sim), recorder: null, drawer: view.drawer }
}

describe('handleShortcut', () => {
  it('boşluk duraklatır ve devam ettirir', () => {
    const rt = runtimeFor(loadBalancerView)
    expect(handleShortcut(' ', rt)).toBe(true)
    expect(rt.runner.paused).toBe(true)
    handleShortcut(' ', rt)
    expect(rt.runner.paused).toBe(false)
  })

  it('+ ve - hızı değiştirir', () => {
    const rt = runtimeFor(loadBalancerView)
    handleShortcut('+', rt)
    expect(rt.runner.speed).toBe(2)
    handleShortcut('-', rt)
    handleShortcut('-', rt)
    expect(rt.runner.speed).toBe(0.5)
  })

  it('. tek adım atar ve duraklatır', () => {
    const rt = runtimeFor(loadBalancerView)
    expect(handleShortcut('.', rt)).toBe(true)
    expect(rt.runner.paused).toBe(true)
    expect(rt.sim.getSnapshot()).toMatchObject({ time: expect.any(Number) })
    expect((rt.sim.getSnapshot() as { time: number }).time).toBeGreaterThan(0.2)
  })

  it('R simülasyonu sıfırlar', () => {
    const rt = runtimeFor(loadBalancerView)
    rt.sim.tick(1)
    handleShortcut('r', rt)
    expect(rt.sim.getSnapshot()).toMatchObject({ time: 0 })
  })

  it('tanınmayan tuşu işlemez (false)', () => {
    expect(handleShortcut('x', runtimeFor(loadBalancerView))).toBe(false)
  })

  it('B-Tree: ←/→ adım atar, diğer modüllerde işlenmez', () => {
    const bt = runtimeFor(btreeView)
    bt.sim.dispatch({ type: 'insert', key: 25 } as never)
    expect(handleShortcut('ArrowRight', bt)).toBe(true)
    expect(bt.sim.getSnapshot()).toMatchObject({ frameIndex: 1 })
    expect(handleShortcut('ArrowLeft', bt)).toBe(true)
    expect(bt.sim.getSnapshot()).toMatchObject({ frameIndex: 0 })
    expect(handleShortcut('ArrowRight', runtimeFor(loadBalancerView))).toBe(false)
  })
})
