import { EpisodeTracker } from '@/core/engine/episodes'
import { m } from '@/i18n/messages'
import { Rng } from '@/core/engine/Rng'
import { SimEvents } from '@/core/engine/SimEvents'
import type { Simulation } from '@/core/engine/Simulation'
import { RateWindow, SampleWindow } from '@/core/engine/stats'
import type { LogEvent, Metric } from '@/core/engine/types'
import { Cache } from './Cache'
import { EVICT_DISPLAY_TIME, MAX_CAPACITY, MAX_RPS, MAX_SCAN, MAX_SKEW, MIN_CAPACITY, SCAN_RATE } from './config'
import { POLICY_LABELS } from './policies'
import type { CacheCommand, CacheConfig, CacheSnapshot, PacketSnapshot } from './types'

const HIT_WINDOW = 10
const LATENCY_SAMPLES = 200
/** Bu kadar süre tahliye olmazsa "tahliye durdu" denir. */
const EVICTION_EPISODE_QUIET = 1.5
const EVICTION_KEY = 'evict'

interface PacketState {
  id: number
  key: number
  createdAt: number
  leg: PacketSnapshot['leg']
  progress: number
  outcome: PacketSnapshot['outcome']
  /** atDb iken veritabanında kalan süre. */
  dbLeft: number
}

interface EvictedState {
  key: number
  age: number
}

/**
 * Cache-Aside akışı: istemci önbelleğe sorar. Hit: değer önbellekten hemen döner.
 * Miss: istek veritabanına gider, yanıt önbelleğe yazılır (gerekirse bir kayıt tahliye edilir) ve istemciye döner.
 */
export class CacheSim implements Simulation<CacheSnapshot, CacheCommand> {
  private readonly config: CacheConfig
  private readonly events = new SimEvents()
  private readonly evictionEpisodes = new EpisodeTracker(EVICTION_EPISODE_QUIET)

  // Kullanıcı ayarları: reset() bunları korur.
  private rps: number
  private skew: number
  private readonly cache: Cache
  /** Anahtar i+1'in seçilme olasılığının kümülatif toplamı (Zipf). */
  private cumulative: number[] = []

  // Çalışma durumu.
  private rng = new Rng(0)
  private time = 0
  private nextArrivalAt = Infinity
  private nextPacketId = 1
  private packets: PacketState[] = []
  private evicted: EvictedState[] = []
  private scanRemaining = 0
  private scanCursor = 0
  private requests = 0
  private hits = 0
  private misses = 0
  private evictions = 0
  private fullAnnounced = false
  private readonly hitWindow = new RateWindow(HIT_WINDOW)
  private readonly missWindow = new RateWindow(HIT_WINDOW)
  private readonly latencies = new SampleWindow(LATENCY_SAMPLES)

  constructor(config: CacheConfig) {
    this.config = config
    this.rps = this.validRps(config.rps)
    this.skew = this.validSkew(config.skew)
    this.cache = new Cache(config.capacity, config.policy)
    this.buildDistribution()
    this.reset()
  }

  tick(dt: number): void {
    this.time += dt
    this.spawnArrivals(dt)
    this.advancePackets(dt)
    this.packets = this.packets.filter((p) => p.leg !== 'toClient' || p.progress < 1)
    for (const e of this.evicted) e.age += dt / EVICT_DISPLAY_TIME
    this.evicted = this.evicted.filter((e) => e.age < 1)
    for (const { count } of this.evictionEpisodes.expire(this.time)) {
      this.events.emit(this.time, 'info', m('cache.log.evictStop', { count }))
    }
  }

  /** Önbelleği, paketleri ve istatistikleri sıfırlar. Hız, politika, kapasite ve çarpıklık korunur. */
  reset(): void {
    this.rng = new Rng(this.config.seed)
    this.time = 0
    this.nextPacketId = 1
    this.packets = []
    this.evicted = []
    this.scanRemaining = 0
    this.scanCursor = 0
    this.requests = this.hits = this.misses = this.evictions = 0
    this.fullAnnounced = false
    this.hitWindow.reset()
    this.missWindow.reset()
    this.latencies.reset()
    this.evictionEpisodes.reset()
    this.cache.clear()
    this.scheduleNextArrival()
  }

