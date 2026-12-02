export const MIN_ZOOM = 0.25
export const MAX_ZOOM = 4

/**
 * Sahnenin kaydırma (pan) ve yakınlaştırma (zoom) durumu. Ekran koordinatı = dünya × zoom + (x, y).
 * Çizicilere dokunmaz: renderer, çizici çağrılmadan önce `apply` ile dönüşümü uygular.
 */
export class Camera {
  x = 0
  y = 0
  zoom = 1

  apply(ctx: CanvasRenderingContext2D): void {
    ctx.translate(this.x, this.y)
    ctx.scale(this.zoom, this.zoom)
  }

  panBy(dx: number, dy: number): void {
    this.x += dx
    this.y += dy
  }

  /** (px, py) ekran noktasının altındaki dünya noktası yerinde kalacak şekilde yakınlaştırır. */
  zoomAt(px: number, py: number, factor: number): void {
    const next = Math.min(Math.max(this.zoom * factor, MIN_ZOOM), MAX_ZOOM)
    const k = next / this.zoom
    this.x = px - (px - this.x) * k
    this.y = py - (py - this.y) * k
    this.zoom = next
  }

  reset(): void {
    this.x = 0
    this.y = 0
    this.zoom = 1
  }

  get isDefault(): boolean {
    return this.x === 0 && this.y === 0 && this.zoom === 1
  }

  toWorld(px: number, py: number): { x: number; y: number } {
    return { x: (px - this.x) / this.zoom, y: (py - this.y) / this.zoom }
  }
}
