import { IpHash } from './IpHash'
import { LeastConnections } from './LeastConnections'
import { RoundRobin } from './RoundRobin'
import type { Strategy, StrategyId } from './Strategy'
import { WeightedRoundRobin } from './WeightedRoundRobin'

export * from './Strategy'

/** Her çağrıda taze (durumu sıfır) bir strateji örneği üretir. */
export function createStrategy(id: StrategyId): Strategy {
  switch (id) {
    case 'round-robin':
      return new RoundRobin()
    case 'least-connections':
      return new LeastConnections()
    case 'ip-hash':
      return new IpHash()
    case 'weighted-round-robin':
      return new WeightedRoundRobin()
  }
}
