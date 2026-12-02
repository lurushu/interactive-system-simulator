import { DEFAULT_CONFIG } from '@/core/modules/load-balancer/config'
import { LoadBalancerSim } from '@/core/modules/load-balancer/LoadBalancerSim'
import type { LoadBalancerCommand, LoadBalancerSnapshot } from '@/core/modules/load-balancer/types'
import { LOAD_BALANCER_SCENARIOS } from '@/core/modules/load-balancer/scenarios'
import { loadBalancerDrawer } from '@/renderer/drawers/loadBalancerDrawer'
import { LoadBalancerSettings } from '@/ui/panels/ModuleSettings/LoadBalancerSettings'
import type { ModuleView } from './types'
import { scenarioSupport } from './scenarioSupport'

export const loadBalancerView: ModuleView<LoadBalancerSnapshot, LoadBalancerCommand> = {
  id: 'load-balancer',
  label: 'Load Balancer',
  description: 'İstekleri sunuculara dağıtma stratejilerini karşılaştırın.',
  createSimulation: () => new LoadBalancerSim(DEFAULT_CONFIG),
  drawer: loadBalancerDrawer,
  renderSettings: (sim) => <LoadBalancerSettings sim={sim} />,
  ...scenarioSupport<LoadBalancerSnapshot, LoadBalancerCommand>(LOAD_BALANCER_SCENARIOS),
}
