import { describe, expect, it } from 'vitest'
import { buildSetupFile, parseSetupFile, replayCommands } from './setupFile'

describe('setupFile', () => {
  it('yazılan dosya geri okunur', () => {
    const file = buildSetupFile('raft', [{ type: 'crash', nodeId: 1 }])
    const parsed = parseSetupFile(JSON.stringify(file))
    expect(parsed).toEqual({ ok: true, file })
  })

  it.each([
    ['bozuk JSON', '{'],
    ['dizi', '[]'],
    ['yanlış uygulama', JSON.stringify({ app: 'x', version: 1, module: 'a', commands: [] })],
    ['modül yok', JSON.stringify({ app: 'interactive-system-simulator', version: 1, commands: [] })],
    ['komutlar dizi değil', JSON.stringify({ app: 'interactive-system-simulator', version: 1, module: 'a', commands: {} })],
    ['komutta type yok', JSON.stringify({ app: 'interactive-system-simulator', version: 1, module: 'a', commands: [{}] })],
    ['komut nesne değil', JSON.stringify({ app: 'interactive-system-simulator', version: 1, module: 'a', commands: ['x'] })],
  ])('%s reddedilir', (_name, text) => {
    expect(parseSetupFile(text)).toEqual({ ok: false, reason: 'invalid' })
  })

  it('bilinmeyen sürüm ayrı bir nedenle reddedilir', () => {
    const text = JSON.stringify({ app: 'interactive-system-simulator', version: 99, module: 'a', commands: [] })
    expect(parseSetupFile(text)).toEqual({ ok: false, reason: 'version' })
  })

  it('replayCommands geçersiz komutları atlar, kalanı uygular', () => {
    const applied: unknown[] = []
    const result = replayCommands(
      (c) => {
        if ((c as { type: string }).type === 'bad') throw new RangeError('x')
        applied.push(c)
      },
      [{ type: 'a' }, { type: 'bad' }, { type: 'b' }],
    )
    expect(result).toEqual({ applied: 2, skipped: 1 })
    expect(applied).toHaveLength(2)
  })
})
