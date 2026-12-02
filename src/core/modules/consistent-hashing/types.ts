import type { Msg } from '@/i18n/messages'

export interface ConsistentHashingConfig {
  /** Başlangıçtaki sunucu sayısı. */
  serverCount: number
  virtualNodes: number
  /** Çemberde gösterilen anahtar sayısı. */
  keyCount: number
}

export type ConsistentHashingCommand =
  | { type: 'addServer' }
  | { type: 'removeServer'; serverId: string }
  | { type: 'setVirtualNodes'; count: number }

export interface ServerSnapshot {
  id: string
  label: string
  /** Renk paleti indeksi; sunucu silinse de diğerlerinin rengi değişmez. */
  colorIndex: number
  keyCount: number
}

export interface VirtualNodeSnapshot {
  serverId: string
  index: number
  angle: number
}

export interface KeySnapshot {
  id: number
  angle: number
  /** Atandığı sunucu; çember boşsa null. */
  ownerId: string | null
  /** Sorumlu sanal düğümün açısı (taşınma çizgisi için). */
  ownerAngle: number | null
  /** Son taşınmadan önceki sunucu; taşınma bittiyse veya hiç taşınmadıysa null. */
  movedFromId: string | null
  /** Taşınma ilerlemesi 0..1 (taşınmıyorsa 1). */
  migration: number
}

export interface ConsistentHashingSnapshot {
  time: number
  virtualNodes: number
  servers: ServerSnapshot[]
  /** Artan açıya göre. */
  nodes: VirtualNodeSnapshot[]
  keys: KeySnapshot[]
  stats: {
    /** Son topoloji değişikliğinde taşınan anahtar sayısı. */
    lastMoved: number
    /** Aynı değişiklik düz "hash mod N" ile yapılsaydı taşınacak anahtar sayısı. */
    lastNaiveMoved: number
    totalMoved: number
    /** 0..100: 100 = anahtarlar sunuculara tam eşit dağılmış. */
    balance: number
  }
  /** Son değişikliğin kısa açıklaması (sahne başlığı için). */
  lastChange: Msg
}
