import type { Line } from '@kaizen/core'
import { useEffect, useState } from 'react'
import { useKaizen } from '../use.ts'
import { Bit, bitState } from './Bit.tsx'

function Message({ line, onClose }: { line: Line; onClose(): void }) {
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [line])
  return (
    <div className="balloon" role="status">
      <p>{line.text}</p>
      {open && <ul>{line.why.map((w) => <li key={w}>{w}</li>)}</ul>}
      <div className="balloon-actions">
        {line.why.length > 0 && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide why' : 'Why?'}</button>}
        <button type="button" onClick={onClose}>Close</button>
      </div>
    </div>
  )
}

/** The System's messages, opened through Bit. Away from Today they wait to be asked for. */
export function Voice({ place }: { place: 'stage' | 'rail' }) {
  const [menu, setMenu] = useState(false)
  const { view, line: current, asked, hushed, ask, closeLine, hush } = useKaizen((s) => s)
  const line = place === 'stage' || asked ? current : null
  const open = view.resting ? [] : view.quests.filter((q) => !q.done)
  const question = (q: 'next' | 'status' | 'week') => () => { ask(q); setMenu(false) }
  return (
    <div className={`voice at-${place}`} onKeyDown={(e) => e.key === 'Escape' && setMenu(false)}>
      {menu ? (
        <div className="balloon ask">
          <button type="button" onClick={question('next')}>What next?</button>
          <button type="button" onClick={question('status')}>How am I doing?</button>
          <button type="button" onClick={question('week')}>Weekly report</button>
          {hushed ? <p>Quiet until tomorrow.</p> : <button type="button" onClick={() => { hush(); setMenu(false) }}>Quiet for today</button>}
        </div>
      ) : line && <Message line={line} onClose={closeLine} />}
      <button type="button" className="bit-button" aria-expanded={menu} aria-label="Ask the System" onClick={() => setMenu(!menu)}>
        <Bit state={bitState(open.length, open.some((q) => !!q.due && /today|tomorrow|overdue/i.test(q.due)))} />
        {place === 'rail' && <span>Ask the System</span>}
      </button>
    </div>
  )
}
