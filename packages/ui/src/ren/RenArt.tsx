/**
 * Ren's painted figure. This is the "shell" in ukagaka terms: it takes an expression and knows nothing
 * about what she says, so the artwork can be replaced. The files are made by art/ren/build.py.
 */
import blink from './art/blink.webp'
import ascend from './art/neutral-ascend.webp'
import signal from './art/neutral-signal.webp'
import { type Expression, shownAs } from './surfaces.ts'

interface Props {
  expression: Expression
  /** Her accents turn violet at a level-up and stay mint otherwise. */
  light?: 'signal' | 'ascend'
  crop?: 'full' | 'bust'
}

export function RenArt({ expression, light = 'signal', crop = 'full' }: Props) {
  return (
    <span className="ren" data-crop={crop} role="img" aria-label={`Ren, ${shownAs(expression)}`}>
      <span className="ren-figure">
        <img src={light === 'ascend' ? ascend : signal} alt="" draggable={false} />
        <img className="ren-blink" src={blink} alt="" draggable={false} />
      </span>
    </span>
  )
}
