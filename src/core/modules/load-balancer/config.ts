import type { LoadBalancerConfig } from './types'

/**
 * Varsayılan senaryo: iki küçük, iki büyük sunucu (kapasite ağırlıkla orantılı).
 * Toplam kapasite ≈ 36 istek/sn. Round Robin her sunucuya eşit yük verdiği için
 * ~24 istek/sn üstünde küçük sunucular taşar; Weighted RR 36'ya kadar dayanır.
 */
export const DEFAULT_CONFIG: LoadBalancerConfig = {
  rps: 20,
  strategy: 'round-robin',
  clientCount: 20,
  travelTime: 0.4,
  seed: 1,
  servers: [
    { id: 's1', label: 'S1', weight: 1, capacity: 3, queueLimit: 6, meanServiceTime: 0.5 },
    { id: 's2', label: 'S2', weight: 1, capacity: 3, queueLimit: 6, meanServiceTime: 0.5 },
    { id: 's3', label: 'S3', weight: 2, capacity: 6, queueLimit: 12, meanServiceTime: 0.5 },
    { id: 's4', label: 'S4', weight: 2, capacity: 6, queueLimit: 12, meanServiceTime: 0.5 },
  ],
}

export const MAX_RPS = 1000
