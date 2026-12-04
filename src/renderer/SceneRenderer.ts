import { createTranslator, type Lang, type Translate } from '@/i18n'
import { pinchStep, type Pt } from './pinch'
import { Camera, type Insets, type Rect } from './Camera'
import { FrameStats } from './FrameStats'
import { SANS_FONT } from './drawers/shared'
import { gridLayout } from './grid'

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
  /** Seçili dile çeviri: canvas içi yazılar bununla yazılır. */
  t: Translate
}

/**
 * Bir modülün sahnesini çizen, durumsuz çizici. Method sözdizimi bilerek seçildi (bkz. AnyModuleView).
 *
 * `draw` DÜNYA koordinatlarında çizer ve canvas boyutundan bağımsız, sabit bir yerleşim kullanır:
 * kamera onu ekrana yerleştirir. `getBounds` bu yerleşimin kapladığı dikdörtgeni bildirir; renderer
 * diyagramı bu dikdörtgene göre sahneye sığdırır.
 * `drawOverlay` EKRAN koordinatlarında çizer (başlık, açıklama, gösterge): kamera etkilemez.
 */
export interface SceneDrawer<TSnapshot> {
  draw(ctx: CanvasRenderingContext2D, snapshot: TSnapshot, view: SceneView): void
  /** Diyagramın dünya koordinatındaki sınırları. Boş sahne için null. Yoksa tüm sahne varsayılır. */
  getBounds?(snapshot: TSnapshot, view: SceneView): Rect | null
  drawOverlay?(ctx: CanvasRenderingContext2D, snapshot: TSnapshot, view: SceneView): void
}

export interface SceneRendererOptions {
  /** Başlangıç dili (yoksa Türkçe). Sonradan `setLang` ile değişir. */
  lang?: Lang
  /** FPS ve çizim süresini köşede gösterir. */
  showStats?: boolean
}

