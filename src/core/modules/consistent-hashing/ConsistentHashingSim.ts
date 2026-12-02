import { m, type Msg } from '@/i18n/messages'
import { SimEvents } from '@/core/engine/SimEvents'
import type { Simulation } from '@/core/engine/Simulation'
import type { LogEvent, Metric } from '@/core/engine/types'
import { MAX_SERVERS, MAX_VIRTUAL_NODES, MIGRATION_TIME, MIN_SERVERS, MIN_VIRTUAL_NODES } from './config'
import { HashRing } from './HashRing'
import { hash32, ringPosition } from './hash'
import type {
  ConsistentHashingCommand,
  ConsistentHashingConfig,
  ConsistentHashingSnapshot,
  KeySnapshot,
} from './types'

interface ServerInfo {
  id: string
  label: string
  colorIndex: number
}

interface KeyState {
  id: number
  angle: number
  ownerId: string | null
  ownerAngle: number | null
  movedFromId: string | null
  /** Taşınmadan bu yana geçen süre; null: taşınmıyor. */
  migratedFor: number | null
}

/**
 * Consistent Hashing modülü. Çember ve atama mantığı HashRing'dedir; bu sınıf anahtarları,
 * topoloji değişince hangi anahtarların el değiştirdiğini ve animasyon zamanını yönetir.
 */
export class ConsistentHashingSim implements Simulation<ConsistentHashingSnapshot, ConsistentHashingCommand> {
  private readonly events = new SimEvents()
  private ring: HashRing
  private servers: ServerInfo[] = []
  private nextServerNumber = 1
  private readonly keys: KeyState[]

  private time = 0
  private lastMoved = 0
  private lastNaiveMoved = 0
  private totalMoved = 0
  private lastChange: Msg = m('ch.change.initial')

  constructor(config: ConsistentHashingConfig) {
    this.ring = new HashRing(config.virtualNodes)
    this.keys = Array.from({ length: config.keyCount }, (_, i) => ({
      id: i + 1,
      angle: ringPosition(`key-${i + 1}`),
      ownerId: null,
      ownerAngle: null,
      movedFromId: null,
      migratedFor: null,
    }))
    for (let i = 0; i < config.serverCount; i++) this.createServer()
    this.assignAll()
  }

  tick(dt: number): void {
    this.time += dt
    for (const key of this.keys) {
      if (key.migratedFor === null) continue
      key.migratedFor += dt
      if (key.migratedFor >= MIGRATION_TIME) {
        key.migratedFor = null
        key.movedFromId = null
      }
    }
  }

  /** Süreyi, taşınma animasyonlarını ve sayaçları sıfırlar. Sunucular ve sanal düğüm sayısı korunur. */
  reset(): void {
    this.time = 0
    this.lastMoved = this.lastNaiveMoved = this.totalMoved = 0
    this.lastChange = m('ch.change.initial')
    for (const key of this.keys) {
      key.movedFromId = null
      key.migratedFor = null
    }
  }

  dispatch(command: ConsistentHashingCommand): void {
    switch (command.type) {
      case 'addServer':
        this.addServer()
        break
      case 'removeServer':
        this.removeServer(command.serverId)
        break
      case 'setVirtualNodes':
        this.setVirtualNodes(command.count)
        break
    }
  }

  onEvent(listener: (event: LogEvent) => void): () => void {
    return this.events.on(listener)
  }

  getSnapshot(): ConsistentHashingSnapshot {
    const counts = this.countKeys()
    return {
      time: this.time,
      virtualNodes: this.ring.virtualNodeCount,
      servers: this.servers.map((s) => ({ ...s, keyCount: counts.get(s.id) ?? 0 })),
      nodes: this.ring.nodesSorted().map(({ serverId, index, angle }) => ({ serverId, index, angle })),
      keys: this.keys.map(
        (k): KeySnapshot => ({
          id: k.id,
          angle: k.angle,
          ownerId: k.ownerId,
          ownerAngle: k.ownerAngle,
          movedFromId: k.movedFromId,
          migration: k.migratedFor === null ? 1 : Math.min(k.migratedFor / MIGRATION_TIME, 1),
        }),
      ),
      stats: {
        lastMoved: this.lastMoved,
        lastNaiveMoved: this.lastNaiveMoved,
        totalMoved: this.totalMoved,
        balance: this.balance(counts),
      },
      lastChange: this.lastChange,
    }
  }

  getMetrics(): Metric[] {
    const snapshot = this.getSnapshot()
    const metrics: Metric[] = [
      { key: 'balance', label: m('metric.ch.balance'), value: snapshot.stats.balance, unit: m('unit.percent') },
      { key: 'lastMoved', label: m('metric.ch.lastMoved'), value: snapshot.stats.lastMoved, unit: m('unit.keys') },
      { key: 'naiveMoved', label: m('metric.ch.naiveMoved'), value: snapshot.stats.lastNaiveMoved, unit: m('unit.keys') },
    ]
    for (const s of snapshot.servers) metrics.push({ key: `keys-${s.id}`, label: m('metric.ch.serverKeys', { server: s.label }), value: s.keyCount })
    return metrics
  }

