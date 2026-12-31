import type { Kaizen } from '@kaizen/state'
import { Habits, Health, Journal, KaizenContext, LevelUp, Mood, navItem, Planned, Quests, Review, type SectionId, sectionFromHash, Settings, Sheets, Shell, Skills, System, Today, useKaizen, Voice, Welcome } from '@kaizen/ui'
import { Component, type ReactNode, useEffect, useState } from 'react'

function useSection(): SectionId {
  const [id, setId] = useState(() => sectionFromHash(location.hash))
  useEffect(() => {
    const go = () => { setId(sectionFromHash(location.hash)); scrollTo(0, 0) }
    addEventListener('hashchange', go)
    return () => removeEventListener('hashchange', go)
  }, [])
  return id
}

/** One broken screen must not take the others, or the export button, down with it. */
class Fence extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  render() {
    if (!this.state.error) return this.props.children
    return <div className="planned"><h1>This screen stopped working</h1><p>Your records are safe. Other sections still work, and Settings can export everything.</p><p className="small muted">{this.state.error.message}</p><button type="button" className="btn" onClick={() => this.setState({ error: null })}>Try again</button></div>
  }
}

function Warning() {
  const { saveError, unsaved, damaged } = useKaizen((s) => s)
  const [hidden, setHidden] = useState(false)
  if (saveError) return <p className="banner" role="alert">{unsaved} {unsaved === 1 ? 'change is' : 'changes are'} not saved yet ({saveError}). Keep the app open: it tries again by itself.</p>
  if (damaged > 0 && !hidden) return <p className="banner" role="alert">{damaged} damaged {damaged === 1 ? 'record was' : 'records were'} set aside. Everything else loaded. <button type="button" className="link" onClick={() => setHidden(true)}>Close</button></p>
  return null
}

function Screens() {
  const id = useSection()
  const { status, view, saveError, levelUp, dismissLevelUp, actions } = useKaizen((s) => s)
  const flat = useKaizen((s) => !!s.docs.get('profile', 'me')?.flat)
  if (status === 'loading') return <main className="planned"><p role="status">Loading your records</p></main>
  if (status === 'failed') return <main className="planned"><h1>Your records could not be opened</h1><p>Nothing was changed or deleted. If the app is already open in another window, close that one first.</p><p className="small muted">{saveError}</p><button type="button" className="btn primary" onClick={() => location.reload()}>Try again</button></main>
  if (!view.started) return <><Warning /><Welcome /></>
  const item = navItem(id)
  const go = (to: SectionId) => { location.hash = navItem(to).release ? `plan-${to}` : to }
  const screen: Partial<Record<SectionId, ReactNode>> = {
    today: <Today flat={flat} go={go} />, system: <System />, skills: <Skills flat={flat} setFlat={(f) => actions.setProfile({ flat: f })} />,
    journal: <Journal />, mood: <Mood />, health: <Health />, habits: <Habits />, quests: <Quests />, review: <Review />, settings: <Settings />,
  }
  return (
    <>
      <Shell view={view} current={id} railFoot={id === 'today' ? undefined : <Voice place="rail" />}>
        <Warning />
        <Fence key={id}>{item.release ? <Planned item={item} /> : screen[id]}</Fence>
      </Shell>
      <Sheets />
      {levelUp !== null && <LevelUp level={levelUp} onClose={dismissLevelUp} />}
    </>
  )
}

export const App = ({ kaizen }: { kaizen: Kaizen }) => <KaizenContext value={kaizen}><Screens /></KaizenContext>
