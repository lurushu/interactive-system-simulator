/**
 * Kare hızı (FPS) ve çizim süresi için üstel hareketli ortalama.
 * Tarayıcıda performansı ölçmek içindir (`?perf` ile sahnede gösterilir).
 */
export class FrameStats {
  fps = 0
  /** Çizici çağrılarının JS tarafındaki süresi (ms). GPU rasterizasyonunu içermez. */
  renderMs = 0
  private lastFrameAt: number | null = null
  private readonly smoothing: number

  constructor(smoothing = 0.1) {
    this.smoothing = smoothing
  }

  /** Bir kare çizildiğinde çağrılır: `now` ve çizim süresi milisaniye. */
  record(now: number, renderMs: number): void {
    if (this.lastFrameAt !== null && now > this.lastFrameAt) {
      const instantFps = 1000 / (now - this.lastFrameAt)
      this.fps = this.fps === 0 ? instantFps : this.fps + (instantFps - this.fps) * this.smoothing
    }
    this.renderMs = this.renderMs === 0 ? renderMs : this.renderMs + (renderMs - this.renderMs) * this.smoothing
    this.lastFrameAt = now
  }
}
