import { Camera } from './Camera'
import { FrameStats } from './FrameStats'

/** Canvas çizicilerinin kullandığı renkler. Değerler styles/index.css'teki CSS değişkenlerinden okunur. */
export interface SceneTheme {
  bg: string
  surface: string
  border: string
  text: string
  muted: string
  accent: string
  ok: string
  drop: string
  queued: string
}

export interface SceneView {
  /** CSS piksel cinsinden sahne boyutu. */
  width: number
  height: number
  theme: SceneTheme
}

/**
 * Bir modülün sahnesini çizen, durumsuz çizici. Method sözdizimi bilerek seçildi (bkz. AnyModuleView).
 *
 * `draw` dünya koordinatlarında çizer: kullanıcı kaydırıp yakınlaştırınca bu katman hareket eder.
 * `drawOverlay` ekran koordinatlarında çizer (başlık, açıklama, gösterge): kamera etkilemez.
 */
export interface SceneDrawer<TSnapshot> {
  draw(ctx: CanvasRenderingContext2D, snapshot: TSnapshot, view: SceneView): void
  drawOverlay?(ctx: CanvasRenderingContext2D, snapshot: TSnapshot, view: SceneView): void
}

export interface SceneRendererOptions {
  /** FPS ve çizim süresini köşede gösterir. */
  showStats?: boolean
}

/** Tekerlek bir adımda yaklaşık %10-15 yakınlaştırır. */
const WHEEL_ZOOM_SPEED = 0.0015

function readTheme(): SceneTheme {
  const styles = getComputedStyle(document.documentElement)
  const get = (name: string) => styles.getPropertyValue(name).trim()
  return {
    bg: get('--bg'),
    surface: get('--surface'),
    border: get('--border'),
    text: get('--text'),
    muted: get('--muted'),
    accent: get('--accent'),
    ok: get('--ok'),
    drop: get('--drop'),
    queued: get('--queued'),
  }
}

/**
 * Canvas'ın boyutunu, DPI ölçeklemesini, kamerayı (sürükle = kaydır, tekerlek = yakınlaştır,
 * çift tıkla = sıfırla) ve çizici çağrısını yönetir. React'ten bağımsızdır.
 */
export class SceneRenderer {
  readonly camera = new Camera()
  readonly stats = new FrameStats()
  private readonly canvas: HTMLCanvasElement
  private readonly ctx: CanvasRenderingContext2D
  private readonly drawer: SceneDrawer<unknown>
  private readonly theme = readTheme()
  private readonly observer: ResizeObserver
  private readonly showStats: boolean
  private lastSnapshot: unknown = null
  private dragging: { id: number; x: number; y: number } | null = null

  constructor(canvas: HTMLCanvasElement, drawer: SceneDrawer<unknown>, options: SceneRendererOptions = {}) {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D bağlamı alınamadı')
    this.canvas = canvas
    this.ctx = ctx
    this.drawer = drawer
    this.showStats = options.showStats ?? false
    this.resize()
    // Boyut değişince canvas silinir; son durumu yeniden çiz (simülasyon duraklatılmış olsa da).
    this.observer = new ResizeObserver(() => {
      this.resize()
      this.redraw()
    })
    this.observer.observe(canvas)

    canvas.addEventListener('wheel', this.onWheel, { passive: false })
    canvas.addEventListener('pointerdown', this.onPointerDown)
    canvas.addEventListener('pointermove', this.onPointerMove)
    canvas.addEventListener('pointerup', this.onPointerEnd)
    canvas.addEventListener('pointercancel', this.onPointerEnd)
    canvas.addEventListener('dblclick', this.onDoubleClick)
    canvas.style.cursor = 'grab'
  }

  /** Runner her kare ürettiğinde çağrılır. */
  render(snapshot: unknown): void {
    this.lastSnapshot = snapshot
    const start = performance.now()
    this.redraw()
    this.stats.record(start, performance.now() - start)
  }

  dispose(): void {
    this.observer.disconnect()
    const { canvas } = this
    canvas.removeEventListener('wheel', this.onWheel)
    canvas.removeEventListener('pointerdown', this.onPointerDown)
    canvas.removeEventListener('pointermove', this.onPointerMove)
    canvas.removeEventListener('pointerup', this.onPointerEnd)
    canvas.removeEventListener('pointercancel', this.onPointerEnd)
    canvas.removeEventListener('dblclick', this.onDoubleClick)
    canvas.style.cursor = ''
    this.ctx.setTransform(1, 0, 0, 1, 0, 0)
    this.ctx.clearRect(0, 0, canvas.width, canvas.height)
  }

  private resize(): void {
    const dpr = window.devicePixelRatio || 1
    const { width, height } = this.canvas.getBoundingClientRect()
    this.canvas.width = Math.round(width * dpr)
    this.canvas.height = Math.round(height * dpr)
  }

  private redraw(): void {
    if (this.lastSnapshot === null) return
    const dpr = window.devicePixelRatio || 1
    const { width, height } = this.canvas.getBoundingClientRect()
    const { ctx } = this
    const view = { width, height, theme: this.theme }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)

    ctx.save()
    this.camera.apply(ctx)
    this.drawer.draw(ctx, this.lastSnapshot, view)
    ctx.restore()

    this.drawer.drawOverlay?.(ctx, this.lastSnapshot, view)
    if (this.showStats) this.drawStats(width)
    if (!this.camera.isDefault) this.drawCameraHint(height)
  }

  private drawStats(width: number): void {
    const { ctx, theme, stats } = this
    ctx.font = '11px ui-monospace, monospace'
    ctx.fillStyle = theme.muted
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText(`${stats.fps.toFixed(0)} fps · çizim ${stats.renderMs.toFixed(2)} ms`, width - 12, 14)
  }

  private drawCameraHint(height: number): void {
    const { ctx, theme } = this
    ctx.font = '11px system-ui, sans-serif'
    ctx.fillStyle = theme.muted
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText(`${Math.round(this.camera.zoom * 100)}% · çift tıkla: sıfırla`, this.canvas.getBoundingClientRect().width - 12, height - 14)
  }

  // ── kamera etkileşimi ──────────────────────────────────────────

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault()
    this.camera.zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * WHEEL_ZOOM_SPEED))
    this.redraw()
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.dragging = { id: e.pointerId, x: e.clientX, y: e.clientY }
    this.canvas.setPointerCapture(e.pointerId)
    this.canvas.style.cursor = 'grabbing'
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.dragging || this.dragging.id !== e.pointerId) return
    this.camera.panBy(e.clientX - this.dragging.x, e.clientY - this.dragging.y)
    this.dragging.x = e.clientX
    this.dragging.y = e.clientY
    this.redraw()
  }

  private onPointerEnd = (e: PointerEvent): void => {
    if (this.dragging?.id !== e.pointerId) return
    this.dragging = null
    this.canvas.style.cursor = 'grab'
  }

  private onDoubleClick = (): void => {
    this.camera.reset()
    this.redraw()
  }
}
