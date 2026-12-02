export const STRATEGY_IDS = [
  'round-robin',
  'least-connections',
  'ip-hash',
  'weighted-round-robin',
] as const

export type StrategyId = (typeof STRATEGY_IDS)[number]

/** Load balancer'ın seçim yaparken gördüğü, yalnızca sağlıklı bir sunucu. */
export interface Candidate {
  readonly id: string
  readonly weight: number
  /** Şu an işlenen + kuyrukta bekleyen + yolda olan istek sayısı. */
  readonly load: number
}

export interface RequestInfo {
  /** İstemciyi tanımlayan sayı (IP adresi yerine). */
  readonly clientKey: number
}

export interface Strategy {
  readonly id: StrategyId
  /** Arayüzde gösterilen ad. */
  readonly label: string
  /** Aday yoksa null. Adaylar yalnızca sağlıklı sunuculardır. */
  select(candidates: readonly Candidate[], request: RequestInfo): Candidate | null
}

/** Arayüzde gösterilen adlar (tek kaynak). */
export const STRATEGY_LABELS: Record<StrategyId, string> = {
  'round-robin': 'Round Robin',
  'least-connections': 'Least Connections',
  'ip-hash': 'IP Hash',
  'weighted-round-robin': 'Weighted RR',
}
