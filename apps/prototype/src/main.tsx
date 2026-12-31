import '@kaizen/ui/theme.css'
import './proto.css'
import { Companion, hashFor, LevelUp, navItem, Planned, RenSheet, type SectionId, sectionFromHash, Shell, Skills, System, Today, useCompanion } from '@kaizen/ui'
import { useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { useProto } from './store.ts'

function useRoute() {
  const [route, setRoute] = useState<SectionId>(() => sectionFromHash(location.hash))
  useEffect(() => {
    const read = () => { setRoute(sectionFromHash(location.hash)); scrollTo(0, 0) }
    addEventListener('hashchange', read)
    return () => removeEventListener('hashchange', read)
  }, [])
  return route
}

const go = (id: SectionId) => { location.hash = hashFor(id) }

function App() {
  const p = useProto()
  const route = useRoute()
  const ren = useCompanion(p.view, p.levelUp, p.mode)
  const close = useCallback(() => useProto.getState().dismissLevelUp(), [])
  const item = navItem(route)

  // The rail and screens sit below the prototype bar, whose height changes when it wraps.
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('.protobar')!
    const watch = new ResizeObserver(() => document.documentElement.style.setProperty('--banner', `${bar.offsetHeight}px`))
    watch.observe(bar)
    return () => watch.disconnect()
  }, [])

  const screen = () => {
    if (item.release) return <Planned item={item} />
    switch (route) {
      case 'system': return <System view={p.view} />
      case 'skills': return <Skills view={p.view} flat={p.flat} setFlat={p.setFlat} />
      case 'companion': return <RenSheet />
      default: return <Today view={p.view} flat={p.flat} actions={{ ...p, go }} companion={<Companion view={p.view} state={ren} place="stage" />} />
    }
  }

  return (
    <>
      <div className="protobar">
        <span>{p.mode === 'sample' ? 'Prototype with sample data. Nothing is saved.' : 'Prototype of your first day. Nothing is saved.'}</span>
        <span className="toggle" role="group" aria-label="Data shown">
          <button type="button" aria-pressed={p.mode === 'sample'} onClick={() => p.setMode('sample')}>Sample data</button>
          <button type="button" aria-pressed={p.mode === 'first-day'} onClick={() => p.setMode('first-day')}>First day</button>
        </span>
      </div>
      <Shell view={p.view} current={route} railFoot={route === 'system' || route === 'skills' || item.release ? <Companion view={p.view} state={ren} place="rail" /> : undefined}>
        <div key={p.mode}>{screen()}</div>
      </Shell>
      {p.levelUp !== null && <LevelUp level={p.levelUp} onClose={close} />}
    </>
  )
}

/** Where the page is hosted, a new version reloads it. This carries the visitor's clicks across that reload. */
interface Hot { data?: Kept; snapshot(read: () => Kept): void; ready?(start: (kept?: Kept) => void): void }
type Kept = Pick<ReturnType<typeof useProto.getState>, 'mode' | 'view' | 'flat'>
const hot = (window as { claude?: { hot?: Hot } }).claude?.hot

function start(kept?: Partial<Kept>) {
  if (kept?.view) useProto.setState(kept)
  createRoot(document.getElementById('root')!).render(<App />)
}
hot?.snapshot(() => { const { mode, view, flat } = useProto.getState(); return { mode, view, flat } })
if (hot?.ready) hot.ready(start)
else start(hot?.data)
