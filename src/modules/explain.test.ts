import { describe, expect, it } from 'vitest'
import { createTranslator } from '@/i18n'
import { explanationFor } from './explain'
import { MODULES } from './registry'

describe('explanationFor', () => {
  it('kayıtlı her modülün açıklaması vardır (yeni modül eklenince bu test hatırlatır)', () => {
    for (const module of MODULES) expect(explanationFor(module.id), module.id).not.toBeNull()
  })

  it('bilinmeyen modül için null döner', () => {
    expect(explanationFor('yok')).toBeNull()
  })

  it('her iki dilde de boş olmayan metin üretir', () => {
    for (const lang of ['tr', 'en'] as const) {
      const t = createTranslator(lang)
      for (const module of MODULES) {
        const text = explanationFor(module.id)!
        for (const part of [text.how, text.watch, text.try]) expect(t(part).length).toBeGreaterThan(20)
      }
    }
  })
})
