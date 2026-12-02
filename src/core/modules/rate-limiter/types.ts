import type { AlgorithmId, LimiterState } from './algorithms'

export interface RateLimiterConfig {
  /** Gelen trafik: saniyedeki ortalama istek sayısı (Poisson). */
  rps: number
  algorithm: AlgorithmId
  /** Sınırlayıcının izin verdiği ortalama hız (istek/sn). */
  rate: number
  /** Ani yük kapasitesi. */
  burst: number
  /** Bir bacağın (istemci→limiter, limiter→sunucu) süresi, saniye. */
  travelTime: number
  seed: number
}

export type RateLimiterCommand =
  | { type: 'setRps'; value: number }
  | { type: 'setAlgorithm'; algorithm: AlgorithmId }
  /** Not: rate/burst değişince sınırlayıcı sıfırlanır. */
  | { type: 'setRate'; value: number }
  | { type: 'setBurst'; value: number }
  /** Tek seferde `count` isteği çok kısa sürede gönderir. */
  | { type: 'sendBurst'; count: number }

export interface PacketSnapshot {
  id: number
  leg: 'toLimiter' | 'toServer'
  /** Bacak boyunca ilerleme, 0..1. */
  progress: number
  /** queued: limiter'ın kuyruğunda bekliyor. dropped: reddedildi, kısa süre ekranda kalır. */
  status: 'moving' | 'queued' | 'dropped'
  /** Kuyruktaki sırası (0 = en öndeki); kuyrukta değilse null. */
  queuePosition: number | null
}

export interface RateLimiterSnapshot {
  time: number
  rps: number
  algorithm: AlgorithmId
  algorithmLabel: string
  rate: number
  burst: number
  limiter: LimiterState
  packets: PacketSnapshot[]
  /** sent: üretilen. passed: sınırlayıcıdan geçen. rejected: reddedilen. delivered: sunucuya ulaşan. */
  totals: { sent: number; passed: number; rejected: number; delivered: number }
}
