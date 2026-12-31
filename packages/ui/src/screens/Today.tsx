import { RANK_XP } from '@kaizen/core'
import { lazy, type ReactNode, Suspense } from 'react'
import { type Checkin, FEELINGS, type QuestView, type SectionId, type ViewData } from '../model.ts'
import { Ruler } from '../parts/Ruler.tsx'
import { Guard } from '../three/Guard.tsx'
import { PlatformFlat } from '../three/PlatformFlat.tsx'
import { use3D } from '../three/support.ts'

const Platform = lazy(() => import('../three/Platform.tsx'))

export interface TodayActions {
  toggleQuest(id: string): void
  toggleHabit(id: string): void
  setCheckin(patch: Partial<Omit<Checkin, 'saved'>>): void
  saveCheckin(saved: boolean): void
  go(id: SectionId): void
}

const day = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

function summary(quests: QuestView[]) {
  const done = quests.filter((q) => q.done).length
  if (done === 0) return `${quests.length} quests are open.`
  return done === quests.length ? `All ${done} quests are done.` : `${done} of ${quests.length} quests are done.`
}

function Quest({ quest, toggle }: { quest: QuestView; toggle(id: string): void }) {
  return (
    <li>
      <label className="quest" data-due={quest.due && !quest.done ? '' : undefined}>
        <input type="checkbox" checked={quest.done} onChange={() => toggle(quest.id)} />
        <span className="tick" aria-hidden />
        <span className="what">
          <b>{quest.title}</b>
          <span className="small muted">{quest.source}{quest.due && !quest.done && <span className="alert">{quest.due}</span>}</span>
        </span>
        <span className="pay small"><span>Rank {quest.rank}</span><span className="xp-text">{RANK_XP[quest.rank]} XP</span></span>
      </label>
    </li>
  )
}

function CheckinForm({ view, actions }: { view: ViewData; actions: TodayActions }) {
  const c = view.checkin
  const set = actions.setCheckin
  return (
    <form className="checkin frame" onSubmit={(e) => { e.preventDefault(); actions.saveCheckin(!c.saved) }}>
      <h2>Check-in</h2>
      <fieldset disabled={c.saved}>
        <legend className="sr">How today is going</legend>
        <div className="feelings" role="radiogroup" aria-label="Main feeling">
          {FEELINGS.flatMap((g) => g.names.map((name) => (
            <label key={name} title={g.group}>
              <input type="radio" name="feeling" checked={c.feeling === name} onChange={() => set({ feeling: name })} />
              <span>{name}</span>
            </label>
          )))}
        </div>
        {c.feeling && <Ruler label={`How ${c.feeling.toLowerCase()}`} min={1} max={5} value={c.intensity} read={`${c.intensity} of 5`} onChange={(intensity) => set({ intensity })} />}
        <Ruler label="Sleep" min={0} max={12} step={0.5} value={c.sleep} read={`${c.sleep} h`} onChange={(sleep) => set({ sleep })} />
        <Ruler label="Energy" min={1} max={5} value={c.energy} read={`${c.energy} of 5`} onChange={(energy) => set({ energy })} />
        {view.habits.length > 0 && (
          <ul className="habits">
            {view.habits.map((h) => (
              <li key={h.id}>
                <label>
                  <input type="checkbox" checked={h.done} onChange={() => actions.toggleHabit(h.id)} />
                  <span className="tick" aria-hidden />
                  <span>{h.name}<span className="small muted">{h.kept} of the last {h.of} days</span></span>
                </label>
              </li>
            ))}
          </ul>
        )}
        <label className="line">
          <span>One line about today</span>
          <textarea id="line" rows={2} value={c.line} onChange={(e) => set({ line: e.target.value })} />
        </label>
      </fieldset>
      {c.saved
        ? <p className="saved"><span>Recorded. 10 XP.</span><button type="submit" className="btn">Undo</button></p>
        : <button type="submit" className="btn primary">Record check-in</button>}
    </form>
  )
}

export function Today({ view, flat, companion, actions }: { view: ViewData; flat: boolean; companion: ReactNode; actions: TodayActions }) {
  const three = use3D(flat)
  const flatView = <PlatformFlat blocks={view.blocks} />
  return (
    <div className="today">
      <section className="stage">
        <header>
          <h1>{day.format(new Date())}</h1>
          <p>{summary(view.quests)}</p>
        </header>
        {three.on
          ? <Guard flat={flatView}><Suspense fallback={<div className="platform" />}><Platform blocks={view.blocks} go={actions.go} /></Suspense></Guard>
          : flatView}
        <p className="key small muted">One layer is up to three records this week.{three.reason && ` ${three.reason}`}</p>
        {companion}
      </section>
      <section className="quests">
        <h2>Quests</h2>
        <ul>{view.quests.map((q) => <Quest key={q.id} quest={q} toggle={actions.toggleQuest} />)}</ul>
      </section>
      <CheckinForm view={view} actions={actions} />
    </div>
  )
}
