/** Izgara noktaları arasındaki dünya mesafesi. */
export const GRID_STEP = 24
/** Ekranda noktalar bundan sık olursa aralık ikiye katlanır (uzaklaşınca karmaşa olmasın). */
export const MIN_SCREEN_STEP = 14

export interface GridLayout {
  /** Ekran pikseli cinsinden nokta aralığı. */
  step: number
  /** İlk noktanın ekrandaki konumu (0 ≤ offset < step). */
  offsetX: number
  offsetY: number
}

/**
 * Noktalı ızgarayı kamerayla birlikte hareket ettirir: noktalar dünya koordinatında sabittir,
 * yakınlaşınca seyrekleşir, uzaklaşınca (aralık katlanarak) sıklığı korur.
 */
export function gridLayout(camera: { x: number; y: number; zoom: number }): GridLayout {
  let step = GRID_STEP * camera.zoom
  while (step < MIN_SCREEN_STEP) step *= 2
  const mod = (v: number) => ((v % step) + step) % step
  return { step, offsetX: mod(camera.x), offsetY: mod(camera.y) }
}
