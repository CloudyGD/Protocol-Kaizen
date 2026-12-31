/**
 * Invented data for judging the look. It is labelled as sample data on every screen
 * and none of it is shipped in the real apps.
 */
import type { AttributeKind, AttributeView, BlockView, Branch, SectionId, SkillView, ViewData } from '@kaizen/ui'

const DAY = 86_400_000
const short = (back: number) => new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(Date.now() - back * DAY)

type Row = [id: string, name: string, kind: AttributeKind, how: string, now: number, before: number | null, baseline: number | null, hexagon: boolean, focus: boolean]
const ATTRIBUTES: Row[] = [
  ['strength', 'Strength', 'measured', 'Push-ups in one set: 23. Your floor is 5 and your target is 50.', 40, 36, 28, true, false],
  ['endurance', 'Endurance', 'measured', 'Distance in 12 minutes: 1.93 km. Your floor is 1.5 km and your target is 2.8 km.', 33, 35, 30, true, true],
  ['fitness', 'Physical Fitness', 'measured', 'Average of Strength, Endurance and a mobility test.', 38, 36, 30, false, false],
  ['discipline', 'Discipline', 'records', 'Commitments completed on time over 28 days, weighted by rank.', 72, 61, 40, true, false],
  ['consistency', 'Consistency', 'records', 'Share of the last eight weekly habit targets that you met.', 64, 58, 50, false, false],
  ['focus', 'Focus', 'records', 'Timed focused minutes over 28 days, against your target of 600 a week.', 55, 47, 38, true, true],
  ['intelligence', 'Intelligence', 'self-rated', 'Your monthly rating of five statements.', 60, 60, 58, false, false],
  ['knowledge', 'Knowledge', 'self-rated', 'Your monthly rating of five statements.', 52, 48, 44, true, false],
  ['creativity', 'Creativity', 'self-rated', 'Your monthly rating of five statements.', 45, 49, 50, false, true],
  ['social', 'Social Skills', 'self-rated', 'Your monthly rating of five statements.', 34, 34, 34, false, false],
  ['emotional', 'Emotional Intelligence', 'self-rated', 'Your monthly rating of five statements.', 50, 49, 46, true, false],
  ['problems', 'Problem Solving', 'self-rated', 'Your monthly rating of five statements.', 57, null, null, false, false],
]

const attributes = (empty: boolean): AttributeView[] =>
  ATTRIBUTES.map(([id, name, kind, how, now, before, baseline, onHexagon, focus]) => ({
    id, name, kind, onHexagon,
    how: empty && kind === 'measured' ? 'Choose a test and record a first result.' : how,
    now: empty ? null : now,
    before: empty ? null : before,
    baseline: empty ? null : baseline,
    focus: !empty && focus,
  }))

type SkillRow = [id: string, name: string, branch: Branch, xp: number, days: number | null, related: string[], attributes: string[], proof: string, met: boolean]
const SKILLS: SkillRow[] = [
  ['programming', 'Programming', 'Technical', 4_980, 0, ['os', 'logic', 'problem-solving'], ['Problem Solving', 'Knowledge'], 'Ship a program someone else uses', true],
  ['architecture', 'Computer Architecture', 'Technical', 1_240, 9, ['electronics', 'os'], ['Knowledge'], 'Explain a CPU pipeline from memory', false],
  ['electronics', 'Electronics', 'Technical', 520, 41, ['architecture'], ['Knowledge'], 'Build a circuit you designed yourself', false],
  ['os', 'Operating Systems', 'Technical', 1_710, 4, ['programming', 'architecture', 'security'], ['Knowledge'], 'Write a working shell', false],
  ['maths', 'Mathematics', 'Technical', 940, 16, ['logic', 'architecture'], ['Problem Solving'], 'Pass a linear algebra paper', false],
  ['security', 'Cybersecurity', 'Technical', 260, 63, ['os', 'programming'], ['Knowledge'], 'Solve ten beginner challenges', false],
  ['critical', 'Critical Thinking', 'Intellectual', 780, 6, ['logic', 'analysis'], ['Intelligence'], 'Change your mind in writing, with reasons', true],
  ['logic', 'Logic', 'Intellectual', 860, 12, ['critical', 'maths'], ['Intelligence'], 'Finish a proof-writing course', false],
  ['problem-solving', 'Problem Solving', 'Intellectual', 2_050, 1, ['programming', 'analysis'], ['Problem Solving'], 'Solve 50 medium puzzles', true],
  ['learning', 'Learning', 'Intellectual', 1_480, 0, ['critical', 'discipline'], ['Knowledge'], 'Teach a topic to someone else', false],
  ['analysis', 'Analytical Reasoning', 'Intellectual', 640, 20, ['critical', 'problem-solving'], ['Intelligence'], 'Write an analysis that changes a decision', false],
  ['strength', 'Strength', 'Physical', 1_150, 2, ['fitness'], ['Strength'], '25 push-ups in one set', false],
  ['endurance', 'Endurance', 'Physical', 890, 0, ['fitness', 'discipline'], ['Endurance'], 'Run 5 km without stopping', false],
  ['mobility', 'Mobility', 'Physical', 430, 0, ['fitness'], ['Physical Fitness'], 'Touch your toes with straight legs', true],
  ['fitness', 'General Fitness', 'Physical', 1_020, 0, ['strength', 'endurance', 'mobility'], ['Physical Fitness'], 'Train three times a week for eight weeks', false],
  ['discipline', 'Discipline', 'Personal', 1_900, 0, ['consistency', 'learning'], ['Discipline'], 'Keep one commitment for 90 days', false],
  ['consistency', 'Consistency', 'Personal', 1_660, 0, ['discipline'], ['Consistency'], 'Finish a full focus cycle', true],
  ['communication', 'Communication', 'Personal', 310, 24, ['empathy'], ['Social Skills'], 'Give a talk of ten minutes', false],
  ['empathy', 'Emotional Intelligence', 'Personal', 360, 8, ['communication'], ['Emotional Intelligence'], 'Resolve a conflict calmly', false],
  ['creativity', 'Creativity', 'Personal', 590, 33, ['communication', 'programming'], ['Creativity'], 'Finish and show a creative piece', false],
]

