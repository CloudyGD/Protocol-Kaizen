import { RANK_XP, type Template, whenWords } from '@kaizen/core'
import { type ReactNode, useState } from 'react'
import { QuestRow } from '../parts/QuestRow.tsx'
import { openSheet, useActions, useKaizen, useView } from '../use.ts'
import { longDay, SessionButton } from './Today.tsx'

function Block({ title, about, action, children }: { title: string; about?: ReactNode; action?: ReactNode; children?: ReactNode }) {
  return <section className="block"><div className="bar-row"><h2>{title}</h2>{action}</div>{about && <p className="small muted">{about}</p>}{children}</section>
}

function Missed() {
  const { missed, today } = useView(), actions = useActions()
  if (missed.length === 0) return null
  return (
    <Block title="Missed" about="Nothing is taken away for these. Decide what each one deserves.">
      <ul className="rows">{missed.map((q) => (
        <li key={q.id} className="missed">
          <span><b>{q.title}</b><span className="small muted">{longDay(q.day)}, {whenWords(q.day, today).toLowerCase()}. Rank {q.rank}{q.tries > 0 && `. Missed ${q.tries + 1} times, so consider a smaller version`}</span></span>
          <span className="actions">
            {q.tries > 0 && <button type="button" className="btn small-btn" onClick={() => openSheet({ kind: 'shrink', quest: q.id })}>Make it smaller</button>}
            <button type="button" className={q.tries > 0 ? 'link' : 'btn small-btn'} onClick={() => actions.moveQuest(q.id)}>{q.scope === 'week' ? 'Do it this week' : 'Do it today'}</button>
            {q.tries === 0 && <button type="button" className="link" onClick={() => openSheet({ kind: 'shrink', quest: q.id })}>Make it smaller</button>}
            <button type="button" className="link" onClick={() => actions.doneThen(q.id)}>I did it then</button>
            <button type="button" className="link" onClick={() => actions.dropQuest(q.id)}>Drop it</button>
          </span>
        </li>
      ))}</ul>
    </Block>
  )
}

function Paid() {
  const { paid, today } = useView(), actions = useActions()
  const [all, setAll] = useState(false)
  const undo = (kind: string, key: string) => (kind === 'session' ? () => actions.removeSession(key) : kind === 'quest' ? () => actions.toggleQuest(key) : kind === 'habit' ? () => { const [h, d] = key.split(':'); actions.toggleHabit(h!, d) } : null)
  if (paid.length === 0) return <Block title="Last seven days" about="What you finish appears here, with the XP it paid and why." />
  return (
    <Block title="Last seven days" about="Everything that paid XP. Undoing an act takes its XP back.">
      <ul className="rows paid">{(all ? paid : paid.slice(0, 8)).map((e) => { const back = undo(e.kind, e.key); return <li key={`${e.kind}${e.key}`}><span><b>{e.title}</b><span className="small muted">{whenWords(e.day, today)}{e.kind === 'session' && ', session'}{e.note && `. ${e.note}`}</span></span><span className="xp-text">{e.paid} XP</span>{back ? <button type="button" className="link" onClick={back}>Undo<span className="sr"> {e.title}</span></button> : <span />}</li> })}</ul>
      {paid.length > 8 && !all && <button type="button" className="link" onClick={() => setAll(true)}>Show all {paid.length}</button>}
    </Block>
  )
}

function Templates() {
  const { attributes } = useView(), actions = useActions(), docs = useKaizen((s) => s.docs)
  const all = docs.all('template') as unknown as Template[]
  return (
    <details className="templates">
      <summary>Where focus quests come from</summary>
      <p className="small muted">Each day, one of these is chosen for each area in focus. Change them so they fit your life.</p>
      <button type="button" className="btn small-btn" onClick={() => openSheet({ kind: 'template' })}>Add a focus quest</button>
      {attributes.map((a) => { const own = all.filter((t) => t.attribute === a.id); return own.length > 0 && (
        <div key={a.id}><h3>{a.name}</h3><ul className="rows">{own.map((t) => <li key={t.key} data-off={t.off ? '' : undefined}><span>{t.title}<span className="small muted">Rank {t.rank}, {RANK_XP[t.rank]} XP{t.off && '. Not used'}</span></span><span className="actions"><button type="button" className="link" onClick={() => openSheet({ kind: 'template', template: t.key })}>Change<span className="sr"> {t.title}</span></button><button type="button" className="link" onClick={() => actions.setTemplate(t.key, { off: !t.off })}>{t.off ? 'Use again' : 'Do not use'}</button></span></li>)}</ul></div>
      ) })}
    </details>
  )
}

export function Quests() {
  const v = useView(), actions = useActions()
  const all = [...v.quests, ...v.waiting]
  const own = all.filter((q) => !q.done && !/^(d|b|habit):/.test(q.id))
  return (
    <div className="page">
      <header className="page-head"><h1>Quests</h1><SessionButton /><button type="button" className="btn primary" onClick={() => openSheet({ kind: 'quest' })}>Add a quest</button></header>
      <Block title="Open" about={v.resting ? 'Recovery mode is on, so nothing is due.' : undefined}>
        {all.length ? <ul className="quest-list">{all.map((q) => <QuestRow key={q.id} quest={q} />)}</ul> : <p className="empty">Nothing is open today.</p>}
        {own.length > 0 && <details className="small"><summary>Remove a quest</summary><ul className="rows">{own.map((q) => <li key={q.id}><span>{q.title}</span><button type="button" className="link" onClick={() => actions.deleteQuest(q.id)}>Remove<span className="sr"> {q.title}</span></button></li>)}</ul></details>}
      </Block>
      <Block title="This week" about="Up to three things that should be true by Sunday." action={v.weekly.length < 3 && <button type="button" className="link" onClick={() => openSheet({ kind: 'weekly' })}>Add an objective</button>}>
        {v.weekly.length > 0 && <ul className="quest-list">{v.weekly.map((q) => <QuestRow key={q.id} quest={q} />)}</ul>}
      </Block>
      <Missed />
      <Paid />
      <Templates />
      <p className="plan-note small muted">Planned for release 2: long-term objectives and challenges of your own design.</p>
    </div>
  )
}
