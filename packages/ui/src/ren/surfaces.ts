/**
 * Ren's faces, as plain numbers. "Surface" is the ukagaka word for one drawing of a character.
 * The art file reads these, so a different drawing can reuse the same list.
 */
export const EXPRESSIONS = ['neutral', 'focused', 'pleased', 'proud', 'surprised', 'concerned', 'tired', 'deadpan'] as const
export type Expression = (typeof EXPRESSIONS)[number]
export type Pose = 'rest' | 'present'

export interface Surface {
  eye: 'open' | 'arc'
  /** How far the upper lid has dropped, in drawing units. An open eye is about 40 tall. */
  lid: number
  iris: number
  brow: { y: number; tilt: number }
  mouth: string
  mouthFilled?: boolean
  blush: number
  mark?: 'sweat' | 'spark' | 'shadow'
}

export const SURFACES: Record<Expression, Surface> = {
  neutral: { eye: 'open', lid: 4, iris: 1, brow: { y: 0, tilt: 0 }, mouth: 'M173 211q7 3 14 0', blush: 0.35 },
  focused: { eye: 'open', lid: 9, iris: 0.96, brow: { y: 6, tilt: 13 }, mouth: 'M173 212h14', blush: 0.2 },
  pleased: { eye: 'open', lid: 5, iris: 1.04, brow: { y: -3, tilt: -5 }, mouth: 'M167 207q13 13 26 0', blush: 0.7 },
  proud: { eye: 'arc', lid: 0, iris: 1, brow: { y: -5, tilt: -3 }, mouth: 'M166 205q14 4 28 0q-2 17-14 17t-14-17Z', mouthFilled: true, blush: 0.9 },
  surprised: { eye: 'open', lid: -3, iris: 0.78, brow: { y: -11, tilt: -3 }, mouth: 'M180 205c5 0 7 4 7 8s-3 8-7 8-7-4-7-8 2-8 7-8Z', mouthFilled: true, blush: 0.4, mark: 'spark' },
  concerned: { eye: 'open', lid: 6, iris: 0.96, brow: { y: -3, tilt: -19 }, mouth: 'M171 214q9-8 18 0', blush: 0.25, mark: 'sweat' },
  tired: { eye: 'open', lid: 20, iris: 1, brow: { y: 1, tilt: -10 }, mouth: 'M172 213q4-4 8 0t8 0', blush: 0.1, mark: 'shadow' },
  deadpan: { eye: 'open', lid: 17, iris: 0.94, brow: { y: 5, tilt: 0 }, mouth: 'M169 212h22', blush: 0 },
}
