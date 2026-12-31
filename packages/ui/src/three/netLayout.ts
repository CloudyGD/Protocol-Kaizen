import type { Branch, SkillView } from '../model.ts'

export type Spot = [x: number, y: number, z: number]
export const BRANCH_AT: Record<Branch, Spot> = {
  Technical: [-3.6, 1.7, 0.6],
  Intellectual: [3.3, 2, -1.2],
  Physical: [3.5, -2, 1.2],
  Personal: [-3.1, -2.1, -0.8],
}

/** Spreads each branch evenly over a sphere around its own centre. The same skills always give the same picture. */
export function layoutNet(skills: Pick<SkillView, 'id' | 'branch'>[]): Record<string, Spot> {
  const spots: Record<string, Spot> = {}
  for (const [branch, [cx, cy, cz]] of Object.entries(BRANCH_AT)) {
    const own = skills.filter((s) => s.branch === branch)
    const radius = Math.max(1.35, 0.72 * Math.sqrt(own.length))
    own.forEach((s, i) => {
      const y = own.length === 1 ? 0 : 1 - (2 * (i + 0.5)) / own.length
      const ring = Math.sqrt(1 - y * y)
      const turn = i * Math.PI * (3 - Math.sqrt(5)) + cx
      spots[s.id] = [cx + Math.cos(turn) * ring * radius * 1.25, cy + y * radius, cz + Math.sin(turn) * ring * radius]
    })
  }
  return spots
}