  // ── iç işleyiş ────────────────────────────────────────────────────

  private createServer(): ServerInfo {
    const n = this.nextServerNumber++
    const info = { id: `s${n}`, label: `S${n}`, colorIndex: n - 1 }
    this.servers.push(info)
    this.ring.addServer(info.id)
    return info
  }

  private addServer(): void {
    if (this.servers.length >= MAX_SERVERS) throw new RangeError(`En fazla ${MAX_SERVERS} sunucu eklenebilir`)
    const before = this.snapshotOwners()
    const idsBefore = this.serverIds()
    const server = this.createServer()
    const moved = this.applyChange(before, idsBefore, (n, total) => m('ch.change.added', { server: server.label, moved: n, total }))
    this.events.emit(this.time, 'success', m('ch.log.added', { server: server.label, moved, naive: this.lastNaiveMoved }))
  }

  private removeServer(serverId: string): void {
    const server = this.servers.find((s) => s.id === serverId)
    if (!server) throw new Error(`Bilinmeyen sunucu: ${serverId}`)
    if (this.servers.length <= MIN_SERVERS) throw new RangeError('Son sunucu silinemez')
    const before = this.snapshotOwners()
    const idsBefore = this.serverIds()
    this.ring.removeServer(serverId)
    this.servers = this.servers.filter((s) => s.id !== serverId)
    const moved = this.applyChange(before, idsBefore, (n, total) => m('ch.change.removed', { server: server.label, moved: n, total }))
    this.events.emit(this.time, 'error', m('ch.log.removed', { server: server.label, moved, naive: this.lastNaiveMoved }))
  }

  private setVirtualNodes(count: number): void {
    if (!Number.isInteger(count) || count < MIN_VIRTUAL_NODES || count > MAX_VIRTUAL_NODES) {
      throw new RangeError(`Sanal düğüm sayısı ${MIN_VIRTUAL_NODES}–${MAX_VIRTUAL_NODES} arasında olmalı: ${count}`)
    }
    if (count === this.ring.virtualNodeCount) return
    const before = this.snapshotOwners()
    this.ring.setVirtualNodes(count)
    const moved = this.applyChange(before, this.serverIds(), (n, total) => m('ch.change.vnodes', { count, moved: n, total }))
    this.events.emit(this.time, 'info', m('ch.log.vnodes', { count, moved }))
  }

  private snapshotOwners(): Map<number, string | null> {
    return new Map(this.keys.map((k) => [k.id, k.ownerId]))
  }

  private serverIds(): string[] {
    return this.servers.map((s) => s.id)
  }

  /**
   * Atamaları yeniler; el değiştiren anahtarları animasyona alır ve sayısını döner.
   * `idsBefore`: değişiklikten önceki sunucu listesi (Mod-N karşılaştırması için).
   */
  private applyChange(before: Map<number, string | null>, idsBefore: string[], describe: (moved: number, total: number) => Msg): number {
    this.assignAll()
    let moved = 0
    let naiveMoved = 0
    const idsAfter = this.serverIds()
    for (const key of this.keys) {
      const from = before.get(key.id) ?? null
      if (from !== null && key.ownerId !== from) {
        moved++
        key.movedFromId = from
        key.migratedFor = 0
      }
      // Aynı değişiklik düz "hash mod N" ile yapılsaydı: N değişince çoğu anahtar kayar.
      const h = hash32(`key-${key.id}`)
      if (idsBefore[h % idsBefore.length] !== idsAfter[h % idsAfter.length]) naiveMoved++
    }
    this.lastMoved = moved
    this.lastNaiveMoved = naiveMoved
    this.totalMoved += moved
    this.lastChange = describe(moved, this.keys.length)
    return moved
  }

  private assignAll(): void {
    for (const key of this.keys) {
      const node = this.ring.lookup(key.angle)
      key.ownerId = node?.serverId ?? null
      key.ownerAngle = node?.angle ?? null
    }
  }

  private countKeys(): Map<string, number> {
    const counts = new Map<string, number>()
    for (const key of this.keys) if (key.ownerId) counts.set(key.ownerId, (counts.get(key.ownerId) ?? 0) + 1)
    return counts
  }

  /** 100 − (değişim katsayısı × 100), 0..100 aralığına sıkıştırılır. */
  private balance(counts: Map<string, number>): number {
    const values = this.servers.map((s) => counts.get(s.id) ?? 0)
    if (values.length === 0) return 0
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    if (mean === 0) return 0
    const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length
    return Math.max(0, 100 - (Math.sqrt(variance) / mean) * 100)
  }
}
