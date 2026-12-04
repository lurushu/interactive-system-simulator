import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '@/core/modules/message-queue/config'
import { QueueSim } from '@/core/modules/message-queue/QueueSim'
import { fakeContext, testTheme, testT } from '../testUtils'
import { messageQueueDrawer } from './messageQueueDrawer'

const view = { width: 900, height: 500, theme: testTheme, t: testT }

describe('messageQueueDrawer', () => {
  it('yük, çökme ve rebalance sırasında hata vermeden çizer', () => {
    const sim = new QueueSim({ ...DEFAULT_CONFIG, consumers: 5, partitions: 3, producerRate: 80 })
    const { ctx, calls } = fakeContext()
    for (let i = 0; i < 900; i++) {
      if (i === 300) sim.dispatch({ type: 'crashConsumer', consumerId: 0 })
      sim.tick(1 / 60)
      messageQueueDrawer.draw(ctx, sim.getSnapshot(), view)
    }
    expect(calls).toContain('fillRect')
    expect(messageQueueDrawer.getBounds!(sim.getSnapshot(), view)?.height).toBeGreaterThan(0)
  })
})
