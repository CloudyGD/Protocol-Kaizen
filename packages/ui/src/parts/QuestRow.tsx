import { RANK_XP } from '@kaizen/core'
import type { QuestView } from '../model.ts'
import { openSheet, useActions } from '../use.ts'

/** One quest or habit. What finishing it needs, such as a result or a note, opens by itself. */
export function QuestRow({ quest: q }: { quest: QuestView }) {
  const actions = useActions()
  const { condition: c } = q
  const finish = () => {
    if (!q.done && c.type === 'test') return openSheet({ kind: 'test', test: c.test })
    if (!q.done && c.type === 'rating') return openSheet({ kind: 'rate' })
    if (!q.done && q.needsNote) return openSheet({ kind: 'note', quest: q.id })
    if (c.type === 'count') return actions.setCount(q.id, q.done ? 0 : c.target)
    actions.toggleQuest(q.id)
  }
  return (
    <li className="quest" data-due={q.due && !q.done && /today|tomorrow|overdue/i.test(q.due) ? '' : undefined}>
      <label>
        <input type="checkbox" checked={q.done} onChange={finish} />
        <span className="tick" aria-hidden />
        <span className="what"><b>{q.title}</b><span className="small muted">{q.source}{q.tries > 0 && `. Missed ${q.tries === 1 ? 'once' : `${q.tries} times`}`}{q.due && !q.done && <span className="due">{q.due}</span>}</span></span>
      </label>
      {!q.done && c.type === 'minutes' && <button type="button" className="link" onClick={() => openSheet({ kind: 'session', title: q.title, completes: [q.id], skills: q.skills, minutes: c.target })}>Time it</button>}
      {c.type === 'count' && !q.done && (
        <span className="stepper"><button type="button" aria-label={`One less for ${q.title}`} disabled={q.count === 0} onClick={() => actions.setCount(q.id, q.count - 1)}>−</button><span>{q.count} of {c.target} {c.unit}</span><button type="button" aria-label={`One more for ${q.title}`} onClick={() => actions.setCount(q.id, q.count + 1)}>+</button></span>
      )}
      <span className="pay small"><span>Rank {q.rank}</span><span className="xp-text">{RANK_XP[q.rank]} XP</span></span>
    </li>
  )
}
