import { describe, expect, it } from 'vitest'
import { FrameStats } from './FrameStats'

describe('FrameStats', () => {
  it('sabit aralıkta FPS değerine yakınsar', () => {
    const s = new FrameStats()
    for (let i = 0; i < 200; i++) s.record(i * (1000 / 60), 1)
    expect(s.fps).toBeCloseTo(60, 0)
    expect(s.renderMs).toBeCloseTo(1, 1)
  })

  it('ilk kare FPS üretmez, ikinci kare üretir', () => {
    const s = new FrameStats()
    s.record(0, 2)
    expect(s.fps).toBe(0)
    s.record(20, 2)
    expect(s.fps).toBeCloseTo(50)
  })

  it('yavaşlamayı yansıtır', () => {
    const s = new FrameStats()
    for (let i = 0; i < 100; i++) s.record(i * 16.7, 1)
    for (let i = 100; i < 300; i++) s.record(100 * 16.7 + (i - 99) * 50, 1)
    expect(s.fps).toBeLessThan(25)
  })
})
