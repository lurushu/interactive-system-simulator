import type { tr } from './tr/index'

/** Geçerli tüm mesaj anahtarları (Türkçe sözlük kaynak kabul edilir; İngilizce hepsini içermek zorundadır). */
export type MessageKey = keyof typeof tr
