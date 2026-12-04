export interface QueueConfig {
  partitions: number
  consumers: number
  /** Üretici hızı: saniyedeki mesaj (Poisson). */
  producerRate: number
  /** Her tüketicinin işleme hızı (mesaj/sn). */
  consumerRate: number
  /** 0..1: mesajların bu payı "sıcak anahtar" ile 0. partition'a gider. */
  skew: number
  /** Bir partition'ın alabileceği en fazla bekleyen mesaj. */
  capacity: number
  /** Tüketici sayısı değişince grubun yeniden dengelenme süresi (sn). */
  rebalanceTime: number
  travelTime: number
  seed: number
}

export type QueueCommand =
  | { type: 'setProducerRate'; value: number }
  | { type: 'setConsumerRate'; value: number }
  | { type: 'setSkew'; value: number }
  | { type: 'setPartitions'; value: number }
  | { type: 'setConsumers'; value: number }
  | { type: 'crashConsumer'; consumerId: number }
  | { type: 'reviveConsumer'; consumerId: number }

export interface PartitionSnapshot {
  id: number
  depth: number
  capacity: number
  /** Sahibi olan tüketici; yeniden dengelenirken ya da sahipsizken null. */
  owner: number | null
  consumed: number
}

export type ConsumerState = 'active' | 'idle' | 'down'

export interface ConsumerSnapshot {
  id: number
  state: ConsumerState
  partitions: number[]
  processed: number
}

export interface QueuePacketSnapshot {
  id: number
  leg: 'toPartition' | 'toConsumer'
  partition: number
  consumer: number | null
  progress: number
  /** Bölüm doluydu, mesaj reddedildi (geri basınç). */
  rejected: boolean
}

export interface QueueSnapshot {
  time: number
  producerRate: number
  consumerRate: number
  skew: number
  partitions: PartitionSnapshot[]
  consumers: ConsumerSnapshot[]
  packets: QueuePacketSnapshot[]
  /** Yeniden dengelenmenin bitmesine kalan süre; değilse 0. */
  rebalanceRemaining: number
  totals: { produced: number; consumed: number; rejected: number }
  totalLag: number
}
