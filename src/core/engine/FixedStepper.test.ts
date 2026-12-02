import { describe, expect, it } from 'vitest'
import { FixedStepper } from './FixedStepper'

describe('FixedStepper', () => {
  it('birikmiş süreyi sabit adımlara böler', () => {
    const stepper = new FixedStepper(0.1)
    const calls: number[] = []
    expect(stepper.advance(0.35, (s) => calls.push(s))).toBe(3)
    expect(calls).toEqual([0.1, 0.1, 0.1])
  })

  it('artan süreyi sonraki çağrıya taşır', () => {
    const stepper = new FixedStepper(0.1)
    expect(stepper.advance(0.06, () => {})).toBe(0)
    expect(stepper.advance(0.06, () => {})).toBe(1)
  })

  it('adım sınırını aşınca fazlalığı atar', () => {
    const stepper = new FixedStepper(0.1, 3)
    expect(stepper.advance(10, () => {})).toBe(3)
    expect(stepper.advance(0.05, () => {})).toBe(0)
  })

  it('geçersiz adım boyutunu reddeder', () => {
    expect(() => new FixedStepper(0)).toThrow(RangeError)
  })
})
