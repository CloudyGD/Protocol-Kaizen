import { describe, expect, it } from 'vitest'
import { cycleDay, levelFromXp, nextRank, RANK_XP, rankForLevel, skillLevelFromXp, summarise, trend } from '../src/index.ts'

describe('levels', () => {
  it.each([[0, 1], [99, 1], [100, 2], [2_699, 9], [2_700, 10], [10_450, 20], [31_450, 35], [63_700, 50], [142_450, 75]])(
    '%i XP is level %i', (xp, level) => expect(levelFromXp(xp).level).toBe(level))
  it('reports progress inside the level', () => expect(levelFromXp(130)).toEqual({ level: 2, into: 30, needed: 150 }))
  it.each([-1, Number.NaN, Infinity])('rejects %s XP', (xp) => expect(() => levelFromXp(xp)).toThrow(RangeError))
  it.each([[0, 1], [60, 2], [1_620, 10], [6_270, 20]])('%i skill XP is skill level %i', (xp, level) =>
    expect(skillLevelFromXp(xp).level).toBe(level))
})

describe('ranks', () => {
  it('pays the values in the specification', () => expect(RANK_XP).toEqual({ E: 10, D: 20, C: 40, B: 80, A: 160, S: 320 }))
  it.each([[1, 'E'], [9, 'E'], [10, 'D'], [19, 'D'], [20, 'C'], [35, 'B'], [50, 'A'], [75, 'S'], [120, 'S']] as const)(
    'level %i is rank %s', (level, rank) => expect(rankForLevel(level)).toBe(rank))
  it('sets a trial for each promotion', () => {
    expect(nextRank('E')).toEqual({ rank: 'D', level: 10, trial: 'C' })
    expect(nextRank('D')).toEqual({ rank: 'C', level: 20, trial: 'B' })
    expect(nextRank('A')).toEqual({ rank: 'S', level: 75, trial: 'S' })
    expect(nextRank('S')).toBeNull()
  })
})

describe('trends', () => {
  it.each([[53, 50, 'rising'], [52, 50, 'steady'], [48, 50, 'steady'], [47, 50, 'falling'], [null, 50, 'unknown'], [50, null, 'unknown']] as const)(
    '%s after %s is %s', (now, before, expected) => expect(trend(now, before)).toBe(expected))
  it('summarises in words', () => {
    const list = [...Array(5).fill('rising'), ...Array(4).fill('steady'), 'falling', 'unknown', 'unknown']
    expect(summarise(list)).toBe('5 rising, 4 steady, 1 falling, 2 not enough data')
  })
  it('leaves out empty groups', () => expect(summarise(['unknown', 'unknown'])).toBe('2 not enough data'))
})

describe('focus cycle', () => {
  it('counts the first day as day 1', () => expect(cycleDay('2026-12-21', '2026-12-21')).toBe(1))
  it('crosses a new year', () => expect(cycleDay('2026-12-21', '2027-01-02')).toBe(13))
  it('starts again after 28 days', () => expect(cycleDay('2026-12-01', '2026-12-29')).toBe(1))
})
