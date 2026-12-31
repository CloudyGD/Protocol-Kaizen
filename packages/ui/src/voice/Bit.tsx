/** A small cat built from the dashboard's isometric blocks. It shows whether anything is due, and opens the System's messages. */
export type BitState = 'asleep' | 'idle' | 'alert'

export function Bit({ state, className = '' }: { state: BitState; className?: string }) {
  const asleep = state === 'asleep'
  const light = state === 'alert' ? 'var(--alert)' : 'var(--signal)'
  const edge = { stroke: 'var(--text)', strokeWidth: 2, strokeLinejoin: 'round' as const }
  const label = { asleep: 'Bit is asleep: nothing is due', idle: 'Bit is awake: quests are open', alert: 'Bit is alert: a deadline is close' }[state]
  return (
    <svg className={`bit ${className}`} viewBox="-52 -64 112 118" role="img" aria-label={label}>
      <g className="bit-tail" {...edge}>
        {(asleep ? [[34, 26], [44, 31]] : [[34, 18], [40, 6], [42, -8]]).map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M0-7 8-3 0 1-8-3Z" fill="#38454b" /><path d="M-8-3 0 1V10L-8 6Z" fill="#1b2327" /><path d="M8-3 0 1V10L8 6Z" fill="#101619" />
          </g>
        ))}
      </g>
      <g transform={asleep ? 'translate(0 14)' : undefined}>
        <g {...edge}>
          <path d={asleep ? 'M-26-22-22-34-8-28Z' : 'M-28-18-24-46-6-29Z'} fill="#1b2327" />
          <path d={asleep ? 'M8-28 22-34 26-22Z' : 'M6-29 24-46 28-18Z'} fill="#101619" />
          <path d="M0-34 34-17 0 0-34-17Z" fill="#38454b" />
          <path d={`M-34-17 0 0V${asleep ? 24 : 38}L-34 ${asleep ? 7 : 21}Z`} fill="#1b2327" />
          <path d={`M34-17 0 0V${asleep ? 24 : 38}L34 ${asleep ? 7 : 21}Z`} fill="#101619" />
        </g>
        {/* the face sits on the left side of the cube, so it is skewed with it */}
        <g transform="translate(-34 -17) skewY(26.565)">
          {asleep ? (
            <path d="M6 14h7M20 14h7" stroke={light} strokeWidth="2.5" />
          ) : (
            <g className="bit-eyes" fill={light}><rect x="6" y={state === 'alert' ? 8 : 11} width="6" height={state === 'alert' ? 12 : 8} /><rect x="21" y={state === 'alert' ? 8 : 11} width="6" height={state === 'alert' ? 12 : 8} /></g>
          )}
          <path d="M14.5 22h4l-2 2.5z" fill="var(--text)" />
        </g>
      </g>
      {asleep && <text x="20" y="-24" fill="var(--muted)" fontFamily="DotGothic16" fontSize="16">z z</text>}
    </svg>
  )
}

export function bitState(open: number, deadline: boolean): BitState {
  if (deadline) return 'alert'
  return open > 0 ? 'idle' : 'asleep'
}