const RECENT: Record<string, { text: string; when: string }[]> = {
  programming: [
    { text: 'Wrote the tokenizer for the Rust parser, 75 minutes', when: 'Yesterday' },
    { text: 'Read about ownership, 40 minutes', when: '2 days ago' },
    { text: 'Fixed the escape-sequence bug, 50 minutes', when: '4 days ago' },
  ],
  endurance: [{ text: 'Easy run, 20 minutes', when: 'Today' }, { text: 'Distance test, 1.93 km', when: '6 days ago' }],
}

const skills = (empty: boolean): SkillView[] =>
  SKILLS.map(([id, name, branch, xp, days, related, attrs, proof, met]) => ({
    id, name, branch, related,
    attributes: attrs,
    xp: empty ? 0 : xp,
    daysSince: empty ? null : days,
    proofs: [{ text: proof, met: !empty && met }],
    recent: empty ? [] : (RECENT[id] ?? []),
  }))

const BLOCKS: [SectionId, string, number][] = [
  ['journal', 'Journal', 5], ['mood', 'Mood', 9], ['health', 'Health', 12], ['habits', 'Habits', 15],
  ['quests', 'Quests', 18], ['projects', 'Projects', 6], ['goals', 'Goals', 0], ['skills', 'Skills', 11],
]
const blocks = (empty: boolean): BlockView[] =>
  BLOCKS.map(([id, label, records]) => ({
    id, label,
    records: empty ? 0 : records,
    ...(id === 'projects' && !empty ? { alert: 'Tokenizer tests due tomorrow' } : {}),
  }))

const week = (kept: number[], due: number[]) => kept.map((k, i) => ({ day: short(6 - i), kept: k, due: due[i]! }))

export const sampleView = (): ViewData => ({
  sample: true,
  xp: 4_400,
  rank: 'D',
  quests: [
    { id: 'study', title: 'Study ownership and lifetimes without interruption', rank: 'C', source: 'Focus', done: false, counts: ['skills'] },
    { id: 'tokenizer', title: 'Finish the tokenizer tests', rank: 'C', source: 'Project: Rust parser', done: false, due: 'Due tomorrow', counts: ['projects', 'skills'] },
    { id: 'sketch', title: 'Sketch three ideas for the error screen', rank: 'D', source: 'Creativity', done: false, counts: ['skills'] },
    { id: 'run', title: 'Run for 20 minutes at an easy pace', rank: 'D', source: 'Endurance', done: true, counts: ['health', 'skills'] },
    { id: 'read', title: 'Read ten pages', rank: 'E', source: 'Habit, 24 of the last 28 days', done: true, counts: ['habits'] },
    { id: 'stretch', title: 'Stretch for ten minutes', rank: 'E', source: 'Habit, 26 of the last 28 days', done: true, counts: ['habits'] },
  ],
  attributes: attributes(false),
  skills: skills(false),
  blocks: blocks(false),
  habits: [
    { id: 'midnight', name: 'In bed before midnight', kept: 15, of: 28, done: false, rank: 'E' },
    { id: 'phone', name: 'No phone in bed', kept: 19, of: 28, done: false, rank: null },
  ],
  week: week([5, 6, 4, 6, 6, 3, 3], [6, 6, 6, 6, 6, 6, 6]),
  focus: { day: 11, areas: ['Endurance', 'Focus', 'Creativity'] },
  checkin: { feeling: null, intensity: 3, sleep: 7, energy: 3, line: '', saved: false },
})

export const firstDayView = (): ViewData => ({
  sample: false,
  xp: 0,
  rank: 'E',
  quests: [
    { id: 'first', title: 'Choose three habits to start with', rank: 'E', source: 'First week', done: false, counts: ['habits'] },
    { id: 'pushups', title: 'Strength test: push-ups in one set', rank: 'D', source: 'Baseline', done: false, counts: ['health'] },
    { id: 'distance', title: 'Endurance test: distance in 12 minutes', rank: 'C', source: 'Baseline', done: false, counts: ['health'] },
    { id: 'rate', title: 'Rate yourself on six attributes', rank: 'D', source: 'Baseline', done: false, counts: [] },
  ],
  attributes: attributes(true),
  skills: skills(true),
  blocks: blocks(true),
  habits: [],
  week: week([0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 4]),
  focus: { day: 1, areas: [] },
  checkin: { feeling: null, intensity: 3, sleep: 7, energy: 3, line: '', saved: false },
})
