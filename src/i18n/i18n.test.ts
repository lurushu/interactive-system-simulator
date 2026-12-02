import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAppStore, detectInitialLang } from '@/state/appStore'
import { createTranslator, interpolate, translate } from './index'
import { en } from './en/index'
import { tr } from './tr/index'

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('sözlükler', () => {
  it('İngilizce sözlük Türkçe ile aynı anahtarlara sahiptir', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(tr).sort())
  })

  it('her çevirinin yer tutucuları iki dilde aynıdır', () => {
    for (const key of Object.keys(tr) as (keyof typeof tr)[]) {
      expect(placeholders(en[key]), key).toEqual(placeholders(tr[key]))
    }
  })

  it('hiçbir çeviri boş değildir (birim "ms" ve "%" gibi kısa olanlar dahil)', () => {
    for (const key of Object.keys(tr) as (keyof typeof tr)[]) {
      expect(tr[key].length, `tr ${key}`).toBeGreaterThan(0)
      expect(en[key].length, `en ${key}`).toBeGreaterThan(0)
    }
  })

  it('İngilizce metinlerde Türkçe harf kalmamıştır', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(en[key], key).not.toMatch(/[çğıöşüÇĞİÖŞÜ]/)
    }
  })
})

describe('çeviri', () => {
  it('yer tutucuları doldurur, eksik parametreyi olduğu gibi bırakır', () => {
    expect(interpolate('{a} ve {b}', { a: 1 })).toBe('1 ve {b}')
    expect(interpolate('düz metin')).toBe('düz metin')
  })

  it('aynı anahtar seçili dile göre çevrilir', () => {
    expect(translate('tr', 'lb.log.recovered', { server: 'S1' })).toBe('S1 yeniden sağlıklı')
    expect(translate('en', 'lb.log.recovered', { server: 'S1' })).toBe('S1 is healthy again')
  })

  it('çevirici hem anahtar hem hazır mesaj kabul eder', () => {
    const t = createTranslator('en')
    expect(t('unit.rps')).toBe('req/s')
    expect(t({ key: 'lb.log.rps', params: { rps: 5 } })).toBe('Traffic set to 5 req/s')
  })
})

/** Node ortamında localStorage yok: bellek tabanlı basit bir taklit. */
function stubLocalStorage() {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    clear: () => data.clear(),
  })
}

describe('appStore', () => {
  beforeEach(() => {
    stubLocalStorage()
    useAppStore.setState({ lang: 'tr' })
  })

  it('varsayılan dil Türkçe', () => {
    expect(detectInitialLang()).toBe('tr')
  })

  it('dil seçimi localStorage\'a yazılır ve sonraki açılışta okunur', () => {
    useAppStore.getState().setLang('en')
    expect(useAppStore.getState().lang).toBe('en')
    expect(localStorage.getItem('sim.lang')).toBe('en')
    expect(detectInitialLang()).toBe('en')
  })

  it('geçersiz kayıtlı değeri yok sayar', () => {
    localStorage.setItem('sim.lang', 'de')
    expect(detectInitialLang()).toBe('tr')
  })
})
