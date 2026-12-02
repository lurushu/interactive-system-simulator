/**
 * Sanal zaman. Gerçek süreyi (rAF farkı) hız çarpanı ve duraklatmayla
 * simülasyon süresine çevirir. Gerçek saate kendisi dokunmaz; süreyi dışarıdan alır.
 */
export class Clock {
  /** Başlangıçtan beri geçen sanal süre (saniye). */
  time = 0
  paused = false
  private _speed = 1

  get speed(): number {
    return this._speed
  }

  set speed(value: number) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`Geçersiz hız: ${value}`)
    }
    this._speed = value
  }

  /** Gerçek `realDt` saniyeyi sanal süreye çevirir ve `time`'a ekler. Duraklatılmışsa 0 döner. */
  advance(realDt: number): number {
    if (this.paused) return 0
    const simDt = realDt * this._speed
    this.time += simDt
    return simDt
  }

  reset(): void {
    this.time = 0
  }
}
