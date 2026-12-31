import { levelFromXp, nextRank, summarise, trend } from '@kaizen/core'
import { useState } from 'react'
import type { AttributeKind, AttributeView, ViewData } from '../model.ts'
import { Hexagon } from '../parts/Hexagon.tsx'
import { XpBar } from '../parts/XpBar.tsx'

const KINDS: Record<AttributeKind, string> = { measured: 'Measured', records: 'From your records', 'self-rated': 'Self-rated' }

function change(a: AttributeView): { word: string; mark: string } {
  if (a.now === null) return { word: 'Not enough data', mark: '' }
  if (a.before === null) return { word: 'First result', mark: '' }
  const by = a.now - a.before
  const word = by === 0 ? 'No change' : `${by > 0 ? 'Up' : 'Down'} ${Math.abs(by)}`
  return { word, mark: { rising: '▲', falling: '▼', steady: '', unknown: '' }[trend(a.now, a.before)] }
}

function Row({ a, picked, onPick }: { a: AttributeView; picked: boolean; onPick(id: string): void }) {
  const t = trend(a.now, a.before)
  const { word, mark } = change(a)
  return (
    <li data-trend={t}>
      <button type="button" aria-expanded={picked} onClick={() => onPick(a.id)}>
        <span className="name">{a.name}{a.focus && <span className="focus-tag">This cycle</span>}<span className="small muted">{KINDS[a.kind]}</span></span>
        <span className="bar" aria-hidden>
          {a.now !== null && <i style={{ width: `${a.now}%` }} />}
          {a.before !== null && <s style={{ left: `${a.before}%` }} />}
        </span>
        <span className="value">{a.now ?? '–'}</span>
        <span className="trend small">{word} {mark && <span aria-hidden>{mark}</span>}</span>
      </button>
      {picked && <p className="how small">{a.how}{a.baseline !== null && ` First week: ${a.baseline}.`}</p>}
    </li>
  )
}

export function System({ view }: { view: ViewData }) {
  const { level, into, needed } = levelFromXp(view.xp)
  const next = nextRank(view.rank)
  const axes = view.attributes.filter((a) => a.onHexagon)
  const [picked, setPicked] = useState(view.attributes.find((a) => a.focus)?.id ?? '')
  const pick = (id: string) => setPicked((p) => (p === id ? '' : id))
  return (
    <div className="system">
      <section className="status">
        <div className="rule" aria-hidden />
        <h1>Level and attributes</h1>
        <div className="rule" aria-hidden />
        <p className="num level" aria-label={`Level ${level}`}>{level}</p>
        <p className="rank">Rank {view.rank}</p>
        <div className="progress">
          <XpBar xp={view.xp} />
          <p><span>{into} of {needed} XP</span><span>{needed - into} to level {level + 1}</span></p>
        </div>
        {next && (
          <p className="trial small muted">
            {level >= next.level
              ? `The trial for rank ${next.rank} is open: finish a ${next.trial}-rank quest that you define.`
              : `Rank ${next.rank} opens at level ${next.level}. You then have to pass its trial, a ${next.trial}-rank quest that you define.`}
          </p>
        )}
      </section>
      <section className="shape">
        <Hexagon axes={axes} picked={picked} onPick={pick} />
        <p className="tally">Over 28 days: {summarise(view.attributes.map((a) => trend(a.now, a.before)))}.</p>
      </section>
      <section className="attributes frame">
        <h2>All twelve attributes</h2>
        <p className="small muted">A bar shows the score out of 100. The notch marks 28 days ago.</p>
        <ul>{view.attributes.map((a) => <Row key={a.id} a={a} picked={a.id === picked} onPick={pick} />)}</ul>
      </section>
    </div>
  )
}
