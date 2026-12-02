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
  const percent = max === min ? 0 : ((value - min) / (max - min)) * 100
  return (
    <label className="block">
      <div className="mb-1.5 flex items-baseline justify-between text-[13px]">
        <span className="text-slate-300">{label}</span>
        <span className="text-xs tabular-nums text-slate-400">{valueText}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        // Dolu kısmı vurgu renginde göstermek için iz arka planı değere göre ayarlanır.
        style={{
          background: `linear-gradient(to right, var(--accent) ${percent}%, #2f2f36 ${percent}%) center / 100% 3px no-repeat`,
          borderRadius: 999,
        }}
      />
    </label>
  )
}