/** Tekerlek bir adımda yaklaşık %10-15 yakınlaştırır. */
const WHEEL_ZOOM_SPEED = 0.0015
/** Araç çubuğundaki +/- düğmelerinin çarpanı. */
export const BUTTON_ZOOM_FACTOR = 1.25
/** Sığdırırken ayrılan boşluklar: üstte başlık/açıklama, altta gösterge ve araç çubuğu. */
const FIT_INSETS: Insets = { top: 72, right: 32, bottom: 56, left: 32 }
/** Araç çubuğunun kapladığı genişlik: kamera ipucu bunun soluna yazılır. */
const TOOLBAR_RESERVED_WIDTH = 190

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
 * Canvas'ın boyutunu, DPI ölçeklemesini, kamerayı ve çizici çağrısını yönetir. React'ten bağımsızdır.
 *
 * Kamera iki modda çalışır:
 *  - Otomatik sığdırma (varsayılan): her karede diyagram sahneye ortalanıp sığdırılır; pencere
 *    boyutu veya diyagram büyüklüğü (ör. B-Tree büyüyünce) değişse de takip eder.
 *  - Elle: kullanıcı sürükleyince/tekerlekle yakınlaştırınca otomatik sığdırma kapanır;
 *    `fit()` veya çift tıklama onu geri açar.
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
  private t: Translate
  private lastSnapshot: unknown = null
  /** Ekrandaki parmaklar/işaretçiler (clientX/Y). Biri kaydırır, ikisi yakınlaştırır (pinch). */
  private pointers = new Map<number, Pt>()
  private autoFit = true
  private gridVisible = true

  constructor(canvas: HTMLCanvasElement, drawer: SceneDrawer<unknown>, options: SceneRendererOptions = {}) {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D bağlamı alınamadı')
    this.canvas = canvas
    this.ctx = ctx
    this.drawer = drawer
    this.showStats = options.showStats ?? false
    this.t = createTranslator(options.lang ?? 'tr')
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
    canvas.addEventListener('dblclick', this.fit)
    canvas.style.cursor = 'grab'
  }

  /** Runner her kare ürettiğinde çağrılır. */
  render(snapshot: unknown): void {
    this.lastSnapshot = snapshot
    const start = performance.now()
    this.redraw()
    this.stats.record(start, performance.now() - start)
  }

  /** Diyagramı sahneye sığdırır ve otomatik sığdırmayı yeniden açar. */
  fit = (): void => {
    this.autoFit = true
    this.redraw()
  }

  /** Sahnenin merkezi etrafında yakınlaştırır/uzaklaştırır (araç çubuğu düğmeleri için). */
  zoomBy(factor: number): void {
    const { width, height } = this.canvas.getBoundingClientRect()
    this.autoFit = false
    this.camera.zoomAt(width / 2, height / 2, factor)
    this.redraw()
  }

  /** Dil değişince canvas yazılarını anında yeniler (simülasyon duraklatılmış olsa da). */
  setLang(lang: Lang): void {
    this.t = createTranslator(lang)
    this.redraw()
  }

  setGridVisible(visible: boolean): void {
    this.gridVisible = visible
    this.redraw()
  }

  dispose(): void {
    this.observer.disconnect()
    const { canvas } = this
    canvas.removeEventListener('wheel', this.onWheel)
    canvas.removeEventListener('pointerdown', this.onPointerDown)
    canvas.removeEventListener('pointermove', this.onPointerMove)
    canvas.removeEventListener('pointerup', this.onPointerEnd)
    canvas.removeEventListener('pointercancel', this.onPointerEnd)
    canvas.removeEventListener('dblclick', this.fit)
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
    const view = { width, height, theme: this.theme, t: this.t }

    if (this.autoFit) {
      // Çizici sınır bildirmezse (veya sahne boşsa) tüm sahne varsayılır.
      const bounds = this.drawer.getBounds?.(this.lastSnapshot, view) ?? { x: 0, y: 0, width, height }
      this.camera.fitToView(bounds, view, FIT_INSETS)
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)
    if (this.gridVisible) this.drawGrid(width, height)

    ctx.save()
    this.camera.apply(ctx)
    this.drawer.draw(ctx, this.lastSnapshot, view)
    ctx.restore()

    this.drawer.drawOverlay?.(ctx, this.lastSnapshot, view)
    if (this.showStats) this.drawStats(width)
    if (!this.autoFit) this.drawCameraHint(width, height)
  }

  /** Dünya koordinatına sabit noktalı arka plan; kamerayla birlikte kayar ve ölçeklenir. */
  private drawGrid(width: number, height: number): void {
    const { ctx } = this
    const { step, offsetX, offsetY } = gridLayout(this.camera)
    ctx.beginPath()
    for (let x = offsetX; x < width; x += step) {
      for (let y = offsetY; y < height; y += step) ctx.rect(x - 0.75, y - 0.75, 1.5, 1.5)
    }
    ctx.fillStyle = this.theme.border
    ctx.fill()
  }

  private drawStats(width: number): void {
    const { ctx, theme, stats } = this
    ctx.font = '11px ui-monospace, monospace'
    ctx.fillStyle = theme.muted
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText(this.t('scene.stats', { fps: stats.fps.toFixed(0), ms: stats.renderMs.toFixed(2) }), width - 12, 14)
  }

  private drawCameraHint(width: number, height: number): void {
    const { ctx, theme } = this
    ctx.font = `11px ${SANS_FONT}`
    ctx.fillStyle = theme.muted
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText(this.t('scene.cameraHint', { zoom: Math.round(this.camera.zoom * 100) }), width - TOOLBAR_RESERVED_WIDTH, height - 14)
  }

  // ── kamera etkileşimi ──────────────────────────────────────────

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault()
    this.autoFit = false
    this.camera.zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * WHEEL_ZOOM_SPEED))
    this.redraw()
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    this.canvas.setPointerCapture(e.pointerId)
    this.canvas.style.cursor = 'grabbing'
  }

  private onPointerMove = (e: PointerEvent): void => {
    const previous = this.pointers.get(e.pointerId)
    if (!previous) return
    const next = { x: e.clientX, y: e.clientY }
    if (next.x === previous.x && next.y === previous.y) return

    if (this.pointers.size === 1) {
      this.camera.panBy(next.x - previous.x, next.y - previous.y)
    } else if (this.pointers.size === 2) {
      const before = [...this.pointers.values()] as [Pt, Pt]
      this.pointers.set(e.pointerId, next)
      const after = [...this.pointers.values()] as [Pt, Pt]
      const step = pinchStep(before, after)
      const rect = this.canvas.getBoundingClientRect()
      this.camera.panBy(step.dx, step.dy)
      this.camera.zoomAt(step.center.x - rect.left, step.center.y - rect.top, step.factor)
    } else {
      return // 3+ parmak: yok say
    }
    this.autoFit = false
    this.pointers.set(e.pointerId, next)
    this.redraw()
  }

  private onPointerEnd = (e: PointerEvent): void => {
    if (!this.pointers.delete(e.pointerId)) return
    if (this.pointers.size === 0) this.canvas.style.cursor = 'grab'
  }
}
