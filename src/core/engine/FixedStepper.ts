/**
 * Değişken kare sürelerini sabit adımlara böler. Böylece simülasyon,
 * ekran hızından bağımsız ve deterministik ilerler.
 */
export class FixedStepper {
  readonly stepSize: number
  private readonly maxStepsPerAdvance: number
  private accumulator = 0

  /**
   * @param stepSize Bir tick'in süresi (saniye), ör. 1/60.
   * @param maxStepsPerAdvance Tek çağrıda en fazla kaç adım atılır. Aşılırsa artan süre atılır
   *   (yavaş cihazda "ölüm sarmalı" olmasın diye).
   */
  constructor(stepSize: number, maxStepsPerAdvance = 10) {
    if (!(stepSize > 0)) throw new RangeError(`Geçersiz adım: ${stepSize}`)
    this.stepSize = stepSize
    this.maxStepsPerAdvance = maxStepsPerAdvance
  }

  /** `dt` saniye ekler, birikenle kadar `onStep(stepSize)` çağırır. Atılan adım sayısını döner. */
  advance(dt: number, onStep: (stepSize: number) => void): number {
    this.accumulator += dt
    let steps = 0
    while (this.accumulator >= this.stepSize && steps < this.maxStepsPerAdvance) {
      onStep(this.stepSize)
      this.accumulator -= this.stepSize
      steps++
    }
    if (steps === this.maxStepsPerAdvance) this.accumulator = 0
    return steps
  }

  reset(): void {
    this.accumulator = 0
  }
}
