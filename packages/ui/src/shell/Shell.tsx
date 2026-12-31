import { levelFromXp } from '@kaizen/core'
import { type ReactNode, useEffect, useState } from 'react'
import type { SectionId, ViewData } from '../model.ts'
import { XpBar } from '../parts/XpBar.tsx'
import { groupOf, hashFor, NAV, type NavItem } from './nav.ts'

const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })
const date = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 10_000)
    return () => clearInterval(id)
  }, [])
  return now
}

function NavLink({ item, current }: { item: NavItem; current: SectionId }) {
  return (
    <a href={`#${hashFor(item.id)}`} aria-current={item.id === current ? 'page' : undefined} data-planned={item.release ? '' : undefined}>
      {item.label}
      {item.release && <small title={`Planned: release ${item.release}`}>R{item.release}<span className="sr"> (planned)</span></small>}
    </a>
  )
}

const Gear = () => <svg viewBox="0 0 22 18" width="22" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M11 6.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6ZM11 1v2.4M11 14.6V17M3 9h2.4M16.6 9H19M5.3 3.3 7 5M15 13l1.7 1.7M16.7 3.3 15 5M7 13l-1.7 1.7" /></svg>

function Week({ week }: { week: ViewData['week'] }) {
  const kept = week.reduce((n, d) => n + d.kept, 0)
  const due = week.reduce((n, d) => n + d.due, 0)
  return (
    <section>
      <p className="small" style={{ marginBottom: 8 }}>{kept} of {due} commitments kept in seven days</p>
      <ol className="week">
        {week.map((d, i) => (
          <li key={i}>
            <span className="slots" aria-hidden>
              {Array.from({ length: Math.max(d.due, 1) }, (_, n) => <i key={n} data-on={n < d.kept ? '' : undefined} />)}
            </span>
            <span aria-hidden>{d.day}</span>
            <span className="sr">{d.day}: {d.kept} of {d.due}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

const TAB_ICONS: Record<string, string> = {
  Today: 'M11 1 21 6 11 11 1 6ZM1 11l10 5 10-5',
  System: 'M11 1 20 5.5v7L11 17l-9-4.5v-7ZM11 5l5 2.5v3L11 13l-5-2.5v-3Z',
  Log: 'M3 1h16v16H3ZM7 6h8M7 10h8',
  Work: 'M1 3h6v6H1ZM1 13h6M11 5h10M11 13h10',
  Analytics: 'M1 17V9M8 17V3M15 17v-6M21 17V6',
}

interface Props {
  view: ViewData
  current: SectionId
  /** Goes under the week in the rail. Empty on Today, where the System speaks on the stage. */
  railFoot?: ReactNode
  children: ReactNode
}

export function Shell({ view, current, railFoot, children }: Props) {
  const now = useNow()
  const { level, into, needed } = levelFromXp(view.xp)
  const group = groupOf(current)
  return (
    <div className="shell">
      <aside className="rail">
        <div className="clock-row">
          <p className="num clock"><time>{time.format(now)}</time></p>
          <a className="gear" href="#settings" aria-label="Settings" aria-current={current === 'settings' ? 'page' : undefined}><Gear /></a>
          <p className="small muted">{date.format(now)}</p>
        </div>
        <div>
          <p className="rank-line"><span>Level {level}</span><span>Rank {view.rank.rank}</span></p>
          <XpBar xp={view.xp} />
          <p className="small muted">{into} of {needed} XP</p>
        </div>
        <nav aria-label="Sections">
          {NAV.map((g) => (
            <div key={g.group}>
              {g.items.length > 1 && <h2>{g.group}</h2>}
              {g.items.map((i) => <NavLink key={i.id} item={i} current={current} />)}
            </div>
          ))}
        </nav>
        <div className="rail-foot"><Week week={view.week} />{railFoot}</div>
      </aside>

      <header className="strip">
        <p className="num" aria-label={`Level ${level}`}>{level}</p>
        <div>
          <p className="rank-line small"><span>Rank {view.rank.rank}</span><span className="muted">{into} of {needed} XP</span></p>
          <XpBar xp={view.xp} />
        </div>
        <a className="gear" href="#settings" aria-label="Settings" aria-current={current === 'settings' ? 'page' : undefined}><Gear /></a>
      </header>
      {group && group.items.length > 1 && (
        <nav className="subnav" aria-label={group.group}>
          {group.items.map((i) => <NavLink key={i.id} item={i} current={current} />)}
        </nav>
      )}

      <main id="main">{children}</main>

      <nav className="tabs" aria-label="Main">
        {NAV.map((g) => (
          <a key={g.group} href={`#${hashFor(g.items[0]!.id)}`} aria-current={g === group ? 'page' : undefined}>
            <svg viewBox="0 0 22 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d={TAB_ICONS[g.group]} /></svg>
            {g.group}
          </a>
        ))}
      </nav>
    </div>
  )
}
