interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  /** Etiketin yanında gösterilen değer metni. */
  valueText: string
  onChange: (value: number) => void
}

export function Slider({ label, value, min, max, step = 1, valueText, onChange }: SliderProps) {
  return (
    <label className="block">
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-slate-300">{label}</span>
        <span className="tabular-nums text-sky-300">{valueText}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-sky-400"
      />
    </label>
  )
}
