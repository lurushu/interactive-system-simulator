/** Arayüzde sunulan simülasyon hızları. */
export const SPEEDS = [0.25, 0.5, 1, 2, 4] as const

/** Bir sonraki (direction=1) veya önceki (-1) hıza geçer; uçlarda yerinde kalır. */
export function stepSpeed(current: number, direction: 1 | -1): number {
  if (direction === 1) return SPEEDS.find((s) => s > current) ?? SPEEDS[SPEEDS.length - 1]
  return [...SPEEDS].reverse().find((s) => s < current) ?? SPEEDS[0]
}
