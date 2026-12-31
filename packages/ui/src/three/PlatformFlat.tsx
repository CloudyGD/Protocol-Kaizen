import type { BlockView } from '../model.ts'
import { hashFor } from '../shell/nav.ts'
import { layersFor } from './blocks.ts'

export function PlatformFlat({ blocks }: { blocks: BlockView[] }) {
  return (
    <ul className="platform-flat">
      {blocks.map((b) => (
        <li key={b.id} data-alert={b.alert ? '' : undefined}>
          <a href={`#${hashFor(b.id)}`}>
            <span>{b.label}</span>
            <span className="layers" aria-hidden>{Array.from({ length: layersFor(b.records) }, (_, i) => <i key={i} />)}</span>
            <b>{b.records}<span className="sr"> records this week</span></b>
            {b.alert && <em>{b.alert}</em>}
          </a>
        </li>
      ))}
    </ul>
  )
}
