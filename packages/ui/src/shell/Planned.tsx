import type { NavItem } from './nav.ts'

export function Planned({ item }: { item: NavItem }) {
  return (
    <div className="planned">
      <p className="badge small">Planned: release {item.release}</p>
      <h1>{item.label}</h1>
      <p>{item.promise}</p>
      <p className="muted small">This section is not built yet, so it shows no data.</p>
      <a className="btn" href="#today">Back to Today</a>
    </div>
  )
}
