import { STRATEGY_LABELS, type Candidate, type Strategy, type StrategyId } from './Strategy'

/** En az yüklü sunucuyu seçer. Eşitlikte listedeki ilk sunucu kazanır. */
export class LeastConnections implements Strategy {
  readonly id: StrategyId = 'least-connections'
  readonly label = STRATEGY_LABELS['least-connections']

  select(candidates: readonly Candidate[]): Candidate | null {
    let best: Candidate | null = null
    for (const c of candidates) {
      if (best === null || c.load < best.load) best = c
    }
    return best
  }
}
