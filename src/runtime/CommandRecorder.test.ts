import { describe, expect, it } from 'vitest'
import type { Simulation } from '@/core/engine/Simulation'
import { CommandRecorder, MAX_RECORDED_COMMANDS } from './CommandRecorder'

type Cmd = { type: 'setRate'; value: number } | { type: 'setServer'; id: string; value: number } | { type: 'crash'; id: string }

function fakeSim(onDispatch: (c: Cmd) => void = () => {}): Simulation<number, Cmd> {
  return {
    tick: () => {},
    reset: () => {},
    getSnapshot: () => 1,
    getMetrics: () => [],
    dispatch: onDispatch,
    onEvent: () => () => {},
  }
}

describe('CommandRecorder', () => {
  it('komutları sırayla kaydeder ve simülasyona iletir', () => {
    const seen: Cmd[] = []
    const rec = new CommandRecorder(fakeSim((c) => seen.push(c)))
    rec.dispatch({ type: 'setRate', value: 5 })
    rec.dispatch({ type: 'crash', id: 'S1' })
    expect(seen).toHaveLength(2)
    expect(rec.commands).toEqual([{ type: 'setRate', value: 5 }, { type: 'crash', id: 'S1' }])
  })

  it('kaydırıcı sürüklemesi (ardışık aynı ayar) tek komuta iner', () => {
    const rec = new CommandRecorder(fakeSim())
    for (let v = 1; v <= 20; v++) rec.dispatch({ type: 'setRate', value: v })
    expect(rec.commands).toEqual([{ type: 'setRate', value: 20 }])
  })

  it('farklı hedefli ayarlar birleştirilmez', () => {
    const rec = new CommandRecorder(fakeSim())
    rec.dispatch({ type: 'setServer', id: 'S1', value: 1 })
    rec.dispatch({ type: 'setServer', id: 'S2', value: 1 })
    expect(rec.commands).toHaveLength(2)
  })

  it('araya başka komut girerse birleştirme olmaz', () => {
    const rec = new CommandRecorder(fakeSim())
    rec.dispatch({ type: 'setRate', value: 1 })
    rec.dispatch({ type: 'crash', id: 'S1' })
    rec.dispatch({ type: 'setRate', value: 2 })
    expect(rec.commands).toHaveLength(3)
  })

  it('simülasyon geçersiz komutta fırlatırsa kaydedilmez', () => {
    const rec = new CommandRecorder(fakeSim(() => { throw new RangeError('x') }))
    expect(() => rec.dispatch({ type: 'setRate', value: -1 })).toThrow(RangeError)
    expect(rec.commands).toEqual([])
  })

  it('reset kaydı silmez', () => {
    const rec = new CommandRecorder(fakeSim())
    rec.dispatch({ type: 'crash', id: 'S1' })
    rec.reset()
    expect(rec.commands).toHaveLength(1)
  })

  it('kayıt taşarsa null döner (eksik kurulum dışa aktarılmaz)', () => {
    const rec = new CommandRecorder(fakeSim())
    for (let i = 0; i <= MAX_RECORDED_COMMANDS; i++) rec.dispatch({ type: 'crash', id: `S${i}` })
    expect(rec.commands).toBeNull()
  })
})
