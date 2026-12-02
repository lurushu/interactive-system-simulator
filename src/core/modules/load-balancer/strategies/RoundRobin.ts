import { STRATEGY_LABELS, type Candidate, type Strategy, type StrategyId } from './Strategy'

/** Sunucuları sırayla gezer. Ağırlık ve yükü yok sayar. */
export class RoundRobin implements Strategy {
  readonly id: StrategyId = 'round-robin'
  readonly label = STRATEGY_LABELS['round-robin']
  private counter = 0

  select(candidates: readonly Candidate[]): Candidate | null {
    if (candidates.length === 0) return null
    return candidates[this.counter++ % candidates.length]
  }
}
