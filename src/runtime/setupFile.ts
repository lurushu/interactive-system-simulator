/** Dışa aktarılan kurulum dosyası: modül + o modüle gönderilmiş komutlar. */
export interface SetupFile {
  app: typeof APP_ID
  version: typeof VERSION
  module: string
  commands: Record<string, unknown>[]
}

export const APP_ID = 'interactive-system-simulator'
export const VERSION = 1
/** İçe aktarılabilecek en büyük dosya (bayt): beklenmedik büyük dosyaları baştan reddeder. */
export const MAX_FILE_BYTES = 256 * 1024

export function buildSetupFile(module: string, commands: readonly unknown[]): SetupFile {
  return { app: APP_ID, version: VERSION, module, commands: commands as Record<string, unknown>[] }
}

export type ParseResult = { ok: true; file: SetupFile } | { ok: false; reason: 'invalid' | 'version' }

/** Metni doğrular. Komutların içeriğini modül kendi `dispatch`'inde doğrular; burada yalnızca biçim denetlenir. */
export function parseSetupFile(text: string): ParseResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, reason: 'invalid' }
  }
  if (typeof data !== 'object' || data === null) return { ok: false, reason: 'invalid' }
  const o = data as Record<string, unknown>
  if (o.app !== APP_ID || typeof o.module !== 'string' || !Array.isArray(o.commands)) return { ok: false, reason: 'invalid' }
  if (o.version !== VERSION) return { ok: false, reason: 'version' }
  const commands = o.commands
  const wellFormed = commands.every((c) => typeof c === 'object' && c !== null && !Array.isArray(c) && typeof (c as Record<string, unknown>).type === 'string')
  if (!wellFormed) return { ok: false, reason: 'invalid' }
  return { ok: true, file: { app: APP_ID, version: VERSION, module: o.module, commands: commands as Record<string, unknown>[] } }
}

/** Komutları sırayla uygular; geçersiz olanları atlar ve sayısını döner. */
export function replayCommands(dispatch: (command: never) => void, commands: readonly Record<string, unknown>[]): { applied: number; skipped: number } {
  let applied = 0
  let skipped = 0
  for (const command of commands) {
    try {
      dispatch(command as never)
      applied++
    } catch {
      skipped++
    }
  }
  return { applied, skipped }
}
