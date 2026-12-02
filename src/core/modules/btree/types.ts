import type { Msg } from '@/i18n/messages'
/** İzdeki bir adımın türü. Çizici renk tonunu buna göre seçer. */
export type StepKind =
  | 'start'
  | 'visit'
  | 'found'
  | 'not-found'
  | 'exists'
  | 'insert'
  | 'overflow'
  | 'split'
  | 'remove'
  | 'replace'
  | 'underflow'
  | 'borrow-left'
  | 'borrow-right'
  | 'merge'
  | 'shrink-root'
  | 'done'

/** Ağacın değişmez (immutable) anlık görüntüsü. Düğüm kimlikleri düğüm yaşadıkça sabit kalır. */
export interface NodeSnapshot {
  id: number
  keys: number[]
  children: NodeSnapshot[]
}

export interface TraceFrame {
  kind: StepKind
  /** Bu adımda ne olduğunu anlatan, dilden bağımsız açıklama. */
  message: Msg
  /** Bu adımdan SONRAKİ ağaç durumu. Boş ağaçta null. */
  tree: NodeSnapshot | null
  /** Bu adımda öne çıkarılacak düğümler ve anahtarlar. */
  highlight: { nodeIds: number[]; keys: number[] }
}

export type TraceOperation = 'insert' | 'delete' | 'search'

/** Bir işlemin tüm adımları. `frames[0]` her zaman işlemin başlangıcıdır. */
export interface Trace {
  operation: TraceOperation
  key: number
  frames: TraceFrame[]
}

export interface BTreeConfig {
  /** Düğüm başına en fazla `order` çocuk (en fazla order-1 anahtar). */
  order: number
  /** Açılışta ve reset'te sessizce eklenen örnek anahtarlar. */
  initialKeys: number[]
  /** Otomatik oynatmada iki adım arası süre (sanal saniye). */
  stepInterval: number
  /** Yeni işlem başlayınca otomatik oynatılsın mı. */
  autoPlay: boolean
  /** Rastgele anahtar üretimi için seed. */
  seed: number
}

export type BTreeCommand =
  | { type: 'insert'; key: number }
  | { type: 'delete'; key: number }
  | { type: 'search'; key: number }
  /** İz üretmeden, ağaca `count` adet rastgele (olmayan) anahtar ekler. */
  | { type: 'insertRandom'; count: number }
  | { type: 'clear' }
  /** Dereceyi değiştirir; ağaç örnek anahtarlarla yeniden kurulur. */
  | { type: 'setOrder'; order: number }
  | { type: 'setAutoPlay'; autoPlay: boolean }
  | { type: 'stepForward' }
  | { type: 'stepBack' }
  | { type: 'seek'; index: number }
  | { type: 'setPlaying'; playing: boolean }

export interface BTreeSnapshot {
  order: number
  maxKeys: number
  /** Kök dışındaki düğümlerin en az anahtar sayısı. */
  minKeys: number
  tree: NodeSnapshot | null
  highlight: { nodeIds: number[]; keys: number[] }
  /** İz yokken 'idle'. */
  kind: StepKind | 'idle'
  message: Msg
  operation: { type: TraceOperation; key: number } | null
  /** Gösterilen adım ve toplam adım sayısı (iz yoksa 0 / 0). */
  frameIndex: number
  frameCount: number
  playing: boolean
  autoPlay: boolean
  /** Şu an GÖSTERİLEN ağacın istatistikleri. */
  stats: { keys: number; nodes: number; height: number }
}
