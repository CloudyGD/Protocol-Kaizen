import { addDays, dayName } from '@kaizen/core'
import type { HabitView } from '../model.ts'
import { openSheet, useActions, useKaizen, useView } from '../use.ts'
import { longDay } from './Today.tsx'

function kept(h: HabitView): string {
  if (h.of === 0) return h.mode === 'avoid' ? 'Counting starts today' : h.schedule.type === 'week' ? `${h.thisWeek} of ${h.schedule.times} this week` : 'Nothing to count yet'
  return `Kept ${h.kept} of ${h.of} times in 28 days`
}

function Card({ h }: { h: HabitView }) {
  const { today } = useView(), actions = useActions(), docs = useKaizen((s) => s.docs)
  const avoid = h.mode === 'avoid'
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  return (
    <li className="habit">
      <div>
        <h2>{h.name}</h2>
        <p className="small muted">{avoid ? 'Avoid' : h.schedules}. {kept(h)}{h.streak > 1 && `, ${h.streak} in a row`}.</p>
        <button type="button" className="link" onClick={() => openSheet({ kind: 'habit', habit: h.id })}>Change<span className="sr"> {h.name}</span></button>
      </div>
      <div className="last-week" role="group" aria-label={avoid ? `Slips with ${h.name}` : `${h.name}, last seven days`}>
        {days.map((d) => {
          const t = docs.get('tick', `${h.id}:${d}`)
          const on = !!(avoid ? t?.slip : t?.done)
          return <button key={d} type="button" disabled={d < h.since} aria-pressed={on} data-slip={avoid ? '' : undefined} aria-label={`${longDay(d)}: ${on ? (avoid ? 'slipped' : 'done') : avoid ? 'no slip' : 'not done'}`} onClick={() => (avoid ? actions.toggleSlip(h.id, d) : actions.toggleHabit(h.id, d))}><i aria-hidden>{on ? (avoid ? '×' : '✓') : ''}</i><span aria-hidden>{dayName(d)}</span></button>
        })}
      </div>
      <div className="strip12" role="img" aria-label={`Twelve weeks of ${h.name}: ${h.marks.filter((m) => m.mark === 'kept').length} days kept, ${h.marks.filter((m) => m.mark === 'missed').length} missed`}>
        {h.marks.map((m) => <i key={m.day} data-mark={m.mark} title={`${longDay(m.day)}: ${{ kept: 'kept', missed: 'missed', unrecorded: 'nothing recorded', free: 'not due' }[m.mark]}`} />)}
      </div>
    </li>
  )
}

export function Habits() {
  const { habits } = useView()
  const build = habits.filter((h) => h.mode === 'build'), avoid = habits.filter((h) => h.mode === 'avoid')
  return (
    <div className="page">
      <header className="page-head"><h1>Habits</h1><button type="button" className="btn primary" onClick={() => openSheet({ kind: 'habit' })}>Add a habit</button></header>
      {habits.length === 0 && <p className="empty">No habits yet. Start with one that takes ten minutes or less.</p>}
      {build.length > 0 && <ul className="habit-list">{build.map((h) => <Card key={h.id} h={h} />)}</ul>}
      {avoid.length > 0 && <><h2 className="group">Avoiding</h2><p className="small muted">Mark only the days you slipped. A clean week pays <span className="xp-text">20 XP</span>.</p><ul className="habit-list">{avoid.map((h) => <Card key={h.id} h={h} />)}</ul></>}
      {habits.length > 0 && <p className="legend small muted"><span><i data-mark="kept" />Kept</span><span><i data-mark="missed" />Missed</span><span><i data-mark="unrecorded" />Nothing recorded that day</span><span><i data-mark="free" />Not due, or today</span></p>}
    </div>
  )
}
