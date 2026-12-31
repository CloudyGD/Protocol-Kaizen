import { type Day } from '@kaizen/core'
import type { CheckinInput } from '@kaizen/state'
import { lazy, type ReactNode, Suspense, useState } from 'react'
import { FEELINGS, type SectionId, type ViewData } from '../model.ts'
import { Choice, Tick } from '../parts/forms.tsx'
import { QuestRow } from '../parts/QuestRow.tsx'
import { Ruler } from '../parts/Ruler.tsx'
import { clockWords, elapsed, useSecond } from '../parts/sheets.tsx'
import { hashFor } from '../shell/nav.ts'
import { Guard } from '../three/Guard.tsx'
import { PlatformFlat } from '../three/PlatformFlat.tsx'
import { use3D } from '../three/support.ts'
import { openSheet, useActions, useKaizen, useView } from '../use.ts'
import { Voice } from '../voice/Voice.tsx'

const Platform = lazy(() => import('../three/Platform.tsx'))
const long = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
export const longDay = (day: Day) => long.format(new Date(day))

function summary({ quests, resting }: ViewData) {
  if (resting) return `Recovery mode since ${longDay(resting.from)}. Nothing is due.`
  if (quests.length === 0) return 'Nothing is due today.'
  const done = quests.filter((q) => q.done).length
  if (done === 0) return `${quests.length} ${quests.length === 1 ? 'quest is' : 'quests are'} open.`
  return done === quests.length ? `All ${done} quests are done.` : `${done} of ${quests.length} quests are done.`
}

/** What was entered but not recorded yet, so that looking at another section does not lose it. */
let unfinished: { day: Day; form: CheckinInput } | null = null

function Checkin() {
  const { checkin: c, habits, today } = useView()
  const actions = useActions()
  const [form, setForm] = useState<CheckinInput>(unfinished?.day === today && !c.saved ? unfinished.form : { sleep: c.sleep ?? 7, energy: c.energy ?? 3, water: c.water ?? 0, feeling: c.feeling, intensity: c.intensity, line: c.line })
  const set = (patch: Partial<CheckinInput>) => { const next = { ...form, ...patch }; unfinished = { day: today, form: next }; setForm(next) }
  const avoiding = habits.filter((h) => h.mode === 'avoid')
  return (
    <form className="checkin frame" onSubmit={(e) => { e.preventDefault(); if (c.saved) actions.undoCheckin(); else { unfinished = null; actions.saveCheckin(form) } }}>
      <h2>Check-in</h2>
      <fieldset disabled={!!c.saved} className="stack">
        <legend className="sr">How {today} is going</legend>
        <Choice legend="Main feeling" columns={3} value={form.feeling} onChange={(feeling) => set({ feeling })} options={FEELINGS.flatMap((g) => g.names.map((n) => ({ value: n, label: n, title: g.group })))} />
        {form.feeling && <Ruler label={`How ${form.feeling.toLowerCase()}`} min={1} max={5} value={form.intensity} read={`${form.intensity} of 5`} onChange={(intensity) => set({ intensity })} />}
        <Ruler label="Sleep" min={0} max={12} step={0.5} value={form.sleep} read={`${form.sleep} h`} onChange={(sleep) => set({ sleep })} />
        <Ruler label="Energy" min={1} max={5} value={form.energy} read={`${form.energy} of 5`} onChange={(energy) => set({ energy })} />
        <Ruler label="Water" min={0} max={12} value={form.water} read={`${form.water} ${form.water === 1 ? 'glass' : 'glasses'}`} onChange={(water) => set({ water })} />
        <div className="field"><label htmlFor="line">One line about today</label><textarea id="line" rows={2} value={form.line} onChange={(e) => set({ line: e.target.value })} /></div>
      </fieldset>
      {c.saved
        ? <p className="saved"><span>Recorded. 10 XP.</span><button type="submit" className="btn">Change</button></p>
        : <button type="submit" className="btn primary">Record check-in</button>}
      {avoiding.length > 0 && (
        <div className="avoiding">
          <h3>Avoiding</h3>
          {avoiding.map((h) => <Tick key={h.id} checked={h.slipped} onChange={() => actions.toggleSlip(h.id)}>{h.name}<span className="small muted">{h.slipped ? 'Slipped today' : 'Tick only if you slipped'}</span></Tick>)}
        </div>
      )}
    </form>
  )
}

