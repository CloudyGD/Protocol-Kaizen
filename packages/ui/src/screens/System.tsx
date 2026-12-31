import { levelFromXp, scoreHistory, summarise, trend, whenWords } from '@kaizen/core'
import { type ReactNode, useMemo, useState } from 'react'
import type { AttributeKind, AttributeView } from '../model.ts'
import { Hexagon } from '../parts/Hexagon.tsx'
import { Radar } from '../parts/Radar.tsx'
import { SegmentBar } from '../parts/SegmentBar.tsx'
import { Trace } from '../parts/Trace.tsx'
import { XpBar } from '../parts/XpBar.tsx'
import { openSheet, useActions, useKaizen, useView } from '../use.ts'

const KINDS: Record<AttributeKind, string> = { measured: 'Measured', records: 'From your records', 'self-rated': 'Self-rated' }

function change(a: AttributeView): { word: string; mark: string } {
  if (a.now === null) return { word: 'Not enough data', mark: '' }
  if (a.before === null) return { word: 'First result', mark: '' }
  const by = a.now - a.before
  const word = by === 0 ? 'No change' : `${by > 0 ? 'Up' : 'Down'} ${Math.abs(by)}`
  return { word, mark: { rising: '▲', falling: '▼', steady: '', unknown: '' }[trend(a.now, a.before)] }
}

/** How a score came about, what would update it, and its path so far. */
function Detail({ a }: { a: AttributeView }) {
  const { tests, today } = useView()
  const docs = useKaizen((s) => s.docs)
  const history = useMemo(() => scoreHistory(docs, a.id, today), [docs, docs.revision, a.id, today])
  const own = tests.filter((t) => t.attribute === a.id && t.active)
  const other = tests.filter((t) => t.attribute === a.id && !t.active)
  const updated = [a.ratedOn, ...tests.filter((t) => t.attribute === a.id).map((t) => t.last?.day)].filter((d) => !!d).sort().at(-1)
  return (
    <div className="how small">
      <p>{a.how}{a.baseline !== null && ` First week: ${a.baseline}.`}{updated && ` Last updated ${whenWords(updated, today).toLowerCase()}.`}</p>
      {history.some((h) => h.score !== null) && <Trace title="Weekly score" min={0} max={100} height={104} today={today} read={(v) => String(v)} points={history.map((h) => ({ day: h.day, value: h.score }))} />}
      <div className="actions">
        {[...own, ...(own.length ? [] : other)].map((t) => <button key={t.id} type="button" className="link" onClick={() => openSheet({ kind: 'test', test: t.id })}>Record {t.name.toLowerCase()}</button>)}
        {a.kind === 'self-rated' && <button type="button" className="link" onClick={() => openSheet({ kind: 'rate', only: a.id })}>{a.ratedOn ? 'Rate it again' : 'Rate it now'}</button>}
      </div>
    </div>
  )
}

function Stat({ a, picked, onPick }: { a: AttributeView; picked: boolean; onPick(id: string): void }) {
  const { word, mark } = change(a)
  return (
    <li data-trend={trend(a.now, a.before)} data-open={picked ? '' : undefined}>
      <button type="button" aria-expanded={picked} onClick={() => onPick(a.id)}>
        <span className="name">{a.name}{a.focus && <span className="focus-tag">This cycle</span>}</span>
        <span className="value">{a.now ?? '–'}</span>
        <SegmentBar score={a.now} earlier={a.before} slot={a.slot} />
        <span className="foot small"><span className="trend">{word} {mark && <span aria-hidden>{mark}</span>}</span><span className="muted">{KINDS[a.kind]}</span></span>
      </button>
      {picked && <Detail a={a} />}
    </li>
  )
}

function Trial() {
  const { rank: r } = useView()
  const actions = useActions()
  if (!r.next) return <p className="small muted">This is the highest rank.</p>
  if (!r.trialOpen) return <p className="trial small muted">Rank {r.next.rank} opens at level {r.next.level}. You then have to pass its trial, a {r.next.trial}-rank quest that you define.</p>
  if (!r.trial) return <p className="trial small">The trial for rank {r.next.rank} is open. <button type="button" className="link" onClick={() => openSheet({ kind: 'trial' })}>Set your trial</button></p>
  const { key, title } = r.trial
  return (
    <div className="trial small">
      <p>Trial for rank {r.next.rank}: {title}</p>
      <div className="actions"><button type="button" className="link" onClick={() => openSheet({ kind: 'note', quest: key })}>I did it</button><button type="button" className="link" onClick={() => actions.dropQuest(key)}>Choose another</button></div>
    </div>
  )
}

function Focus() {
  const { focus: f, readyForFocus, started, today } = useView()
  let text: ReactNode
  if (f.areas.length && !f.over) text = <>Day {f.day} of 28: {f.areas.join(', ')}. <button type="button" className="link" onClick={() => openSheet({ kind: 'focus' })}>Change areas</button></>
  else if (f.over || readyForFocus) text = <>{f.over ? 'This focus cycle is complete.' : 'Your first week is recorded.'} <button type="button" className="link" onClick={() => openSheet({ kind: 'focus' })}>Choose three areas</button></>
  else text = <>Your first week records where you stand{started === today ? '' : ' so far'}. Focus areas follow. <button type="button" className="link" onClick={() => openSheet({ kind: 'focus' })}>Choose them now</button></>
  return <p className="focus-line small">{text}</p>
}

export function System() {
  const view = useView(), actions = useActions()
  const style = useKaizen((s) => s.docs.get('profile', 'me')?.chart) === 'hexagon' ? 'hexagon' : 'circle'
  const { level, into, needed } = levelFromXp(view.xp)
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
          <p className="rank">{view.name && <span className="who">{view.name}</span>}Rank {view.rank.rank}</p>
          <XpBar xp={view.xp} />
          <p className="ends"><span>{into} of {needed} XP</span><span>{needed - into} to level {level + 1}</span></p>
          <Trial />
        </div>
      </section>
      <section className="shape">
        <div className="toggle" role="group" aria-label="Chart style">
          <button type="button" aria-pressed={style === 'circle'} onClick={() => actions.setProfile({ chart: 'circle' })}>Circle</button>
          <button type="button" aria-pressed={style === 'hexagon'} onClick={() => actions.setProfile({ chart: 'hexagon' })}>Hexagon</button>
        </div>
        {style === 'hexagon' ? <Hexagon axes={axes.slice(0, 6)} picked={picked} onPick={pick} /> : <Radar axes={axes} picked={picked} onPick={pick} />}
        <p className="tally">Over 28 days: {summarise(view.attributes.map((a) => trend(a.now, a.before)))}.</p>
        <Focus />
      </section>
      <section className="attributes frame">
        <h2>Main attributes</h2>
        <p className="small muted">Each cell is ten points. The notch marks 28 days ago. Select one to see how it is scored.</p>
        <ul>{axes.map((a) => <Stat key={a.id} a={a} picked={a.id === picked} onPick={pick} />)}</ul>
        {others.length > 0 && <><h2>Also tracked</h2><ul>{others.map((a) => <Stat key={a.id} a={a} picked={a.id === picked} onPick={pick} />)}</ul></>}
      </section>
    </div>
  )
}
