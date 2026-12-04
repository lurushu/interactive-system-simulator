export type RaftRole = 'follower' | 'candidate' | 'leader'
export type MessageKind = 'vote-request' | 'vote-grant' | 'vote-deny' | 'append' | 'append-ack'

export interface RaftConfig {
  nodeCount: number
  /** Seçim zaman aşımı aralığı (sn): her düğüm rastgele bir değer seçer. */
  electionTimeoutMin: number
  electionTimeoutMax: number
  /** Lider kalp atışı aralığı (sn). */
  heartbeatInterval: number
  /** Mesajın bir düğümden diğerine gitme süresi (sn). */
  latency: number
  /** Mesajın yolda kaybolma olasılığı, 0..1. */
  packetLoss: number
  seed: number
}

export type RaftCommand =
  | { type: 'crash'; nodeId: number }
  | { type: 'revive'; nodeId: number }
  | { type: 'crashLeader' }
  | { type: 'clientRequest' }
  | { type: 'setLatency'; value: number }
  | { type: 'setPacketLoss'; value: number }

export interface RaftNodeSnapshot {
  id: number
  role: RaftRole
  alive: boolean
  term: number
  votedFor: number | null
  votes: number
  /** Seçim / kalp atışı sayacında kalan süre oranı, 0..1 (1 = taze). */
  timerFraction: number
  /** Log girdilerinin dönemleri (eskiden yeniye). */
  log: number[]
  commitIndex: number
}

export interface RaftMessageSnapshot {
  id: number
  from: number
  to: number
  kind: MessageKind
  progress: number
  /** Yolda kayboldu: yarıda söner. */
  lost: boolean
}

export interface RaftSnapshot {
  time: number
  nodes: RaftNodeSnapshot[]
  messages: RaftMessageSnapshot[]
  leaderId: number | null
  latency: number
  packetLoss: number
  quorum: number
  elections: number
}
