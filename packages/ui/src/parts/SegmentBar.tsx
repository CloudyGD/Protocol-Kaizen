import { slotColour } from './Radar.tsx'
import { cellFills } from './radar.ts'

/** Ten cells of ten points each, in the attribute's colour. The notch marks an earlier score. */
export function SegmentBar({ score, earlier, slot }: { score: number | null; earlier: number | null; slot: number | null }) {
  return (
    <span className="cells" style={{ '--cell': slotColour(slot) } as React.CSSProperties} aria-hidden>
      {cellFills(score).map((f, i) => <i key={i}>{f > 0 && <b style={{ width: `${f * 100}%` }} />}</i>)}
      {earlier !== null && <s style={{ left: `calc(4px + (100% - 8px) * ${earlier / 100})` }} />}
    </span>
  )
}
