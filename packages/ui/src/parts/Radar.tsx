import type { AttributeView } from '../model.ts'
import { CELLS, radarPoints, spoke } from './radar.ts'

const R = 122
const path = (points: [number, number][] | null) => points?.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')

/** The colour of a place on the chart. An attribute keeps its place, so it keeps its colour. */
export const slotColour = (slot: number | null) => (slot === null ? 'var(--muted)' : `var(--stat-${slot})`)

interface Props {
  /** The attributes on the chart, in slot order. */
  axes: AttributeView[]
  picked: string
  onPick(id: string): void
}

/** The stats chart: ten rings, one coloured marker for each attribute, and the shape they make at three moments. */
export function Radar({ axes, picked, onPick }: Props) {
  const now = radarPoints(axes.map((a) => a.now), R)
  const before = radarPoints(axes.map((a) => a.before), R)
  const start = radarPoints(axes.map((a) => a.baseline), R)
  return (
    <figure className="radar">
      <svg viewBox="-206 -168 412 334" role="group" aria-label="Stats chart: now against 28 days ago and the first week">
        {Array.from({ length: CELLS - 1 }, (_, i) => <circle key={i} r={(R * (i + 1)) / CELLS} className="radar-ring" />)}
        {axes.map((a, i) => { const [x, y] = spoke(i, axes.length, R); return <line key={a.id} x2={x} y2={y} className="radar-ring" /> })}
        <circle r={R} className="radar-rim" />
        {now && <polygon points={path(now)} className="radar-now" />}
        {start && <polygon points={path(start)} className="radar-start" />}
        {before && <polygon points={path(before)} className="radar-before" />}
        {axes.map((a, i) => {
          const [mx, my] = spoke(i, axes.length, R)
          const [x, y] = spoke(i, axes.length, R + 19)
          const anchor = Math.abs(x) < 5 ? 'middle' : x > 0 ? 'start' : 'end'
          const words = a.name.split(' ')
          const lift = words.length > 1 ? -4 : 5
          return (
            <g key={a.id} className="radar-axis" data-picked={a.id === picked ? '' : undefined} role="button" tabIndex={0}
              aria-label={`${a.name}: ${a.now ?? 'not enough data'}`}
              onClick={() => onPick(a.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(a.id) } }}>
              <circle cx={mx} cy={my} r="26" fill="transparent" />
              <rect x={mx - 6} y={my - 6} width="12" height="12" fill={slotColour(a.slot)} />
              {now && <circle cx={now[i]![0]} cy={now[i]![1]} r="3.5" className="radar-dot" />}
              <text x={x} y={y + (y < -R ? -1 : lift)} textAnchor={anchor}>
                {words.length > 1 ? words.map((w, n) => <tspan key={w} x={x} dy={n ? 16 : 0}>{w}</tspan>) : a.name}
              </text>
            </g>
          )
        })}
        {!now && <text textAnchor="middle" className="radar-empty"><tspan x="0" dy="-4">Not enough data.</tspan><tspan x="0" dy="19">Record your first tests.</tspan></text>}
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
