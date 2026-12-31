import { levelFromXp, nextRank, summarise, trend } from '@kaizen/core'
import { useState } from 'react'
import type { AttributeKind, AttributeView, ViewData } from '../model.ts'
import { Radar } from '../parts/Radar.tsx'
import { SegmentBar } from '../parts/SegmentBar.tsx'
import { XpBar } from '../parts/XpBar.tsx'

const KINDS: Record<AttributeKind, string> = { measured: 'Measured', records: 'From your records', 'self-rated': 'Self-rated' }

function change(a: AttributeView): { word: string; mark: string } {
  if (a.now === null) return { word: 'Not enough data', mark: '' }
  if (a.before === null) return { word: 'First result', mark: '' }
  const by = a.now - a.before
  const word = by === 0 ? 'No change' : `${by > 0 ? 'Up' : 'Down'} ${Math.abs(by)}`
  return { word, mark: { rising: '▲', falling: '▼', steady: '', unknown: '' }[trend(a.now, a.before)] }
}

function Stat({ a, picked, onPick }: { a: AttributeView; picked: boolean; onPick(id: string): void }) {
  const { word, mark } = change(a)
  return (
    <li data-trend={trend(a.now, a.before)}>
      <button type="button" aria-expanded={picked} onClick={() => onPick(a.id)}>
        <span className="name">{a.name}{a.focus && <span className="focus-tag">This cycle</span>}</span>
        <span className="value">{a.now ?? '–'}</span>
        <SegmentBar score={a.now} earlier={a.before} slot={a.slot} />
        <span className="foot small"><span className="trend">{word} {mark && <span aria-hidden>{mark}</span>}</span><span className="muted">{KINDS[a.kind]}</span></span>
      </button>
      {picked && <p className="how small">{a.how}{a.baseline !== null && ` First week: ${a.baseline}.`}</p>}
    </li>
  )
}

export function System({ view }: { view: ViewData }) {
  const { level, into, needed } = levelFromXp(view.xp)
  const next = nextRank(view.rank)
  const axes = view.attributes.filter((a) => a.slot !== null).sort((a, b) => a.slot! - b.slot!)
  const others = view.attributes.filter((a) => a.slot === null)
  const [picked, setPicked] = useState('')
  const pick = (id: string) => setPicked((p) => (p === id ? '' : id))
  return (
    <div className="system">
      <section className="status">
        <div className="rule" aria-hidden />
        <h1>Level and attributes</h1>
        <div className="rule" aria-hidden />
        <p className="num level" aria-label={`Level ${level}`}>{level}</p>
        <div className="progress">
          <p className="rank">Rank {view.rank}</p>
          <XpBar xp={view.xp} />
          <p className="ends"><span>{into} of {needed} XP</span><span>{needed - into} to level {level + 1}</span></p>
        {next && (
          <p className="trial small muted">
            {level >= next.level
              ? `The trial for rank ${next.rank} is open: finish a ${next.trial}-rank quest that you define.`
              : `Rank ${next.rank} opens at level ${next.level}. You then have to pass its trial, a ${next.trial}-rank quest that you define.`}
          </p>
        )}
        </div>
      </section>
      <section className="shape">
        <Radar axes={axes} picked={picked} onPick={pick} />
        <p className="tally">Over 28 days: {summarise(view.attributes.map((a) => trend(a.now, a.before)))}.</p>
      </section>
      <section className="attributes frame">
        <h2>Main attributes</h2>
        <p className="small muted">Each cell is ten points. The notch marks 28 days ago. Select one to see how it is scored.</p>
        <ul>{axes.map((a) => <Stat key={a.id} a={a} picked={a.id === picked} onPick={pick} />)}</ul>
        <h2>Also tracked</h2>
        <ul>{others.map((a) => <Stat key={a.id} a={a} picked={a.id === picked} onPick={pick} />)}</ul>
      </section>
    </div>
  )
}
