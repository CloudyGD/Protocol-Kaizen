import { addDays, type Day, dayName, weekOf, weekSummary } from '@kaizen/core'
import { useState } from 'react'
import { Text } from '../parts/forms.tsx'
import { openSheet, useActions, useKaizen, useView } from '../use.ts'
import { longDay } from './Today.tsx'

export function Review() {
  const { today, started, reviewDue, weekly } = useView(), docs = useKaizen((s) => s.docs), actions = useActions()
  const current = weekOf(today)
  const [monday, setMonday] = useState<Day>(reviewDue ?? current)
  const w = weekSummary(docs, monday, today)
  const review = docs.get('review', monday)
  const [note, setNote] = useState((review?.note as string | undefined) ?? '')
  const go = (m: Day) => { setMonday(m); setNote((docs.get('review', m)?.note as string | undefined) ?? '') }
  const over = monday < current
  const first = started ? weekOf(started) : current
  const share = w.due ? Math.round((w.kept / w.due) * 100) : null
  return (
    <div className="page review">
      <header className="page-head"><h1>Weekly review</h1><span className="actions"><button type="button" className="link" disabled={monday <= first} onClick={() => go(addDays(monday, -7))}>Earlier week</button><button type="button" className="link" disabled={monday >= current} onClick={() => go(addDays(monday, 7))}>Later week</button></span></header>
      <p>{longDay(w.monday)} to {longDay(w.sunday)}{!over && '. This week is not over'}.</p>
      <section className="summary">
        <p className="lead">{share === null ? 'Nothing was due.' : <><b>{w.kept} of {w.due}</b> commitments kept, {share}%.</>}{w.unrecorded > 0 && <span className="small muted"> {w.unrecorded === 1 ? 'One day has' : `${w.unrecorded} days have`} no records and {w.unrecorded === 1 ? 'is' : 'are'} not counted.</span>}</p>
        <ol className="week big">{w.days.map((d) => <li key={d.day}><span className="slots" aria-hidden>{Array.from({ length: Math.max(1, d.due) }, (_, n) => <i key={n} data-on={n < d.kept ? '' : undefined} />)}</span><span aria-hidden>{d.day}</span><span className="sr">{d.day}: {d.kept} of {d.due}</span></li>)}</ol>
        <dl className="facts">
          <div><dt>XP earned</dt><dd>{w.xp}</dd></div><div><dt>Timed work</dt><dd>{w.minutes >= 60 ? `${Math.floor(w.minutes / 60)} h ${w.minutes % 60} min` : `${w.minutes} min`}</dd></div>
          <div><dt>Average sleep</dt><dd>{w.sleep === null ? '–' : `${w.sleep} h`}</dd></div><div><dt>Average energy</dt><dd>{w.energy === null ? '–' : `${w.energy} of 5`}</dd></div><div><dt>Average mood</dt><dd>{w.mood === null ? '–' : `${w.mood > 0 ? '+' : ''}${w.mood}`}</dd></div>
        </dl>
      </section>
      <div className="columns">
        <section><h2>Habits</h2>{w.habits.length ? <ul className="rows">{w.habits.map((h, i) => <li key={i}><span>{h.name}</span><span>{h.kept} of {h.of}</span></li>)}</ul> : <p className="small muted">No habit was due.</p>}</section>
        <section><h2>Missed</h2>{w.missed.length ? <ul className="rows">{[...new Set(w.missed.map((m) => m.title))].map((title) => <li key={title}><span>{title}</span><span className="small muted">{[...new Set(w.missed.filter((m) => m.title === title).map((m) => dayName(m.day)))].join(', ')}</span></li>)}</ul> : <p className="small muted">Nothing.</p>}</section>
        <section><h2>Attributes that moved</h2>{w.moved.length ? <ul className="rows">{w.moved.map((m) => <li key={m.name}><span>{m.name}</span><span>{m.from} to {m.to}</span></li>)}</ul> : <p className="small muted">None by three points or more.</p>}</section>
      </div>
      {over && (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); actions.finishReview(monday, note) }}>
          <Text label="What will you change next week?" rows={3} value={note} onChange={setNote} />
          <div className="bar-row"><h2>Objectives for this week</h2>{weekly.length < 3 && <button type="button" className="link" onClick={() => openSheet({ kind: 'weekly' })}>Add an objective</button>}</div>
          {weekly.length > 0 ? <ul className="rows">{weekly.map((q) => <li key={q.id}><span>{q.title}</span><span className="small muted">Rank {q.rank}</span></li>)}</ul> : <p className="small muted">None yet. Up to three help more than ten.</p>}
          <div className="actions"><button type="submit" className="btn primary">{review?.done ? 'Save note' : 'Finish review'}</button>{!!review?.done && <span className="small muted" role="status">Reviewed</span>}</div>
        </form>
      )}
    </div>
  )
}
