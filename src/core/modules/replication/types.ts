export type ReplicationMode = 'async' | 'semi-sync' | 'sync'

export interface ReplicationConfig {
  replicas: number
  mode: ReplicationMode
  writeRate: number
  readRate: number
  /** Replikasyon mesajının ortalama gecikmesi (sn). */
  replicationDelay: number
  /** Okumaların replikalara mı (true) yoksa yalnızca primary'ye mi gittiği. */
  readFromReplicas: boolean
  /** Primary çöktükten sonra yeni primary seçilene kadar geçen süre (sn). */
  failoverTime: number
  travelTime: number
  seed: number
}

export type ReplicationCommand =
  | { type: 'setMode'; mode: ReplicationMode }
  | { type: 'setWriteRate'; value: number }
  | { type: 'setReadRate'; value: number }
  | { type: 'setReplicationDelay'; value: number }
  | { type: 'setReadFromReplicas'; value: boolean }
  | { type: 'crashNode'; nodeId: number }
  | { type: 'reviveNode'; nodeId: number }
  | { type: 'crashPrimary' }

export interface ReplicationNodeSnapshot {
  id: number
  role: 'primary' | 'replica'
  alive: boolean
  /** Uygulanmış yazma sayısı (log konumu). */
  version: number
  /** Primary'nin gerisinde kalınan yazma sayısı (primary için 0). */
  lag: number
}

export type ReplicationPacketKind = 'write' | 'replicate' | 'read'

export interface ReplicationPacketSnapshot {
  id: number
  kind: ReplicationPacketKind
  /** Çıkış ve varış düğümü; -1 = istemci. */
  from: number
  to: number
  progress: number
  /** Yalnızca read: sonuç geldi ve bayat okuma. */
  stale: boolean
  /** Varış sonrası kısa süre gösterilen sonuç (read için). */
  resolved: boolean
}

export interface ReplicationSnapshot {
  time: number
  mode: ReplicationMode
  writeRate: number
  readRate: number
  replicationDelay: number
  readFromReplicas: boolean
  nodes: ReplicationNodeSnapshot[]
  packets: ReplicationPacketSnapshot[]
  /** İstemciye onaylanmış en yüksek yazma sürümü. */
  ackedVersion: number
  /** Yeni primary seçilene kadar kalan süre; değilse 0. */
  failoverRemaining: number
  totals: { writes: number; acked: number; failedWrites: number; reads: number; staleReads: number; lostWrites: number }
}
