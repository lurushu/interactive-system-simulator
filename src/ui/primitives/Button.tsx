import type { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Seçili / açık durumu vurgular. */
  active?: boolean
}

/** Çerçevesiz, dolgulu düğme; seçili durum vurgu rengiyle ince halka alır. */
export function Button({ active = false, className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 ${
        active
          ? 'bg-sky-400/15 text-sky-200 ring-1 ring-inset ring-sky-400/40'
          : 'bg-slate-800/70 text-slate-300 ring-1 ring-inset ring-white/5 hover:bg-slate-800 hover:text-slate-100'
      } ${className}`}
    />
  )
}
