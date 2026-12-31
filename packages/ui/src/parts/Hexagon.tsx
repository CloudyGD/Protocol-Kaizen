import type { AttributeView } from '../model.ts'
import { radarPoints as hexPoints, spoke } from './radar.ts'

const R = 116
const path = (points: [number, number][] | null) => points?.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')

interface Props {
  axes: AttributeView[]
  picked: string
  onPick(id: string): void
}

/** The first chart design, kept as a second style: the first six places as a hexagon, with their values. */
export function Hexagon({ axes, picked, onPick }: Props) {
  const now = hexPoints(axes.map((a) => a.now), R)
  const before = hexPoints(axes.map((a) => a.before), R)
  const start = hexPoints(axes.map((a) => a.baseline), R)
  const ring = (r: number) => path(axes.map((_, i) => spoke(i, axes.length, r)))
  return (
    <figure className="hexagon">
      <svg viewBox="-190 -158 380 316" role="group" aria-label="Six attributes, now against 28 days ago and the start">
        {[1, 0.75, 0.5, 0.25].map((k) => <polygon key={k} points={ring(R * k)} fill="none" stroke={k === 1 ? 'var(--line-strong)' : 'var(--line)'} />)}
        {axes.map((_, i) => { const [x, y] = spoke(i, axes.length, R); return <line key={i} x2={x} y2={y} stroke="var(--line)" /> })}
        {start && <polygon points={path(start)} className="hex-start" />}
        {before && <polygon points={path(before)} className="hex-before" />}
        {now && <polygon points={path(now)} className="hex-now" />}
        {axes.map((a, i) => {
          const [x, y] = spoke(i, axes.length, R + 17)
          const anchor = Math.abs(x) < 5 ? 'middle' : x > 0 ? 'start' : 'end'
          const words = a.name.split(' ')
          return (
            <g key={a.id} className="hex-axis" data-picked={a.id === picked ? '' : undefined} role="button" tabIndex={0}
              aria-label={`${a.name}: ${a.now ?? 'not enough data'}`}
              onClick={() => onPick(a.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(a.id) } }}>
              <circle cx={x} cy={y} r="30" fill="transparent" />
              {now && <circle cx={now[i]![0]} cy={now[i]![1]} r="4.5" className="hex-dot" />}
              <text x={x} y={y + (y < -90 ? -14 : y > 90 ? 8 : -4)} textAnchor={anchor}>
                {words.length > 1 ? words.map((w, n) => <tspan key={w} x={x} dy={n ? 14 : -7}>{w}</tspan>) : a.name}
                <tspan x={x} dy="16" className="hex-value">{a.now ?? '–'}</tspan>
              </text>
            </g>
          )
        })}
        {!now && <text textAnchor="middle" className="hex-empty"><tspan x="0" dy="-4">Not enough data.</tspan><tspan x="0" dy="18">Record your first tests.</tspan></text>}
      </svg>
      {now && (
        <figcaption className="small">
          <span><i className="k-now" />Now</span>
          {before && <span><i className="k-before" />28 days ago</span>}
          {start && <span><i className="k-start" />First week</span>}
        </figcaption>
      )}
    </figure>
  )
}
