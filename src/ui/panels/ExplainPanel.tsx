import { explanationFor } from '@/modules/explain'
import { useT } from '../hooks/useT'

/** Modülün kısa anlatımı: nasıl çalışır, nelere bakmalı, ne denemeli. Açılır/kapanır. */
export function ExplainPanel({ moduleId }: { moduleId: string }) {
  const t = useT()
  const text = explanationFor(moduleId)
  if (!text) return null
  const rows = [
    { label: t('explain.how'), body: t(text.how) },
    { label: t('explain.watch'), body: t(text.watch) },
    { label: t('explain.try'), body: t(text.try) },
  ]
  return (
    <details>
      <summary className="cursor-pointer select-none text-xs text-slate-500 hover:text-slate-300">{t('explain.title')}</summary>
      <dl className="mt-3 flex flex-col gap-3">
        {rows.map((row) => (
          <div key={row.label}>
            <dt className="text-[11px] font-medium uppercase tracking-[0.1em] text-slate-500">{row.label}</dt>
            <dd className="mt-1 text-[13px] leading-relaxed text-slate-300">{row.body}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}
