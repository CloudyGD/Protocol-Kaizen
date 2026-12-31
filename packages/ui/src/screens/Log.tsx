/** Mood and Health: what the check-ins add up to. */
import { type Day, dayRows, type Mood as MoodDoc, whenWords } from '@kaizen/core'
import { useState } from 'react'
import { Num, Text } from '../parts/forms.tsx'
import { Trace } from '../parts/Trace.tsx'
import { openSheet, useActions, useKaizen, useView } from '../use.ts'
import { longDay } from './Today.tsx'

const RANGES = [28, 90, 365]
function Range({ value, onChange }: { value: number; onChange(n: number): void }) {
  return <div className="toggle" role="group" aria-label="Period">{RANGES.map((n) => <button key={n} type="button" aria-pressed={n === value} onClick={() => onChange(n)}>{n === 365 ? 'A year' : `${n} days`}</button>)}</div>
}

/** Only the days since the start, so a new owner does not see an empty year. */
const span = (days: number, started: Day | null, today: Day) => (started ? Math.max(7, Math.min(days, Math.round((Date.parse(today) - Date.parse(started)) / 86_400_000) + 1)) : 7)

export function Mood() {
  const { today, started } = useView(), actions = useActions(), docs = useKaizen((s) => s.docs)
  const [days, setDays] = useState(28)
  const rows = dayRows(docs, today, span(days, started, today))
  const all = (docs.all('mood') as unknown as MoodDoc[]).slice().sort((a, b) => (b.day + (b.made ?? '') > a.day + (a.made ?? '') ? 1 : -1))
  const recorded = [...new Set(all.map((m) => m.day))].slice(0, 30)
  return (
    <div className="page">
      <header className="page-head"><h1>Mood</h1><button type="button" className="btn primary" onClick={() => openSheet({ kind: 'mood' })}>Record a mood</button></header>
      <Range value={days} onChange={setDays} />
      <Trace title="Pleasantness" min={-5} max={5} today={today} height={150} points={rows.map((r) => ({ day: r.day, value: r.mood }))} read={(v) => `${v > 0 ? '+' : ''}${v}`} />
      <p className="small muted">The average of a day's feelings, from strongly unpleasant (−5) to strongly pleasant (+5).</p>
      {recorded.length === 0 && <p className="empty">No moods yet. The check-in on Today records one, and you can add more whenever something changes.</p>}
      <ol className="log">
        {recorded.map((day) => (
          <li key={day}>
            <h2>{longDay(day)}<span className="small muted">{whenWords(day, today)}</span></h2>
            <ul>{all.filter((m) => m.day === day).map((m) => (
              <li key={m.key}><span><b>{m.feeling}</b> <span className="muted">{m.intensity} of 5{m.key.startsWith('ci:') ? ', from the check-in' : ''}</span>{m.note && <span className="note">{m.note}</span>}</span><button type="button" className="link" onClick={() => actions.removeMood(m.key)}>Remove<span className="sr"> {m.feeling}</span></button></li>
            ))}</ul>
          </li>
        ))}
      </ol>
    </div>
  )
}

function PastDay({ day, onDone }: { day: Day; onDone(): void }) {
  const docs = useKaizen((s) => s.docs), actions = useActions()
  const [row] = dayRows(docs, day, 1)
  const [sleep, setSleep] = useState<number | ''>(row!.sleep ?? ''), [energy, setEnergy] = useState<number | ''>(row!.energy ?? ''), [water, setWater] = useState<number | ''>(row!.water ?? '')
  const [line, setLine] = useState((docs.get('journal', day)?.line as string | undefined) ?? '')
  const ok = sleep !== '' && energy !== '' && energy >= 1 && energy <= 5 && water !== '' && sleep >= 0 && sleep <= 24 && water >= 0
  return (
    <form className="past" onSubmit={(e) => { e.preventDefault(); if (!ok) return; actions.saveCheckin({ sleep, energy, water, line, feeling: null, intensity: 3 }, day); onDone() }}>
      <div className="trio"><Num label="Sleep" unit="hours" min={0} max={24} step={0.5} value={sleep} onChange={setSleep} /><Num label="Energy" unit="of 5" min={1} max={5} step={1} value={energy} onChange={setEnergy} /><Num label="Water" unit="glasses" min={0} max={40} step={1} value={water} onChange={setWater} /></div>
      <Text label="One line about that day" value={line} onChange={setLine} />
      <div className="actions"><button type="submit" className="btn primary" disabled={!ok}>Save this day</button><button type="button" className="link" onClick={onDone}>Cancel</button></div>
    </form>
  )
}

