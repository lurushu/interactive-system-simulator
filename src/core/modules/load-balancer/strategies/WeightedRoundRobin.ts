import { STRATEGY_LABELS, type Candidate, type Strategy, type StrategyId } from './Strategy'

/**
 * Pürüzsüz ağırlıklı round robin (nginx algoritması).
 * Her turda herkesin skoru kendi ağırlığı kadar artar, en yüksek skorlu seçilir
 * ve seçilenin skorundan toplam ağırlık düşülür. Ağırlıklı sunucular art arda
 * değil, aralara dağılarak seçilir.
 */
export class WeightedRoundRobin implements Strategy {
  readonly id: StrategyId = 'weighted-round-robin'
  readonly label = STRATEGY_LABELS['weighted-round-robin']
  private readonly scores = new Map<string, number>()

  select(candidates: readonly Candidate[]): Candidate | null {
    if (candidates.length === 0) return null

    let total = 0
    let best: Candidate | null = null
    let bestScore = -Infinity
    for (const c of candidates) {
      const score = (this.scores.get(c.id) ?? 0) + c.weight
      this.scores.set(c.id, score)
      total += c.weight
      if (score > bestScore) {
        best = c
        bestScore = score
      }
    }
    // candidates boş olmadığından best null olamaz.
    this.scores.set(best!.id, bestScore - total)
    return best
  }
}
