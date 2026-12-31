/** Levels, ranks and XP values. Specification sections 5.1, 5.2 and 5.4. */

export type Rank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S'

/** One XP is about one minute of moderate effort. */
export const RANK_XP: Record<Rank, number> = { E: 10, D: 20, C: 40, B: 80, A: 160, S: 320 }

const RANK_STARTS: { rank: Rank; level: number; trial: Rank }[] = [
  { rank: 'E', level: 1, trial: 'E' },
  { rank: 'D', level: 10, trial: 'C' },
  { rank: 'C', level: 20, trial: 'B' },
  { rank: 'B', level: 35, trial: 'A' },
  { rank: 'A', level: 50, trial: 'S' },
  { rank: 'S', level: 75, trial: 'S' },
]

export interface LevelProgress {
  level: number
  /** XP earned since this level began. */
  into: number
  /** XP this level costs in total. */
  needed: number
}

function climb(xp: number, first: number, step: number): LevelProgress {
  if (!Number.isFinite(xp) || xp < 0) throw new RangeError(`XP must be zero or more, got ${xp}`)
  let level = 1
  let into = xp
  let needed = first
  while (into >= needed) {
    into -= needed
    level += 1
    needed += step
  }
  return { level, into, needed }
}

export const levelFromXp = (xp: number): LevelProgress => climb(xp, 100, 50)
export const skillLevelFromXp = (xp: number): LevelProgress => climb(xp, 60, 30)

/** The rank a level makes available. It is granted only once its trial is passed. */
export function rankForLevel(level: number): Rank {
  return RANK_STARTS.findLast((r) => level >= r.level)?.rank ?? 'E'
}

export function nextRank(rank: Rank): { rank: Rank; level: number; trial: Rank } | null {
  return RANK_STARTS[RANK_STARTS.findIndex((r) => r.rank === rank) + 1] ?? null
}
