export interface Pt {
  x: number
  y: number
}

export interface PinchStep {
  /** İki parmağın orta noktasının kayması (kaydırma). */
  dx: number
  dy: number
  /** Parmaklar arası mesafe oranı (>1 yakınlaştır, <1 uzaklaştır). */
  factor: number
  /** Yeni orta nokta (yakınlaştırmanın sabit kalacağı yer). */
  center: Pt
}

const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y)

/** İki parmağın önceki ve sonraki konumundan kaydırma + yakınlaştırma adımını hesaplar. */
export function pinchStep(before: readonly [Pt, Pt], after: readonly [Pt, Pt]): PinchStep {
  const c0 = mid(before[0], before[1])
  const c1 = mid(after[0], after[1])
  const d0 = dist(before[0], before[1])
  const d1 = dist(after[0], after[1])
  // Parmaklar üst üste ise (mesafe ~0) oran tanımsızdır: yakınlaştırma yok.
  const factor = d0 < 1 ? 1 : d1 / d0
  return { dx: c1.x - c0.x, dy: c1.y - c0.y, factor, center: c1 }
}
