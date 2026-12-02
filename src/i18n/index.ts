import { en } from './en/index'
import { m, type MessageParams, type Msg } from './messages'
import { tr } from './tr/index'
import type { MessageKey } from './dictionary'

export type Lang = 'tr' | 'en'
export const LANGS: readonly Lang[] = ['tr', 'en']
export const DEFAULT_LANG: Lang = 'tr'

const dictionaries: Record<Lang, Record<MessageKey, string>> = { tr, en }

/** `{ad}` yer tutucularını parametrelerle doldurur; parametre yoksa yer tutucu olduğu gibi kalır. */
export function interpolate(template: string, params?: MessageParams): string {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in params ? String(params[name]) : whole))
}

export function translate(lang: Lang, key: MessageKey, params?: MessageParams): string {
  return interpolate(dictionaries[lang][key], params)
}

/** Bir dil için çeviri fonksiyonu; hem anahtar+parametre hem de hazır `Msg` kabul eder. */
export type Translate = (keyOrMsg: MessageKey | Msg, params?: MessageParams) => string

export function createTranslator(lang: Lang): Translate {
  return (keyOrMsg, params) =>
    typeof keyOrMsg === 'string'
      ? translate(lang, keyOrMsg, params)
      : translate(lang, keyOrMsg.key, keyOrMsg.params)
}

export function isLang(value: unknown): value is Lang {
  return value === 'tr' || value === 'en'
}

export { m }
export type { MessageKey, MessageParams, Msg }
