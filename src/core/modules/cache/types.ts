import type { PolicyId } from './policies'

export interface CacheConfig {
  rps: number
  policy: PolicyId
  capacity: number
  /** Veritabanındaki farklı anahtar sayısı (1..keySpace). */
  keySpace: number
  /** Zipf çarpıklığı: 0 = tüm anahtarlar eşit olasılıklı, büyüdükçe birkaç "sıcak" anahtar baskın. */
  skew: number
  /** Bir bacağın (istemci↔önbellek↔veritabanı) süresi, sanal saniye. */
  travelTime: number
  /** Veritabanının sorguya yanıt süresi. */
  dbTime: number
  seed: number
}

export type CacheCommand =
  | { type: 'setRps'; value: number }
  /** Politika değişince önbellek boşaltılır. */
  | { type: 'setPolicy'; policy: PolicyId }
  | { type: 'setCapacity'; value: number }
  | { type: 'setSkew'; value: number }
  /** Tek bir anahtar iste (elle). */
  | { type: 'request'; key: number }
  /** Anahtarları sırayla `count` kez iste (tarama): sıcak anahtarları tahliye eden klasik durum. */
  | { type: 'sendScan'; count: number }

export interface SlotSnapshot {
  key: number
  /** Önbellekte kalırken kaç kez erişildi. */
  count: number
  /** 0 = bir sonraki kurban. */
  rank: number
}

export interface EvictedSnapshot {
  key: number
  /** Atılalı geçen sürenin ekran süresine oranı, 0..1. */
  age: number
}

export interface PacketSnapshot {
  id: number
  key: number
  /** atDb: istek veritabanında işleniyor (progress = işlem ilerlemesi). */
  leg: 'toCache' | 'toDb' | 'atDb' | 'fromDb' | 'toClient'
  progress: number
  outcome: 'pending' | 'hit' | 'miss'
}

export interface CacheSnapshot {
  time: number
  rps: number
  policy: PolicyId
  policyLabel: string
  capacity: number
  keySpace: number
  skew: number
  /** Tahliye sırasıyla (ilki bir sonraki kurban). */
  slots: SlotSnapshot[]
  evicted: EvictedSnapshot[]
  packets: PacketSnapshot[]
  totals: { requests: number; hits: number; misses: number; evictions: number }
}
