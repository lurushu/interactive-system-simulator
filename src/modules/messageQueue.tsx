import { m } from '@/i18n/messages'
import { DEFAULT_CONFIG } from '@/core/modules/message-queue/config'
import { QueueSim } from '@/core/modules/message-queue/QueueSim'
import { QUEUE_SCENARIOS } from '@/core/modules/message-queue/scenarios'
import type { QueueCommand, QueueSnapshot } from '@/core/modules/message-queue/types'
import { messageQueueDrawer } from '@/renderer/drawers/messageQueueDrawer'
import { MessageQueueSettings } from '@/ui/panels/ModuleSettings/MessageQueueSettings'
import type { ModuleView } from './types'
import { scenarioSupport } from './scenarioSupport'

export const messageQueueView: ModuleView<QueueSnapshot, QueueCommand> = {
  id: 'message-queue',
  label: 'Message Queue',
  description: m('mq.description'),
  createSimulation: () => new QueueSim(DEFAULT_CONFIG),
  drawer: messageQueueDrawer,
  renderSettings: (sim) => <MessageQueueSettings sim={sim} />,
  ...scenarioSupport<QueueSnapshot, QueueCommand>(QUEUE_SCENARIOS),
}
