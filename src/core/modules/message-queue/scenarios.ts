import type { Scenario } from '@/core/engine/scenarios'
import { m } from '@/i18n/messages'
import type { QueueCommand } from './types'

export const QUEUE_SCENARIOS: Scenario<QueueCommand>[] = [
  {
    id: 'balanced',
    label: m('scen.mq.balanced.label'),
    description: m('scen.mq.balanced.desc'),
    reset: true,
    commands: [
      { type: 'setPartitions', value: 4 },
      { type: 'setConsumers', value: 4 },
      { type: 'setProducerRate', value: 20 },
      { type: 'setConsumerRate', value: 8 },
      { type: 'setSkew', value: 0 },
    ],
  },
  {
    id: 'slow-consumers',
    label: m('scen.mq.slow-consumers.label'),
    description: m('scen.mq.slow-consumers.desc'),
    reset: true,
    commands: [
      { type: 'setPartitions', value: 4 },
      { type: 'setConsumers', value: 2 },
      { type: 'setProducerRate', value: 30 },
      { type: 'setConsumerRate', value: 8 },
      { type: 'setSkew', value: 0 },
    ],
  },
  {
    id: 'hot-key',
    label: m('scen.mq.hot-key.label'),
    description: m('scen.mq.hot-key.desc'),
    reset: true,
    commands: [
      { type: 'setPartitions', value: 4 },
      { type: 'setConsumers', value: 4 },
      { type: 'setProducerRate', value: 24 },
      { type: 'setConsumerRate', value: 8 },
      { type: 'setSkew', value: 0.7 },
    ],
  },
  {
    id: 'too-many-consumers',
    label: m('scen.mq.too-many-consumers.label'),
    description: m('scen.mq.too-many-consumers.desc'),
    reset: true,
    commands: [
      { type: 'setPartitions', value: 2 },
      { type: 'setConsumers', value: 5 },
      { type: 'setProducerRate', value: 20 },
      { type: 'setConsumerRate', value: 8 },
      { type: 'setSkew', value: 0 },
    ],
  },
]
