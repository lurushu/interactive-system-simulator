/** Birden fazla modül çiziciinin paylaştığı küçük çizim yardımcıları. */

export interface Point {
  x: number
  y: number
}

export const lerp = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
})

export function drawLink(ctx: CanvasRenderingContext2D, a: Point, b: Point, color: string, dashed = false): void {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5
  if (dashed) ctx.setLineDash([4, 5])
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.stroke()
  ctx.restore()
}

/** Canvas yazı tipi: arayüzle aynı (Inter), yüklenmediyse sistem yazı tipi. */
export const SANS_FONT = '"Inter Variable", system-ui, -apple-system, "Segoe UI", sans-serif'

export function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  align: CanvasTextAlign = 'center',
  size = 12,
): void {
  ctx.fillStyle = color
  ctx.font = `${size}px ${SANS_FONT}`
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x, y)
}
