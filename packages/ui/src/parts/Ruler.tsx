import { type CSSProperties, useId } from 'react'

interface Props {
  label: string
  value: number
  min: number
  max: number
  step?: number
  /** How the value reads aloud and on screen, such as "7 h". */
  read: string
  onChange(value: number): void
}

/** A slider drawn as a measuring scale, with one tick for each whole unit. */
export function Ruler({ label, value, min, max, step = 1, read, onChange }: Props) {
  const id = useId()
  return (
    <div className="ruler" style={{ '--units': max - min } as CSSProperties}>
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{read}</output>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={read} onChange={(e) => onChange(e.target.valueAsNumber)} />
    </div>
  )
}
