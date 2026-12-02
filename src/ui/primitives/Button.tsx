import type { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Seçili / açık durumu vurgular. */
  active?: boolean
}

export function Button({ active = false, className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-md border px-3 py-1.5 text-sm transition-colors disabled:opacity-40 ${
        active
          ? 'border-sky-400/50 bg-sky-400/10 text-sky-300'
          : 'border-slate-700 text-slate-300 hover:bg-slate-800'
      } ${className}`}
    />
  )
}
