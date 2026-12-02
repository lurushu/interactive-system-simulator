export const MIN_ZOOM = 0.1
export const MAX_ZOOM = 4
/** Sığdırma (fit) küçük diyagramları bundan fazla büyütmez; yoksa yazılar devleşir. */
export const MAX_FIT_ZOOM = 1.6

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

/** Sahnenin kenarlarında diyagrama kapatılmayan boşluklar (başlık, araç çubuğu için). */
export interface Insets {
  top: number
  right: number
  bottom: number
  left: number
}

const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 }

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

  /**
   * `bounds` (dünya koordinatı) dikdörtgenini, kenar boşlukları (`insets`) düşülmüş görünür alana
   * sığacak en büyük yakınlaştırmayla ve ortalanmış olarak gösterir.
   * Geçersiz (sıfır boyutlu) sınır ya da sığacak yer yoksa kamerayı sıfırlar.
   */
  fitToView(bounds: Rect, viewport: { width: number; height: number }, insets: Insets = NO_INSETS, maxZoom = MAX_FIT_ZOOM): void {
    const availW = viewport.width - insets.left - insets.right
    const availH = viewport.height - insets.top - insets.bottom
    if (bounds.width <= 0 || bounds.height <= 0 || availW <= 0 || availH <= 0) {
      this.reset()
      return
    }
    const zoom = Math.min(Math.max(Math.min(availW / bounds.width, availH / bounds.height), MIN_ZOOM), maxZoom)
    this.zoom = zoom
    this.x = insets.left + (availW - bounds.width * zoom) / 2 - bounds.x * zoom
    this.y = insets.top + (availH - bounds.height * zoom) / 2 - bounds.y * zoom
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