function Notices() {
  const v = useView(), actions = useActions()
  const list: { key: string; text: string; go?: SectionId; act?: () => void; label: string }[] = []
  if (v.resting) list.push({ key: 'rest', text: 'Recovery mode is on.', act: () => actions.rest(false), label: 'End it' })
  if (v.reviewDue) list.push({ key: 'review', text: 'Last week is ready to review.', go: 'review', label: 'Review it' })
  if (v.focus.over || v.readyForFocus) list.push({ key: 'focus', text: v.focus.over ? 'This focus cycle is complete.' : 'Your first week is recorded.', act: () => openSheet({ kind: 'focus' }), label: 'Choose three areas' })
  const { ratings, tests } = v.checksDue
  if (ratings.length > 0) list.push({ key: 'rate', text: 'Your monthly self-rating is due.', act: () => openSheet({ kind: 'rate' }), label: 'Rate yourself' })
  if (tests.length > 0) list.push({ key: 'tests', text: `${tests.length === 1 ? 'A test is' : `${tests.length} tests are`} 28 days old.`, go: 'health', label: 'Test again' })
  if (v.missed.length > 0 && !v.resting) list.push({ key: 'missed', text: `${v.missed.length} missed ${v.missed.length === 1 ? 'quest is' : 'quests are'} still open.`, go: 'quests', label: 'Sort them out' })
  if (list.length === 0) return null
  return <ul className="notices">{list.map((n) => <li key={n.key}>{n.text} {n.go ? <a className="link" href={`#${hashFor(n.go)}`}>{n.label}</a> : <button type="button" className="link" onClick={n.act}>{n.label}</button>}</li>)}</ul>
}

export function SessionButton() {
  const timer = useKaizen((s) => s.timer)
  useSecond(!!timer?.started)
  return <button type="button" className="btn small-btn" data-running={timer ? '' : undefined} onClick={() => openSheet({ kind: 'session' })}>{timer ? `${timer.started ? 'Running' : 'Paused'}, ${clockWords(elapsed(timer))}` : 'Start a session'}</button>
}

export function Today({ flat, go }: { flat: boolean; go(id: SectionId): void }) {
  const view = useView()
  const three = use3D(flat)
  const flatView = <PlatformFlat blocks={view.blocks} />
  let stage: ReactNode = flatView
  if (three.on) stage = <Guard flat={flatView}><Suspense fallback={<div className="platform" />}><Platform blocks={view.blocks} go={go} /></Suspense></Guard>
  return (
    <div className="today">
      <section className="stage">
        <header><h1>{longDay(view.today)}</h1><p>{summary(view)}</p></header>
        {stage}
        <p className="key small muted">One layer is up to three records this week.{three.reason && ` ${three.reason}`}</p>
        <Voice place="stage" />
      </section>
      <section className="quests">
        <div className="bar-row"><h2>Quests</h2><SessionButton /><button type="button" className="btn small-btn" onClick={() => openSheet({ kind: 'quest' })}>Add a quest</button></div>
        <Notices />
        {view.quests.length > 0 ? <ul className="quest-list">{view.quests.map((q) => <QuestRow key={q.id} quest={q} />)}</ul>
          : <p className="muted empty">{view.resting ? 'Rest is recorded as rest, not as missed days.' : 'Add a quest of your own, or a habit on the Habits screen.'}</p>}
        {(view.waiting.length > 0 || view.weekly.length > 0) && <p className="small more"><a className="link" href="#quests">{view.waiting.length + view.weekly.length} more on the Quests screen</a></p>}
      </section>
      <Checkin key={`${view.today}${view.checkin.saved}`} />
    </div>
  )
}
