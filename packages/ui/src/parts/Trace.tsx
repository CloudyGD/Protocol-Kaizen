import { type Day, whenWords } from '@kaizen/core'
import { useEffect, useRef, useState } from 'react'

export interface TracePoint { day: Day; value: number | null }

/** One measure over time. Days without a record leave a gap instead of a guess. */
export function Trace({ title, points, min, max, read, today, height = 120 }: { title: string; points: TracePoint[]; min: number; max: number; read(v: number): string; today: Day; height?: number }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(320)
  const [at, setAt] = useState<number | null>(null)
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(Math.max(120, Math.round(e!.contentRect.width))))
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [])
  const known = points.filter((p) => p.value !== null)
  if (known.length === 0) return <div className="trace" ref={box}><h3>{title}</h3><p className="small muted">Nothing recorded yet.</p></div>

  const pad = { l: 34, r: 10, t: 8, b: 20 }
  const x = (i: number) => pad.l + (points.length === 1 ? 0.5 : i / (points.length - 1)) * (width - pad.l - pad.r)
  const y = (v: number) => pad.t + (1 - (Math.max(min, Math.min(max, v)) - min) / (max - min)) * (height - pad.t - pad.b)
  let line = '', open = false
  points.forEach((p, i) => { if (p.value === null) { open = false; return } line += `${open ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`; open = true })
  const alone = points.map((p, i) => ({ p, i })).filter(({ p, i }) => p.value !== null && (points[i - 1]?.value ?? null) === null && (points[i + 1]?.value ?? null) === null)
  const last = points.findLastIndex((p) => p.value !== null)
  const shown = at ?? last
  const p = points[shown]!
  const nearest = (clientX: number) => {
    const left = box.current!.getBoundingClientRect().left
    let best = last
    points.forEach((q, i) => { if (q.value !== null && Math.abs(x(i) - (clientX - left)) < Math.abs(x(best) - (clientX - left))) best = i })
    setAt(best)
  }
  return (
    <div className="trace" ref={box}>
      <h3>{title} <span className="reading">{p.value === null ? '' : read(p.value)}<span className="small muted">{whenWords(p.day, today)}</span></span></h3>
      <svg width={width} height={height} role="img" aria-label={`${title}: ${known.length} records, latest ${read(points[last]!.value!)}`} onPointerMove={(e) => nearest(e.clientX)} onPointerDown={(e) => nearest(e.clientX)} onPointerLeave={() => setAt(null)}>
        {[min, (min + max) / 2, max].map((v) => <g key={v}><line x1={pad.l} x2={width - pad.r} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={pad.l - 7} y={y(v) + 4} textAnchor="end">{Math.round(v * 10) / 10}</text></g>)}
        <path d={line} fill="none" stroke="var(--signal)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {alone.map(({ p: q, i }) => <circle key={i} cx={x(i)} cy={y(q.value!)} r="3" fill="var(--signal)" />)}
        {p.value !== null && <><line x1={x(shown)} x2={x(shown)} y1={pad.t} y2={height - pad.b} stroke="var(--line-strong)" /><circle cx={x(shown)} cy={y(p.value)} r="5" fill="var(--signal)" stroke="var(--bg)" strokeWidth="2" /></>}
        <text x={pad.l} y={height - 4}>{whenWords(points[0]!.day, today)}</text>
        {points.length > 1 && <text x={width - pad.r} y={height - 4} textAnchor="end">{whenWords(points.at(-1)!.day, today)}</text>}
      </svg>
      <details className="small"><summary>Show as a table</summary><table><tbody>{known.slice().reverse().map((q) => <tr key={q.day}><td>{q.day}</td><td>{read(q.value!)}</td></tr>)}</tbody></table></details>
    </div>
  )
}
