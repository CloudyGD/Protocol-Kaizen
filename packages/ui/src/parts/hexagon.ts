export type Point = [x: number, y: number]

export const spoke = (index: number, count: number, radius: number): Point => {
  const angle = (index / count) * 2 * Math.PI - Math.PI / 2
  return [Math.cos(angle) * radius, Math.sin(angle) * radius]
}

/** Corners of one series, clockwise from the top. Null when a score is missing: a partial shape would mislead. */
export function hexPoints(scores: (number | null)[], radius: number): Point[] | null {
  if (scores.some((s) => s === null)) return null
  return scores.map((s, i) => spoke(i, scores.length, (radius * s!) / 100))
}
