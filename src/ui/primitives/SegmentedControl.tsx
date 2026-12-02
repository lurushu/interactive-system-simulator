import { Button } from './Button'

interface Option<T> {
  value: T
  label: string
}

interface SegmentedControlProps<T extends string | number> {
  options: readonly Option<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
}

/** Tek seçimli düğme grubu. */
export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  className = '',
}: SegmentedControlProps<T>) {
  return (
    <div className={`flex flex-wrap gap-1 ${className}`}>
      {options.map((o) => (
        <Button key={o.value} active={o.value === value} onClick={() => onChange(o.value)} className="px-2 py-1 text-xs">
          {o.label}
        </Button>
      ))}
    </div>
  )
}
