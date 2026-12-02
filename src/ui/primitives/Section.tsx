import type { ReactNode } from 'react'

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-white/5 px-5 py-5 last:border-b-0">
      <h2 className="mb-3.5 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">{title}</h2>
      {children}
    </section>
  )
}
