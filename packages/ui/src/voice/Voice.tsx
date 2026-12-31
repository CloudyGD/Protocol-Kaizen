import { useCallback, useEffect, useRef, useState } from 'react'
import type { ViewData } from '../model.ts'
import { Bit, bitState } from './Bit.tsx'
import { type Line, pickLine, status, weekly, whatNext } from './lines.ts'

/**
 * Keeps the System's current message while the owner moves between screens.
 * It speaks unprompted when the app opens and when the list is cleared. Level-ups have their own window.
 */
export function useVoice(view: ViewData, session: string) {
  const [line, setLine] = useState<Line | null>(() => pickLine(view))
  const [quiet, setQuiet] = useState(false)
  const [asked, setAsked] = useState(false)
  const latest = useRef(view)
  latest.current = view
  const left = view.quests.filter((q) => !q.done).length

  useEffect(() => { setQuiet(false); setAsked(false); setLine(pickLine(latest.current)) }, [session])
  useEffect(() => { if (left === 0 && !quiet) setLine(pickLine(latest.current)) }, [left, quiet])

  return {
    line, quiet,
    /** True once the owner has asked for the message that is showing. */
    asked,
    say: useCallback((next: Line | null) => { setLine(next); setAsked(next !== null) }, []),
    hush: useCallback(() => { setQuiet(true); setLine(null) }, []),
  }
}
export type VoiceState = ReturnType<typeof useVoice>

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

export function Voice({ view, state, place }: { view: ViewData; state: VoiceState; place: 'stage' | 'rail' }) {
  const [menu, setMenu] = useState(false)
  const { say, hush, quiet, asked } = state
  // Away from Today it waits to be asked, so a message never covers the menu by itself.
  const line = place === 'stage' || asked ? state.line : null
  const open = view.quests.filter((q) => !q.done)
  const ask = (make: (v: ViewData) => Line) => () => { say(make(view)); setMenu(false) }

  return (
    <div className={`voice at-${place}`} onKeyDown={(e) => e.key === 'Escape' && setMenu(false)}>
      {menu ? (
        <div className="balloon ask">
          <button type="button" onClick={ask(whatNext)}>What next?</button>
          <button type="button" onClick={ask(status)}>How am I doing?</button>
          <button type="button" onClick={ask(weekly)}>Weekly report</button>
          {quiet ? <p>Quiet until tomorrow.</p> : <button type="button" onClick={() => { hush(); setMenu(false) }}>Quiet for today</button>}
        </div>
      ) : line && <Message line={line} onClose={() => say(null)} />}
      <button type="button" className="bit-button" aria-expanded={menu} aria-label="Ask the System" onClick={() => setMenu(!menu)}>
        <Bit state={bitState(open.length, open.some((q) => q.due))} />
        {place === 'rail' && <span>Ask the System</span>}
      </button>
    </div>
  )
}
