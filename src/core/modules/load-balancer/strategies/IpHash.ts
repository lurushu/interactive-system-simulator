import { STRATEGY_LABELS, type Candidate, type RequestInfo, type Strategy, type StrategyId } from './Strategy'

/** Aynı istemci hep aynı sunucuya gider (sağlıklı sunucu kümesi değişmedikçe). */
export class IpHash implements Strategy {
  readonly id: StrategyId = 'ip-hash'
  readonly label = STRATEGY_LABELS['ip-hash']

  select(candidates: readonly Candidate[], request: RequestInfo): Candidate | null {
    if (candidates.length === 0) return null
    // Knuth çarpımsal hash'i: ardışık istemci numaralarını dağıtır.
    const hash = Math.imul(request.clientKey, 0x9e3779b1) >>> 0
    return candidates[hash % candidates.length]
  }
}
