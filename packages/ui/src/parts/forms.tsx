import { type Rank, RANK_XP } from '@kaizen/core'
import { type ReactNode, useEffect, useId, useRef } from 'react'
import { closeSheet, RANKS, useView } from '../use.ts'

/** A dialog the browser itself keeps focus in. Escape, the back button and Close all leave without saving. */
export function Sheet({ title, children, onSubmit, submit, disabled }: { title: string; children: ReactNode; onSubmit?(): void; submit?: string; disabled?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id} onClose={closeSheet} onClick={(e) => { if (e.target === e.currentTarget) closeSheet() }}>
      <form onSubmit={(e) => { e.preventDefault(); if (!disabled) { onSubmit?.(); closeSheet() } }}>
        <header><h2 id={id}>{title}</h2><button type="button" className="link" onClick={closeSheet}>Close</button></header>
        {children}
        {submit && <button type="submit" className="btn primary" disabled={disabled}>{submit}</button>}
      </form>
    </dialog>
  )
}

export function Text({ label, value, onChange, rows, hint, ...rest }: { label: string; value: string; onChange(v: string): void; rows?: number; hint?: string; placeholder?: string; autoFocus?: boolean; required?: boolean; maxLength?: number }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {rows ? <textarea id={id} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} {...rest} /> : <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} {...rest} />}
      {hint && <p className="small muted">{hint}</p>}
    </div>
  )
}

export function Num({ label, value, onChange, min, max, step = 'any', unit }: { label: string; value: number | ''; onChange(v: number | ''): void; min?: number; max?: number; step?: number | 'any'; unit?: string }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <span className="with-unit"><input id={id} type="number" inputMode="decimal" value={value} min={min} max={max} step={step} onChange={(e) => onChange(Number.isNaN(e.target.valueAsNumber) ? '' : e.target.valueAsNumber)} />{unit && <span className="muted">{unit}</span>}</span>
    </div>
  )
}

/** Lets a record be given an earlier date. */
export function DayPick({ value, onChange }: { value: string; onChange(day: string): void }) {
  const { today, started } = useView()
  const id = useId()
  return <div className="field"><label htmlFor={id}>Day</label><input id={id} type="date" min={started ?? undefined} max={today} value={value} onChange={(e) => { const d = e.target.value; if (d && d <= today && (!started || d >= started)) onChange(d) }} /></div>
}

interface Option<T> { value: T; label: string; title?: string }

export function Choice<T extends string | number>({ legend, options, value, onChange, columns, tight }: { tight?: boolean; legend: string; options: Option<T>[]; value: NoInfer<T> | null; onChange(v: NoInfer<T>): void; columns?: number }) {
  const name = useId()
  return (
    <fieldset className="field">
      <legend>{legend}</legend>
      <div className="chips" data-tight={tight ? '' : undefined} style={columns ? { display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}>
        {options.map((o) => (
          <label key={o.value} title={o.title}><input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} /><span>{o.label}</span></label>
        ))}
      </div>
    </fieldset>
  )
}

export function Many({ legend, options, value, onChange, max }: { legend: string; options: Option<string>[]; value: string[]; onChange(v: string[]): void; max?: number }) {
  const full = max !== undefined && value.length >= max
  return (
    <fieldset className="field">
      <legend>{legend}</legend>
      <div className="chips">
        {options.map((o) => {
          const on = value.includes(o.value)
          return <label key={o.value} title={o.title}><input type="checkbox" checked={on} disabled={!on && full} onChange={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])} /><span>{o.label}</span></label>
        })}
      </div>
    </fieldset>
  )
}

export function RankPick({ value, onChange, ranks = RANKS.map((r) => r.rank) }: { value: Rank; onChange(r: Rank): void; ranks?: Rank[] }) {
  return (
    <div>
      <Choice legend="Difficulty" value={value} onChange={onChange} columns={ranks.length} options={ranks.map((r) => ({ value: r, label: r }))} />
      <p className="small muted">{RANKS.find((r) => r.rank === value)!.means}. Pays <span className="xp-text">{RANK_XP[value]} XP</span>.</p>
    </div>
  )
}

export function SkillPick({ value, onChange }: { value: string[]; onChange(v: string[]): void }) {
  const { skills } = useView()
  return (
    <details className="field" open={value.length > 0 || undefined}>
      <summary>Skills{value.length > 0 ? `: ${value.map((id) => skills.find((s) => s.id === id)?.name ?? id).join(', ')}` : ', up to three'}</summary>
      <Many legend="The XP is divided between them" options={skills.map((s) => ({ value: s.id, label: s.name }))} value={value} onChange={onChange} max={3} />
    </details>
  )
}

export function Tick({ checked, onChange, children, disabled }: { checked: boolean; onChange(): void; children: ReactNode; disabled?: boolean }) {
  return <label className="check"><input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} /><span className="tick" aria-hidden /><span>{children}</span></label>
}
