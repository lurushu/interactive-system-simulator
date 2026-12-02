import type { Metric } from '@/core/engine/types'
import type { SimulationRunner } from './SimulationRunner'

export interface MetricsSource {
  getMetrics(): Metric[]
}

interface PublisherOptions {
  /** İki yayın arasındaki asgari gerçek süre (ms). Varsayılan 250 (≈4 Hz). */
  intervalMs?: number
  /** Gerçek zaman kaynağı (ms). Testlerde sahtesi verilir. */
  now?: () => number
}

/**
 * Metrikleri her karede değil, saniyede ~4 kez React tarafına (store) yollar;
 * böylece sağ panel 60 fps yeniden render olmaz. Sanal zaman geri giderse
 * (reset) beklemeden, `reset=true` ile hemen yayınlar. Aboneliği iptal eden fonksiyonu döner.
 */
export function startMetricsPublisher(
  runner: Pick<SimulationRunner, 'clock' | 'onFrame'>,
  source: MetricsSource,
  publish: (metrics: Metric[], reset: boolean) => void,
  options: PublisherOptions = {},
): () => void {
  const intervalMs = options.intervalMs ?? 250
  const now = options.now ?? (() => performance.now())
  let lastPublish = -Infinity
  let lastSimTime = 0

  return runner.onFrame(() => {
    const simTime = runner.clock.time
    const reset = simTime < lastSimTime
    lastSimTime = simTime

    const t = now()
    if (!reset && t - lastPublish < intervalMs) return
    lastPublish = t
    publish(source.getMetrics(), reset)
  })
}
