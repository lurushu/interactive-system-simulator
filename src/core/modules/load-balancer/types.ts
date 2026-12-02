import type { StrategyId } from './strategies'

export interface ServerConfig {
  id: string
  label: string
  /** Weighted Round Robin'de pay. */
  weight: number
  /** Aynı anda işleyebildiği istek sayısı. */
  capacity: number
  /** İşlem yuvaları doluyken bekleyebilecek istek sayısı. */
  queueLimit: number
  /** Ortalama servis süresi (saniye, üstel dağılım). */
  meanServiceTime: number
}

export interface LoadBalancerConfig {
  /** Saniyedeki ortalama istek sayısı (Poisson varışlar). */
  rps: number
  strategy: StrategyId
  /** Farklı istemci sayısı (IP Hash'in etkisini görmek için). */
  clientCount: number
  /** Bir bacağın (istemci→LB ve LB→sunucu) süresi, saniye. */
  travelTime: number
  seed: number
  servers: ServerConfig[]
}

export type LoadBalancerCommand =
  | { type: 'setRps'; value: number }
  | { type: 'setStrategy'; strategy: StrategyId }
  | { type: 'setServerHealthy'; serverId: string; healthy: boolean }
  | { type: 'setServerWeight'; serverId: string; weight: number }

export interface PacketSnapshot {
  id: number
  /** Hangi istemciden geldiği (renk için). */
  clientKey: number
  /** toBalancer: istemci→LB, toServer: LB→sunucu. */
  leg: 'toBalancer' | 'toServer'
  /** Bacak boyunca ilerleme, 0..1. */
  progress: number
  /** toServer bacağında hedef sunucu. */
  serverId: string | null
  /** dropped: reddedildi, kısa süre ekranda kalır. */
  status: 'moving' | 'dropped'
}

export interface ServerSnapshot {
  id: string
  label: string
  weight: number
  healthy: boolean
  capacity: number
  queueLimit: number
  /** İşlenen istek sayısı. */
  active: number
  queued: number
  served: number
  dropped: number
}

export interface LoadBalancerSnapshot {
  time: number
  rps: number
  strategy: StrategyId
  strategyLabel: string
  servers: ServerSnapshot[]
  packets: PacketSnapshot[]
  totals: { spawned: number; completed: number; dropped: number }
}
