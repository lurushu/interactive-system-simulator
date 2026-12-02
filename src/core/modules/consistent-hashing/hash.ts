/** Çemberin derece sayısı: konumlar 0..359 arasındadır. */
export const RING_SIZE = 360

/** FNV-1a (32 bit) + son karıştırma adımı: kısa metinlerde de dağılım düzgün olsun. */
export function hash32(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return h >>> 0
}

/** Metni çember üzerinde bir dereceye (0..359) eşler. */
export function ringPosition(text: string): number {
  return hash32(text) % RING_SIZE
}
