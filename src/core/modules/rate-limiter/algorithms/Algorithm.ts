import type { Msg } from '@/i18n/messages'
export const ALGORITHM_IDS = ['token-bucket', 'leaky-bucket', 'fixed-window', 'sliding-window'] as const
export type AlgorithmId = (typeof ALGORITHM_IDS)[number]

/** Arayüzde gösterilen adlar (tek kaynak). */
export const ALGORITHM_LABELS: Record<AlgorithmId, string> = {
  'token-bucket': 'Token Bucket',
  'leaky-bucket': 'Leaky Bucket',
  'fixed-window': 'Fixed Window',
  'sliding-window': 'Sliding Window',
}

/** allowed: hemen geçti. queued: kuyruğa alındı, sonra `advance` ile serbest kalır. rejected: reddedildi (429). */
export type Decision = 'allowed' | 'queued' | 'rejected'

/** Sınırlayıcının iç durumunun çizilebilir özeti. */
export interface LimiterState {
  level: number
  capacity: number
  /** Gösterge etiketi: "Jeton", "Kuyruk", "İstek". */
  label: Msg
  /** available: dolu = iyi (jeton). used: dolu = kota bitiyor (kuyruk, pencere). */
  meaning: 'available' | 'used'
  /** Pencere tabanlı algoritmalarda mevcut pencerenin ilerlemesi (0..1); diğerlerinde null. */
  windowProgress: number | null
}

export interface LimiterParams {
  /** Uzun vadede izin verilen ortalama hız (istek/sn). */
  rate: number
  /** Ani yük kapasitesi: jeton sayısı, kuyruk uzunluğu ya da pencere başına istek sayısı. */
  burst: number
}

/**
 * Tüm algoritmalar aynı `rate` ve `burst` ile kurulur, böylece karşılaştırma adil olur.
 * Zaman hep dışarıdan (`now`, sanal saniye) verilir.
 */
export interface RateLimiter {
  readonly id: AlgorithmId
  readonly label: string
  /** Yeni gelen isteği değerlendirir. */
  offer(now: number): Decision
  /** Zamanı ilerletir; kuyruktan bu sırada serbest kalan istek sayısını döner. */
  advance(now: number): number
  getState(now: number): LimiterState
}
