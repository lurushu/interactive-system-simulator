export type QuorumMode = 'cp' | 'ap'
export type Side = 'A' | 'B'

export interface QuorumConfig {
  nodes: number
  /** Yazmanın başarılı sayılması için gereken onay sayısı. */
  writeQuorum: number
  /** Okumanın başarılı sayılması için gereken yanıt sayısı. */
  readQuorum: number
  mode: QuorumMode
  writeRate: number
  readRate: number
  writerSide: Side
  readerSide: Side
  travelTime: number
  /** Ağ bölünmesi yokken replikaların birbirini eşitleme aralığı (anti-entropy, sn). */
  antiEntropyInterval: number
  seed: number
}

export type QuorumCommand =
  | { type: 'setWriteQuorum'; value: number }
  | { type: 'setReadQuorum'; value: number }
  | { type: 'setMode'; mode: QuorumMode }
  | { type: 'setWriteRate'; value: number }
  | { type: 'setReadRate'; value: number }
  | { type: 'setPartition'; active: boolean }
  | { type: 'setWriterSide'; side: Side }
  | { type: 'setReaderSide'; side: Side }
  | { type: 'crashNode'; nodeId: number }
  | { type: 'reviveNode'; nodeId: number }

export interface QuorumNodeSnapshot {
  id: number
  side: Side
  alive: boolean
  version: number
}

export type QuorumPacketKind = 'write' | 'read'

export interface QuorumPacketSnapshot {
  id: number
  kind: QuorumPacketKind
  /** Hedef düğüm. */
  to: number
  progress: number
  /** Başlatan istemci tarafı (çizimde çıkış noktası). */
  from: 'writer' | 'reader'
}

export interface OpFlash {
  id: number
  kind: QuorumPacketKind
  outcome: 'ok' | 'stale' | 'unavailable'
  life: number
}

export interface QuorumSnapshot {
  time: number
  nodes: QuorumNodeSnapshot[]
  packets: QuorumPacketSnapshot[]
  mode: QuorumMode
  writeQuorum: number
  readQuorum: number
  writeRate: number
  readRate: number
  partitioned: boolean
  writerSide: Side
  readerSide: Side
  /** R + W > N: okuma ile yazma kümeleri kesişir, bayat okuma olmaz (bölünme yokken ve CP'de). */
  strong: boolean
  ackedVersion: number
  flashes: OpFlash[]
  totals: { writes: number; reads: number; unavailable: number; stale: number }
}
