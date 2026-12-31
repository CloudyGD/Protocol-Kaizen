import { useState } from 'react'
import { Bit } from '../ren/Bit.tsx'
import { RenArt } from '../ren/RenArt.tsx'
import { EXPRESSIONS, PAINTED } from '../ren/surfaces.ts'

export function RenSheet() {
  const [light, setLight] = useState<'signal' | 'ascend'>('signal')
  const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1)
  return (
    <div className="rensheet">
      <figure><RenArt expression="neutral" light={light} /></figure>
      <div className="cols">
        <section>
          <h1>Ren</h1>
          <p style={{ marginTop: 10, maxWidth: '58ch' }}>Dry, precise and observant. In the finished app she speaks unprompted at most four times a day, only about something you recorded, and shows the numbers when you ask why. She never reads your journal.</p>
        </section>
        <section>
          <h2>Her light</h2>
          <p className="muted small" style={{ margin: '4px 0 10px' }}>Mint every day. Violet only at a level-up or a new rank.</p>
          <div className="toggle" role="group" aria-label="Light">
            <button type="button" aria-pressed={light === 'signal'} onClick={() => setLight('signal')}>Mint</button>
            <button type="button" aria-pressed={light === 'ascend'} onClick={() => setLight('ascend')}>Violet</button>
          </div>
        </section>
        <section>
          <h2>Expressions</h2>
          <p className="muted small">{PAINTED.length} of {EXPRESSIONS.length} painted. Until the others arrive she keeps her neutral face.</p>
          <ul className="faces">
            {EXPRESSIONS.map((e) => {
              const ready = PAINTED.includes(e)
              return <li key={e} data-waiting={ready ? undefined : ''}><span className="slot">{ready ? <RenArt expression={e} crop="bust" light={light} /> : 'Not painted yet'}</span>{cap(e)}</li>
            })}
          </ul>
        </section>
        <section>
          <h2>Bit</h2>
          <ul className="bits">
            <li><Bit state="asleep" />Asleep when nothing is due</li>
            <li><Bit state="idle" />Awake while quests are open</li>
            <li><Bit state="alert" />Alert when a deadline is close</li>
          </ul>
        </section>
      </div>
    </div>
  )
}
