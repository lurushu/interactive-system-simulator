import type { Simulation } from './Simulation'
import type { LogEvent, Metric } from './types'

/**
 * Karşılaştırma modu: iki bağımsız simülasyon örneği, tek sanal saatle ilerler.
 * Pair kendisi runner'ın ilerlettiği şeydir (tick/reset her ikisine); UI ise her tarafa
 * `side()` ile bir görünüm alır.
 *
 * Komut yönlendirme: "taraf başına" komutlar (algoritma/strateji seçimi) yalnızca o tarafa gider;
 * diğerleri (trafik, hız, ani yük, sunucu sağlığı) iki tarafa birden gider. Böylece taraflar
 * yalnızca seçilen algoritmada farklılaşır; aynı tohum + aynı komutlar = aynı gelen trafik.
 */
export class SimPair<TSnapshot, TCommand> {
  readonly a: Simulation<TSnapshot, TCommand>
  readonly b: Simulation<TSnapshot, TCommand>
  private readonly isPerSide: (command: TCommand) => boolean

  constructor(
    a: Simulation<TSnapshot, TCommand>,
    b: Simulation<TSnapshot, TCommand>,
    isPerSide: (command: TCommand) => boolean,
  ) {
    this.a = a
    this.b = b
    this.isPerSide = isPerSide
  }

  tick(dt: number): void {
    this.a.tick(dt)
    this.b.tick(dt)
  }

  reset(): void {
    this.a.reset()
    this.b.reset()
  }

  /** Bir tarafın Simulation görünümü: komutları yönlendirir, geri kalanını o tarafa devreder. */
  side(which: 'a' | 'b'): Simulation<TSnapshot, TCommand> {
    const own = which === 'a' ? this.a : this.b
    return {
      tick: (dt: number) => own.tick(dt),
      reset: () => own.reset(),
      getSnapshot: () => own.getSnapshot(),
      getMetrics: (): Metric[] => own.getMetrics(),
      onEvent: (listener: (event: LogEvent) => void) => own.onEvent(listener),
      dispatch: (command: TCommand) => {
        if (this.isPerSide(command)) own.dispatch(command)
        else {
          this.a.dispatch(command)
          this.b.dispatch(command)
        }
      },
    }
  }
}
