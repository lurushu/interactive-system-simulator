import { useRef, useState } from 'react'
import type { ModuleRuntime } from '@/modules/useModuleRuntime'
import { buildSetupFile, MAX_FILE_BYTES, parseSetupFile, replayCommands } from '@/runtime/setupFile'
import { useT } from '../hooks/useT'
import { Button } from '../primitives/Button'

type Status = { kind: 'ok' | 'error'; text: string } | null

/** Kurulumu (modül + gönderilen komutlar) JSON dosyası olarak indirir; aynı modülde geri yükler. */
export function SetupFileControls({ runtime, onImported }: { runtime: ModuleRuntime; onImported: () => void }) {
  const t = useT()
  const input = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>(null)
  const commands = runtime.recorder?.commands ?? null
  const canExport = commands !== null && commands.length > 0

  const exportFile = () => {
    if (!commands) return
    const blob = new Blob([JSON.stringify(buildSetupFile(runtime.view.id, commands), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${runtime.view.id}-setup.json`
    a.click()
    URL.revokeObjectURL(url)
    setStatus({ kind: 'ok', text: t('setup.exported', { count: commands.length }) })
  }

  const importFile = async (file: File) => {
    if (file.size > MAX_FILE_BYTES) return setStatus({ kind: 'error', text: t('setup.tooLarge') })
    const parsed = parseSetupFile(await file.text())
    if (!parsed.ok) return setStatus({ kind: 'error', text: t(parsed.reason === 'version' ? 'setup.badVersion' : 'setup.invalid') })
    if (parsed.file.module !== runtime.view.id) {
      return setStatus({ kind: 'error', text: t('setup.wrongModule', { module: parsed.file.module }) })
    }
    runtime.runner.reset()
    const { applied, skipped } = replayCommands((c) => runtime.sim.dispatch(c), parsed.file.commands)
    onImported()
    setStatus({ kind: skipped > 0 ? 'error' : 'ok', text: t('setup.imported', { applied, skipped }) })
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-1.5">
        <Button disabled={!canExport} onClick={exportFile} title={commands === null ? t('setup.unavailable') : undefined}>
          {t('setup.export')}
        </Button>
        <Button disabled={!runtime.recorder} onClick={() => input.current?.click()}>
          {t('setup.import')}
        </Button>
      </div>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void importFile(file)
        }}
      />
      {!runtime.recorder && <p className="text-xs text-slate-500">{t('setup.compareOff')}</p>}
      {status && (
        <p role="status" className={`text-xs ${status.kind === 'error' ? 'text-red-300' : 'text-emerald-300'}`}>
          {status.text}
        </p>
      )}
      <p className="text-xs leading-relaxed text-slate-500">{t('setup.note')}</p>
    </div>
  )
}
