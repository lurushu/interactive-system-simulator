import { describe, expect, it } from 'vitest'
import type { LogEvent } from '@/core/engine/types'
import { DEFAULT_CONFIG, MAX_SERVERS, MIGRATION_TIME } from './config'
import { ConsistentHashingSim } from './ConsistentHashingSim'

const make = (patch = {}) => new ConsistentHashingSim({ ...DEFAULT_CONFIG, ...patch })
const owners = (sim: ConsistentHashingSim) => new Map(sim.getSnapshot().keys.map((k) => [k.id, k.ownerId]))

describe('ConsistentHashingSim', () => {
  it('başlangıçta her anahtarın bir sahibi vardır ve sayılar toplamı anahtar sayısıdır', () => {
    const snap = make().getSnapshot()
    expect(snap.servers).toHaveLength(4)
    expect(snap.keys.every((k) => k.ownerId !== null)).toBe(true)
    expect(snap.servers.reduce((n, s) => n + s.keyCount, 0)).toBe(DEFAULT_CONFIG.keyCount)
    expect(snap.nodes).toHaveLength(4 * 3)
  })

  it('sunucu eklenince yalnızca yeni sunucuya anahtar taşınır; diğerleri yerinde kalır', () => {
    const sim = make({ keyCount: 200 })
    const before = owners(sim)
    sim.dispatch({ type: 'addServer' })
    const snap = sim.getSnapshot()
    const added = snap.servers[snap.servers.length - 1].id
    let moved = 0
    for (const k of snap.keys) {
      if (k.ownerId !== before.get(k.id)) {
        moved++
        expect(k.ownerId).toBe(added)
        expect(k.movedFromId).toBe(before.get(k.id))
      }
    }
    expect(moved).toBe(snap.stats.lastMoved)
    expect(moved).toBeGreaterThan(0)
    expect(moved).toBeLessThan(200 / 2)
  })

  it('sunucu silinince yalnızca onun anahtarları taşınır', () => {
    const sim = make({ keyCount: 200 })
    const before = owners(sim)
    sim.dispatch({ type: 'removeServer', serverId: 's2' })
    for (const k of sim.getSnapshot().keys) {
      if (before.get(k.id) === 's2') expect(k.ownerId).not.toBe('s2')
      else expect(k.ownerId).toBe(before.get(k.id))
    }
    expect(sim.getSnapshot().stats.lastMoved).toBe([...before.values()].filter((o) => o === 's2').length)
  })

  it('Mod-N karşılaştırması: aynı değişiklikte düz mod-N, consistent hashing\'den çok daha fazla anahtar taşırdı', () => {
    const sim = make({ keyCount: 400 })
    sim.dispatch({ type: 'addServer' })
    const { lastMoved, lastNaiveMoved } = sim.getSnapshot().stats
    expect(lastNaiveMoved).toBeGreaterThan(lastMoved * 2)
  })

  it('taşınan anahtarlar animasyona girer ve MIGRATION_TIME sonra biter', () => {
    const sim = make()
    sim.dispatch({ type: 'addServer' })
    const migrating = () => sim.getSnapshot().keys.filter((k) => k.movedFromId !== null)
    expect(migrating().length).toBeGreaterThan(0)
    expect(migrating()[0].migration).toBe(0)
    sim.tick(MIGRATION_TIME / 2)
    expect(migrating()[0].migration).toBeCloseTo(0.5)
    sim.tick(MIGRATION_TIME)
    expect(migrating()).toHaveLength(0)
    expect(sim.getSnapshot().keys.every((k) => k.migration === 1)).toBe(true)
  })

  it('sanal düğümler dengeyi artırır (çok anahtarla)', () => {
    const balanceWith = (vnodes: number) => make({ keyCount: 1000, virtualNodes: vnodes }).getSnapshot().stats.balance
    expect(balanceWith(20)).toBeGreaterThan(balanceWith(1))
  })

  it('sanal düğüm sayısı değişince çember ve metrik güncellenir', () => {
    const sim = make()
    sim.dispatch({ type: 'setVirtualNodes', count: 8 })
    const snap = sim.getSnapshot()
    expect(snap.virtualNodes).toBe(8)
    expect(snap.nodes).toHaveLength(32)
  })

  it('sınırları korur: en fazla MAX_SERVERS, son sunucu silinmez, geçersiz sanal düğüm reddedilir', () => {
    const sim = make()
    for (let i = 4; i < MAX_SERVERS; i++) sim.dispatch({ type: 'addServer' })
    expect(() => sim.dispatch({ type: 'addServer' })).toThrow(RangeError)
    const one = make({ serverCount: 1 })
    expect(() => one.dispatch({ type: 'removeServer', serverId: 's1' })).toThrow(RangeError)
    expect(() => sim.dispatch({ type: 'removeServer', serverId: 'nope' })).toThrow()
    expect(() => sim.dispatch({ type: 'setVirtualNodes', count: 0 })).toThrow(RangeError)
  })

  it('silinen sunucunun rengi/kimliği başkasına geçmez (yeni sunucu yeni kimlik alır)', () => {
    const sim = make()
    sim.dispatch({ type: 'removeServer', serverId: 's4' })
    sim.dispatch({ type: 'addServer' })
    const ids = sim.getSnapshot().servers.map((s) => s.id)
    expect(ids).toEqual(['s1', 's2', 's3', 's5'])
    expect(new Set(sim.getSnapshot().servers.map((s) => s.colorIndex)).size).toBe(4)
  })

  it('reset sunucuları ve sanal düğüm sayısını korur, animasyon ve sayaçları sıfırlar', () => {
    const sim = make()
    sim.dispatch({ type: 'addServer' })
    sim.reset()
    const snap = sim.getSnapshot()
    expect(snap.servers).toHaveLength(5)
    expect(snap.stats.totalMoved).toBe(0)
    expect(snap.keys.every((k) => k.movedFromId === null)).toBe(true)
  })

  it('olay günlüğüne ekleme/çıkarma yazar; metrikler sunucu başına sayı içerir', () => {
    const sim = make()
    const events: LogEvent[] = []
    sim.onEvent((e) => events.push(e))
    sim.dispatch({ type: 'addServer' })
    sim.dispatch({ type: 'removeServer', serverId: 's1' })
    expect(events.map((e) => e.severity)).toEqual(['success', 'error'])
    expect(events[0].message.key).toBe('ch.log.added')
    expect(events[0].message.params?.server).toBe('S5')
    const keys = sim.getMetrics().map((m) => m.key)
    expect(keys).toEqual(expect.arrayContaining(['balance', 'lastMoved', 'naiveMoved', 'keys-s5']))
    expect(keys).not.toContain('keys-s1')
  })
})
