/**
 * Dilden bağımsız mesaj: core ve çizim kodu metin yerine sözlük anahtarı + parametre üretir,
 * dile çevirmeyi arayüz katmanı yapar. Bu yüzden dil değişince eski mesajlar da anında yeni dilde görünür.
 *
 * Bu dosya saf TypeScript'tir (React, DOM yok); core da import edebilir.
 */
import type { MessageKey } from './dictionary'

export type MessageParams = Readonly<Record<string, string | number>>

export interface Msg {
  key: MessageKey
  params?: MessageParams
}

/** Mesaj oluşturucu: `m('lb.log.strategy', { name })`. Anahtar sözlükte yoksa derleme hatası verir. */
export function m(key: MessageKey, params?: MessageParams): Msg {
  return params ? { key, params } : { key }
}