  dispatch(command: CacheCommand): void {
    switch (command.type) {
      case 'setRps':
        this.rps = this.validRps(command.value)
        this.scheduleNextArrival()
        this.events.emit(this.time, 'info', m('cache.log.rps', { rps: this.rps }))
        break
      case 'setPolicy':
        this.cache.setPolicy(command.policy)
        this.fullAnnounced = false
        this.events.emit(this.time, 'info', m('cache.log.policy', { name: POLICY_LABELS[command.policy] }))
        break
      case 'setCapacity': {
        if (!Number.isInteger(command.value) || command.value < MIN_CAPACITY || command.value > MAX_CAPACITY) {
          throw new RangeError(`Kapasite ${MIN_CAPACITY}–${MAX_CAPACITY} arasında olmalı: ${command.value}`)
        }
        const dropped = this.cache.resize(command.value)
        for (const key of dropped) this.recordEviction(key)
        this.events.emit(this.time, 'info', m('cache.log.capacity', { slots: command.value }))
        break
      }
      case 'setSkew':
        this.skew = this.validSkew(command.value)
        this.buildDistribution()
        this.events.emit(this.time, 'info', m('cache.log.skew', { skew: this.skew.toFixed(1) }))
        break
      case 'request':
        if (!Number.isInteger(command.key) || command.key < 1 || command.key > this.config.keySpace) {
          throw new RangeError(`Anahtar 1–${this.config.keySpace} arasında olmalı: ${command.key}`)
        }
        this.spawn(command.key)
        break
      case 'sendScan': {
        if (!Number.isInteger(command.count) || command.count < 1) throw new RangeError(`Geçersiz adet: ${command.count}`)
        const count = Math.min(command.count, MAX_SCAN)
        this.scanRemaining += count
        this.events.emit(this.time, 'warning', m('cache.log.scan', { count }))
        break
      }
    }
  }

  onEvent(listener: (event: LogEvent) => void): () => void {
    return this.events.on(listener)
  }

  getSnapshot(): CacheSnapshot {
    return {
      time: this.time,
      rps: this.rps,
      policy: this.cache.policyId,
      policyLabel: POLICY_LABELS[this.cache.policyId],
      capacity: this.cache.capacitySlots,
      keySpace: this.config.keySpace,
      skew: this.skew,
      slots: this.cache.ordered().map((e, rank) => ({ key: e.key, count: e.count, rank })),
      evicted: this.evicted.map((e) => ({ ...e })),
      packets: this.packets.map((p) => ({
        id: p.id,
        key: p.key,
        leg: p.leg,
        progress: p.leg === 'atDb' ? 1 - p.dbLeft / this.config.dbTime : p.progress,
        outcome: p.outcome,
      })),
      totals: { requests: this.requests, hits: this.hits, misses: this.misses, evictions: this.evictions },
    }
  }

  getMetrics(): Metric[] {
    const hits = this.hitWindow.count(this.time)
    const misses = this.missWindow.count(this.time)
    return [
      { key: 'hitRatio', label: m('metric.cache.hitRatio'), value: hits + misses === 0 ? 0 : (hits / (hits + misses)) * 100, unit: m('unit.percent') },
      { key: 'latencyAvg', label: m('metric.latencyAvg'), value: this.latencies.mean() * 1000, unit: m('unit.ms') },
      { key: 'fill', label: m('metric.cache.fill'), value: this.cache.size, unit: m('unit.slotsOf', { cap: this.cache.capacitySlots }) },
      { key: 'evictions', label: m('metric.cache.evictions'), value: this.evictions },
    ]
  }

  // ── iç işleyiş ────────────────────────────────────────────────────

  private validRps(value: number): number {
    if (!Number.isFinite(value) || value < 0) throw new RangeError(`Geçersiz RPS: ${value}`)
    return Math.min(value, MAX_RPS)
  }

