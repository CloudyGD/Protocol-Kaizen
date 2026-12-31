/** How attribute scores are compared over time. Specification sections 3 and 5.3. */

export type Trend = 'rising' | 'steady' | 'falling' | 'unknown'

/** A score has to move this far over 28 days to count as a change. */
export const TREND_THRESHOLD = 3
export const CYCLE_DAYS = 28

export function trend(now: number | null, before: number | null): Trend {
  if (now === null || before === null) return 'unknown'
  const change = now - before
  if (change >= TREND_THRESHOLD) return 'rising'
  if (change <= -TREND_THRESHOLD) return 'falling'
  return 'steady'
}

export function summarise(trends: Trend[]): string {
  const words: [Trend, string][] = [
    ['rising', 'rising'],
    ['steady', 'steady'],
    ['falling', 'falling'],
    ['unknown', 'not enough data'],
  ]
  return words
    .map(([kind, word]) => [trends.filter((t) => t === kind).length, word] as const)
    .filter(([count]) => count > 0)
    .map(([count, word]) => `${count} ${word}`)
    .join(', ')
}

/** Day 1 to 28 of the current focus cycle. Dates are local calendar days, as YYYY-MM-DD. */
export function cycleDay(start: string, today: string): number {
  const days = Math.round((Date.parse(today) - Date.parse(start)) / 86_400_000)
  return (((days % CYCLE_DAYS) + CYCLE_DAYS) % CYCLE_DAYS) + 1
}
