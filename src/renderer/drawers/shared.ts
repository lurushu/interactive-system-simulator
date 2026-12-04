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

/** Sahne altındaki araç çubuğunun (sağ altta) kapladığı genişlik: açıklama bu alana taşmamalı. */
const LEGEND_RESERVED_RIGHT = 200
const LEGEND_LINE_HEIGHT = 15

/** Açıklamayı ' · ' ayraçlarından, sığacak şekilde satırlara böler (ölçüm `measure` ile). */
export function wrapLegend(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const parts = text.split(' · ')
  const lines: string[] = []
  let current = ''
  for (const part of parts) {
    const candidate = current ? `${current} · ${part}` : part
    if (current && measure(candidate) > maxWidth) {
      lines.push(current)
      current = part
    } else {
      current = candidate
    }
  }
  if (current) lines.push(current)
  return lines
}

/**
 * Sahne altı açıklaması: dar ekranda kesilmesin diye satırlara bölünür ve alttan yukarı dizilir.
 * Geniş ekranda tek satırdır; sağ alttaki araç çubuğuna taşmaz.
 */
export function drawLegend(
  ctx: CanvasRenderingContext2D,
  text: string,
  view: { width: number; height: number; theme: { muted: string } },
  x = 12,
): void {
  const size = 11
  ctx.font = `${size}px ${SANS_FONT}`
  const maxWidth = Math.max(view.width - x - 12 - LEGEND_RESERVED_RIGHT, 140)
  const lines = wrapLegend(text, maxWidth, (s) => ctx.measureText(s).width)
  lines.forEach((line, i) => {
    const y = view.height - 14 - (lines.length - 1 - i) * LEGEND_LINE_HEIGHT
    drawLabel(ctx, line, x, y, view.theme.muted, 'left', size)
  })
}
