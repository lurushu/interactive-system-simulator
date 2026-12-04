import { useEffect, useRef, useState } from 'react'
import { useT } from '../hooks/useT'
import { Button } from '../primitives/Button'

/** Geçerli modül + senaryo bağlantısını panoya kopyalar. Pano erişilemezse bağlantı seçili bir alanda gösterilir. */
export function ShareButton() {
  const t = useT()
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setState('copied')
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setState('idle'), 2000)
    } catch {
      setState('manual')
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button onClick={copy} className="w-full">
        {state === 'copied' ? t('share.copied') : t('share.copy')}
      </Button>
      {state === 'manual' && (
        <input
          readOnly
          autoFocus
          value={window.location.href}
          onFocus={(e) => e.currentTarget.select()}
          className="w-full rounded-lg bg-slate-900 px-2 py-1.5 text-xs text-slate-300 ring-1 ring-inset ring-white/10"
        />
      )}
      <p className="text-xs leading-relaxed text-slate-500">{t('share.note')}</p>
    </div>
  )
}
