export type BreakerState = 'closed' | 'open' | 'half-open'

export interface CircuitBreakerConfig {
  /** Gelen trafik: saniyedeki ortalama istek sayısı (Poisson). */
  rps: number
  /** Backend'in başarısızlık olasılığı, 0..1. */
  failureRate: number
  /** Devreyi açan hata oranı eşiği, 0..1 (pencere dolunca değerlendirilir). */
  threshold: number
  /** Devre açıkken yarı-açığa geçmeden önce beklenen süre (sn). */
  cooldown: number
  /** Yarı-açık durumda denenecek istek sayısı; hepsi başarılıysa devre kapanır. */
  probes: number
  /** Bir bacağın (istemci→breaker, breaker→backend) süresi, saniye. */
  travelTime: number
  seed: number
}

export type CircuitBreakerCommand =
  | { type: 'setRps'; value: number }
  | { type: 'setFailureRate'; value: number }
  | { type: 'setThreshold'; value: number }
  | { type: 'setCooldown'; value: number }
  | { type: 'setProbes'; value: number }

export interface BreakerPacketSnapshot {
  id: number
  leg: 'toBreaker' | 'toBackend'
  progress: number
  /** moving: yolda. failed: backend hata verdi. rejected: devre açık, hızlı red. */
  status: 'moving' | 'failed' | 'rejected'
}

export interface CircuitBreakerSnapshot {
  time: number
  rps: number
  failureRate: number
  threshold: number
  cooldown: number
  probes: number
  state: BreakerState
  /** Açık durumda kalan bekleme süresi (sn); açık değilse 0. */
  cooldownRemaining: number
  /** Kayan pencerenin son sonuçları (eskiden yeniye): true = başarılı. */
  window: boolean[]
  windowSize: number
  /** Penceredeki hata oranı, 0..1. */
  windowFailureRatio: number
  /** Yarı-açık durumda başarıyla tamamlanan deneme sayısı. */
  probeSuccesses: number
  packets: BreakerPacketSnapshot[]
  totals: { sent: number; succeeded: number; failed: number; shortCircuited: number }
}
