/** FNV-1a (32 bit). Deterministik, bağımlılıksız. */
function fnv1a(text: string, seed: number): number {
  let h = (0x811c9dc5 ^ seed) >>> 0
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  // Son karıştırma: kısa girdilerde bile bitler iyi dağılsın.
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b) >>> 0
  h ^= h >>> 13
  return h >>> 0
}

/**
 * Çift hash (Kirsch–Mitzenmacher): k indeks = h1 + i·h2 (mod m).
 * İndekslerin çakışması mümkündür; Bloom filtresinde bu doğaldır.
 */
export function bloomIndices(item: string, hashes: number, bits: number): number[] {
  const h1 = fnv1a(item, 0)
  const h2 = fnv1a(item, 0x9e3779b9) | 1
  return Array.from({ length: hashes }, (_, i) => ((h1 + Math.imul(i, h2)) >>> 0) % bits)
}
