import { useCallback, useEffect, useRef, useState } from 'react'
import type { ViewData } from '../model.ts'
import { Bit, bitState } from './Bit.tsx'
import { type Line, levelUpLine, pickLine, status, weekly, whatNext } from './lines.ts'
import { RenArt } from './RenArt.tsx'

/**
 * Keeps one conversation going while the owner moves between screens.
 * She speaks unprompted when the app opens, when the list is cleared and at a level-up. Nothing else.
 */
export function useCompanion(view: ViewData, levelUp: number | null, session: string) {
  const [line, setLine] = useState<Line | null>(() => pickLine(view))
  const [quiet, setQuiet] = useState(false)
  const [asked, setAsked] = useState(false)
  const latest = useRef(view)
  latest.current = view
  const left = view.quests.filter((q) => !q.done).length

  useEffect(() => { setQuiet(false); setLine(pickLine(latest.current)) }, [session])
  useEffect(() => { if (left === 0 && !quiet) setLine(pickLine(latest.current)) }, [left, quiet])
  useEffect(() => { setLine((l) => (levelUp ? levelUpLine(levelUp) : l?.text.startsWith('Level ') ? null : l)) }, [levelUp])

  return {
    line, quiet, levelUp,
    /** True once the owner has asked for the line that is showing. */
    asked,
    say: useCallback((next: Line | null) => { setLine(next); setAsked(next !== null) }, []),
    hush: useCallback(() => { setQuiet(true); setLine(null) }, []),
  }
}
export type CompanionState = ReturnType<typeof useCompanion>

function Balloon({ line, onClose }: { line: Line; onClose(): void }) {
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

export function Companion({ view, state, place }: { view: ViewData; state: CompanionState; place: 'stage' | 'rail' }) {
  const [menu, setMenu] = useState(false)
  const { say, hush, quiet, levelUp, asked } = state
  const line = place === 'stage' || asked ? state.line : null
  const open = view.quests.filter((q) => !q.done)
  const ask = (make: (v: ViewData) => Line) => () => { say(make(view)); setMenu(false) }

  return (
    <div className={`companion at-${place}`} onKeyDown={(e) => e.key === 'Escape' && setMenu(false)}>
      {menu ? (
        <div className="balloon ask">
          <p>{quiet ? 'Quiet until tomorrow. You may still ask.' : 'Yes?'}</p>
          <button type="button" onClick={ask(whatNext)}>What next?</button>
          <button type="button" onClick={ask(status)}>How am I doing?</button>
          <button type="button" onClick={ask(weekly)}>Weekly report</button>
          {!quiet && <button type="button" onClick={() => { hush(); setMenu(false) }}>Quiet for today</button>}
        </div>
      ) : line && <Balloon line={line} onClose={() => say(null)} />}
      <button type="button" className="ren-body" aria-expanded={menu} aria-label="Talk to Ren" onClick={() => setMenu(!menu)}>
        <RenArt
          expression={line && !menu ? line.expression : 'neutral'}
          light={levelUp ? 'ascend' : 'signal'}
        />
      </button>
      <Bit state={bitState(open.length, open.some((q) => q.due))} />
    </div>
  )
}
