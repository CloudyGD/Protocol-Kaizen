import type { Branch, SkillView } from '../model.ts'

export type Spot = [x: number, y: number, z: number]

const CENTRES: Record<string, Spot> = {
  Technical: [-3.5, 2, 0.6],
  Intellectual: [3.5, 2.1, -0.9],
  Physical: [3.5, -2.1, 0.9],
  Personal: [-3.4, -2.2, -0.6],
}

/** How far each branch is turned at the start. Chosen by search so that no two nodes overlap in the first view. */
const PHASE: Record<string, number> = { Technical: 3.68, Intellectual: 4.24, Physical: 4.1, Personal: 4.24 }

/** On a tall screen the branches move closer sideways and further apart vertically. */
export const branchCentres = (tall: boolean) =>
  Object.fromEntries(Object.entries(CENTRES).map(([b, [x, y, z]]) => [b, tall ? [x * 0.62, y * 1.5, z] : [x, y, z]])) as Record<Branch, Spot>

/** Spreads each branch evenly over a sphere around its own centre. The same skills always give the same picture. */
export function layoutNet(skills: Pick<SkillView, 'id' | 'branch'>[], tall = false, phase = PHASE): Record<string, Spot> {
  const spots: Record<string, Spot> = {}
  for (const [branch, [cx, cy, cz]] of Object.entries(branchCentres(tall)) as [Branch, Spot][]) {
    const own = skills.filter((s) => (s.branch in CENTRES ? s.branch : 'Personal') === branch)
    const radius = Math.max(1.35, 0.72 * Math.sqrt(own.length))
    own.forEach((s, i) => {
      const y = own.length === 1 ? 0 : 1 - (2 * (i + 0.5)) / own.length
      const ring = Math.sqrt(1 - y * y)
      const turn = i * Math.PI * (3 - Math.sqrt(5)) + (phase[branch] ?? 0)
      spots[s.id] = [cx + Math.cos(turn) * ring * radius * (tall ? 1 : 1.3), cy + y * radius, cz + Math.sin(turn) * ring * radius]
    })
  }
  return spots
}