  private validSkew(value: number): number {
    if (!Number.isFinite(value) || value < 0 || value > MAX_SKEW) {
      throw new RangeError(`Çarpıklık 0–${MAX_SKEW} arasında olmalı: ${value}`)
    }
    return value
  }

  private buildDistribution(): void {
    let sum = 0
    this.cumulative = Array.from({ length: this.config.keySpace }, (_, i) => (sum += 1 / (i + 1) ** this.skew))
  }

  /** Zipf dağılımından anahtar seçer: skew = 0 ise tekdüze. */
  private sampleKey(): number {
    const target = this.rng.next() * this.cumulative[this.cumulative.length - 1]
    let lo = 0
    let hi = this.cumulative.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (this.cumulative[mid] < target) lo = mid + 1
      else hi = mid
    }
    return lo + 1
  }

  private scheduleNextArrival(): void {
    this.nextArrivalAt = this.rps > 0 ? this.time + this.rng.exponential(1 / this.rps) : Infinity
  }

  private spawn(key: number): void {
    this.packets.push({
      id: this.nextPacketId++,
      key,
      createdAt: this.time,
      leg: 'toCache',
      progress: 0,
      outcome: 'pending',
      dbLeft: 0,
    })
    this.requests++
  }

  private spawnArrivals(dt: number): void {
    while (this.nextArrivalAt <= this.time) {
      this.spawn(this.sampleKey())
      this.nextArrivalAt += this.rng.exponential(1 / this.rps)
    }
    if (this.scanRemaining > 0) {
      const n = Math.min(this.scanRemaining, Math.max(1, Math.round(SCAN_RATE * dt)))
      for (let i = 0; i < n; i++) this.spawn((this.scanCursor++ % this.config.keySpace) + 1)
      this.scanRemaining -= n
    }
  }

  private advancePackets(dt: number): void {
    for (const p of this.packets) {
      if (p.leg === 'atDb') {
        p.dbLeft -= dt
        if (p.dbLeft <= 0) {
          p.leg = 'fromDb'
          p.progress = 0
        }
        continue
      }
      if (p.leg === 'toClient' && p.progress >= 1) continue

      p.progress += dt / this.config.travelTime
      if (p.progress < 1) continue
      p.progress = 1

      switch (p.leg) {
        case 'toCache':
          this.lookup(p)
          break
        case 'toDb':
          p.leg = 'atDb'
          p.dbLeft = this.config.dbTime
          p.progress = 0
          break
        case 'fromDb': {
          // Cache-aside: veritabanından gelen değer önbelleğe yazılır; yer yoksa kurban atılır.
          const evicted = this.cache.put(p.key)
          if (evicted !== null) this.recordEviction(evicted)
          this.announceIfFull()
          p.leg = 'toClient'
          p.progress = 0
          break
        }
        case 'toClient':
          this.latencies.push(this.time - p.createdAt)
          break
      }
    }
  }

  /** Paket önbelleğe ulaştı: hit ise doğrudan istemciye döner, miss ise veritabanına gider. */
  private lookup(p: PacketState): void {
    if (this.cache.get(p.key)) {
      p.outcome = 'hit'
      p.leg = 'toClient'
      this.hits++
      this.hitWindow.record(this.time)
    } else {
      p.outcome = 'miss'
      p.leg = 'toDb'
      this.misses++
      this.missWindow.record(this.time)
    }
    p.progress = 0
  }

  private recordEviction(key: number): void {
    this.evictions++
    this.evicted.push({ key, age: 0 })
    if (this.evictionEpisodes.hit(EVICTION_KEY, this.time)) {
      this.events.emit(this.time, 'warning', m('cache.log.evictStart', { key }))
    }
  }

  private announceIfFull(): void {
    if (this.fullAnnounced || this.cache.size < this.cache.capacitySlots) return
    this.fullAnnounced = true
    this.events.emit(this.time, 'info', m('cache.log.full'))
  }
}
