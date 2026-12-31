export type Point = [x: number, y: number]

export const CELLS = 10

export const spoke = (index: number, count: number, radius: number): Point => {
  const angle = (index / count) * 2 * Math.PI - Math.PI / 2
  return [Math.cos(angle) * radius, Math.sin(angle) * radius]
}

/** Corners of one series, clockwise from the top. Null when a score is missing: a partial shape would mislead. */
export function radarPoints(scores: (number | null)[], radius: number): Point[] | null {
  if (scores.some((s) => s === null)) return null
  return scores.map((s, i) => spoke(i, scores.length, (radius * s!) / 100))
}

/** How full each of the ten cells is, from 0 to 1. One cell stands for ten points. */
export const cellFills = (score: number | null): number[] =>
  Array.from({ length: CELLS }, (_, i) => Math.max(0, Math.min(1, (score ?? 0) / (100 / CELLS) - i)))