export function Health() {
  const { today, started, tests } = useView(), docs = useKaizen((s) => s.docs), actions = useActions()
  const [days, setDays] = useState(28)
  const [edit, setEdit] = useState<Day | null>(null)
  const rows = dayRows(docs, today, span(days, started, today))
  const points = (k: 'sleep' | 'energy' | 'water') => rows.map((r) => ({ day: r.day, value: r[k] }))
  const past = rows.slice(-15, -1).reverse().filter((r) => started && r.day >= started)
  const results = (docs.all('result') as unknown as { key: string; test: string; day: Day; value: number }[]).filter((x) => x.day).sort((a, b) => (a.day < b.day ? 1 : -1)).slice(0, 12)
  return (
    <div className="page">
      <header className="page-head"><h1>Health</h1><Range value={days} onChange={setDays} /></header>
      <div className="traces">
        <Trace title="Sleep" min={0} max={12} today={today} points={points('sleep')} read={(v) => `${v} h`} />
        <Trace title="Energy" min={1} max={5} today={today} points={points('energy')} read={(v) => `${v} of 5`} />
        <Trace title="Water" min={0} max={12} today={today} points={points('water')} read={(v) => `${v} glasses`} />
      </div>
      <section>
        <h2>Earlier days</h2>
        {past.length === 0 ? <p className="small muted">From tomorrow you can fill in days you missed here.</p> : (
          <ul className="rows">{past.map((r) => (
            <li key={r.day}>
              <span><b>{longDay(r.day)}</b><span className="small muted">{r.sleep === null ? 'Not recorded' : `${r.sleep} h sleep, energy ${r.energy} of 5, ${r.water} glasses`}</span></span>
              {edit !== r.day && <button type="button" className="link" onClick={() => setEdit(r.day)}>{r.sleep === null ? 'Fill in' : 'Change'}<span className="sr"> {longDay(r.day)}</span></button>}
              {edit === r.day && <PastDay day={r.day} onDone={() => setEdit(null)} />}
            </li>
          ))}</ul>
        )}
      </section>
      <section>
        <h2>Tests</h2>
        <p className="small muted">Results feed Strength, Endurance and Physical Fitness. Repeat them about once a month.</p>
        <ul className="rows">{tests.map((t) => <li key={t.id}><span><b>{t.name}</b><span className="small muted">{t.last ? `${t.last.value} ${t.unit}, ${whenWords(t.last.day, today).toLowerCase()}` : 'No result yet'}</span></span><button type="button" className="link" onClick={() => openSheet({ kind: 'test', test: t.id })}>Record<span className="sr"> {t.name}</span></button></li>)}</ul>
        {results.length > 0 && <details className="small"><summary>Results so far</summary><ul className="rows">{results.map((x) => { const t = tests.find((y) => y.id === x.test); return <li key={x.key}><span>{t?.name ?? x.test}: {x.value} {t?.unit}<span className="small muted">{x.day}</span></span><button type="button" className="link" onClick={() => actions.removeResult(x.key)}>Remove</button></li> })}</ul></details>}
      </section>
      <p className="plan-note small muted">Planned for release 4: exercise, rest, optional weight, your own health goals and possible connections between them.</p>
    </div>
  )
}
