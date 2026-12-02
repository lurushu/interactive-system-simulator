interface Option<T> {
  value: T
  label: string
}

interface SegmentedControlProps<T extends string | number> {
  options: readonly Option<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
  /** Verilirse seçenekler bu kadar eşit sütunlu bir ızgaraya dizilir (varsayılan: tek satır, gerekirse sarar). */
  columns?: number
}

/** Tek seçimli, birleşik düğme grubu (iOS tarzı): seçili parça vurgulanır. */
export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  className = '',
  columns,
}: SegmentedControlProps<T>) {
  return (
    <div
      className={`${columns ? 'grid' : 'flex flex-wrap'} gap-0.5 rounded-lg bg-slate-800/60 p-0.5 ring-1 ring-inset ring-white/5 ${className}`}
      style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
    >
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(o.value)}
            className={`flex-1 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              selected ? 'bg-slate-700 text-slate-50 shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
