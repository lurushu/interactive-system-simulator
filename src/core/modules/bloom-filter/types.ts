export interface BloomConfig {
  /** Bit dizisinin uzunluğu (m). */
  bits: number
  /** Hash fonksiyonu sayısı (k). */
  hashes: number
  /** Saniyedeki ekleme sayısı (Poisson). */
  insertRate: number
  /** Saniyedeki sorgu sayısı (Poisson). */
  queryRate: number
  /** Sorguların kaçı eklenmiş (gerçek üye) elemanlara yöneliktir, 0..1. */
  memberQueryShare: number
  seed: number
}

export type BloomCommand =
  | { type: 'setBits'; value: number }
  | { type: 'setHashes'; value: number }
  | { type: 'setInsertRate'; value: number }
  | { type: 'setQueryRate'; value: number }
  /** Hemen `count` eleman ekler. */
  | { type: 'insertBatch'; count: number }

export type BloomOutcome =
  | 'inserted'
  /** Üye olmayan eleman: en az bir bit 0, kesin yok. */
  | 'negative'
  /** Gerçek üye: "belki var" doğru. */
  | 'true-positive'
  /** Üye değil ama tüm bitler 1: yanlış pozitif. */
  | 'false-positive'

export interface BloomFlash {
  id: number
  outcome: BloomOutcome
  /** Bu işlemin baktığı/ayarladığı bit indeksleri (k adet). */
  indices: number[]
  /** Kalan gösterim süresi oranı, 1 → 0. */
  life: number
}

export interface BloomSnapshot {
  time: number
  bits: boolean[]
  hashes: number
  insertRate: number
  queryRate: number
  inserted: number
  setBits: number
  fillRatio: number
  /** Kuramsal yanlış pozitif oranı (1 - e^(-kn/m))^k. */
  theoreticalFpRate: number
  /** Ölçülen oran: yanlış pozitif / üye olmayan sorgular. 0 sorguda 0. */
  observedFpRate: number
  /** Verilen m ve n için ideal k (m/n · ln2), n=0 ise null. */
  optimalHashes: number | null
  queries: { total: number; negative: number; truePositive: number; falsePositive: number }
  flashes: BloomFlash[]
}
