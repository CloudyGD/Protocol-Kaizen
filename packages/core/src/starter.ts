/**
 * Content every new owner starts with. It is the same on every device and is never stored:
 * an edit stores only what changed.
 */
import type { Catalogue } from './docs.ts'
import type { Fields } from './events.ts'
import type { Rank } from './progression.ts'
import type { Attribute, Habit, Skill, Template, Test } from './shapes.ts'

const RATE = 'Your monthly rating of five statements.'
export const HOW_RATED = RATE

const attribute = (a: Omit<Attribute, 'key'>) => ({ slot: null, ...a }) as unknown as Fields

const attributes: Record<string, Fields> = {
  strength: attribute({ name: 'Strength', kind: 'measured', slot: 0 }),
  endurance: attribute({ name: 'Endurance', kind: 'measured', slot: 1 }),
  fitness: attribute({ name: 'Physical Fitness', kind: 'measured', parts: ['strength', 'endurance'] }),
  discipline: attribute({ name: 'Discipline', kind: 'records', formula: 'discipline', slot: 3 }),
  consistency: attribute({ name: 'Consistency', kind: 'records', formula: 'consistency' }),
  focus: attribute({ name: 'Focus', kind: 'records', formula: 'focus', weeklyTarget: 300, slot: 2 }),
  intelligence: attribute({ name: 'Intelligence', kind: 'self-rated', statements: [
    'I understood new ideas well enough to use them', 'I could explain my reasoning step by step', 'I noticed when an argument did not hold',
    'I connected ideas from different fields', 'I kept several things in mind while working something out'] }),
  knowledge: attribute({ name: 'Knowledge', kind: 'self-rated', slot: 5, statements: [
    'I learned something new most weeks', 'I could explain what I learned to someone else', 'I remembered what I studied a month ago',
    'I studied on purpose, not only by accident', 'I checked facts before relying on them'] }),
  creativity: attribute({ name: 'Creativity', kind: 'self-rated', slot: 4, statements: [
    'I made something of my own', 'I found several ideas before choosing one', 'I tried an approach I had not used before',
    'I finished creative work that I started', 'I showed my work to someone'] }),
  social: attribute({ name: 'Social Skills', kind: 'self-rated', statements: [
    'I started conversations I could have avoided', 'I listened without planning my answer', 'I kept in touch with people who matter to me',
    'I said clearly what I meant', 'I handled disagreement without attacking or retreating'] }),
  emotional: attribute({ name: 'Emotional Intelligence', kind: 'self-rated', slot: 6, statements: [
    'I could name what I was feeling', 'I noticed what set a feeling off', 'I paused before reacting when upset',
    'I recovered from a bad moment within the day', 'I noticed how other people were feeling'] }),
  problems: attribute({ name: 'Problem Solving', kind: 'self-rated', statements: [
    'I broke hard problems into smaller ones', 'I kept working when the first idea failed', 'I tested my solution instead of assuming it worked',
    'I asked for help neither too early nor too late', 'I solved something that had stopped me before'] }),
}

const test = (t: Omit<Test, 'key'>) => t as unknown as Fields
const tests: Record<string, Fields> = {
  pushups: test({ attribute: 'strength', name: 'Push-ups in one set', unit: 'push-ups', floor: 0, target: 50, how: 'As many as you can with good form, without a rest.' }),
  plank: test({ attribute: 'strength', name: 'Plank', unit: 'seconds', floor: 0, target: 240, how: 'On your forearms with a straight back, until form breaks.' }),
  pullups: test({ attribute: 'strength', name: 'Pull-ups in one set', unit: 'pull-ups', floor: 0, target: 15, how: 'From a full hang, chin over the bar.' }),
  distance12: test({ attribute: 'endurance', name: 'Distance in 12 minutes', unit: 'km', floor: 1, target: 3, how: 'Run or walk as far as you can in 12 minutes on flat ground.' }),
  run5k: test({ attribute: 'endurance', name: 'Time for 5 km', unit: 'minutes', floor: 45, target: 20, how: 'Run or walk 5 km. Lower is better.' }),
  restpulse: test({ attribute: 'endurance', name: 'Resting pulse', unit: 'beats a minute', floor: 90, target: 50, how: 'Count for a minute just after waking. Lower is better.' }),
  toes: test({ attribute: 'fitness', name: 'Reach past your toes', unit: 'cm', floor: -20, target: 15, how: 'Sit with straight legs and reach forward. Measure from your toes; short of them is negative.' }),
}

const skill = (name: string, branch: Skill['branch'], attrs: string[], related: string[], proof: string) => ({ name, branch, attributes: attrs, related, proofs: [{ id: '1', text: proof }] }) as unknown as Fields
const skills: Record<string, Fields> = {
  programming: skill('Programming', 'Technical', ['problems', 'knowledge'], ['os', 'logic', 'problem-solving'], 'Ship a program someone else uses'),
  architecture: skill('Computer Architecture', 'Technical', ['knowledge'], ['electronics', 'os'], 'Explain a CPU pipeline from memory'),
  electronics: skill('Electronics', 'Technical', ['knowledge'], ['architecture'], 'Build a circuit you designed yourself'),
  os: skill('Operating Systems', 'Technical', ['knowledge'], ['programming', 'architecture', 'security'], 'Write a working shell'),
  maths: skill('Mathematics', 'Technical', ['problems'], ['logic', 'architecture'], 'Pass a past exam paper'),
  security: skill('Cybersecurity', 'Technical', ['knowledge'], ['os', 'programming'], 'Solve ten beginner challenges'),
  critical: skill('Critical Thinking', 'Intellectual', ['intelligence'], ['logic', 'analysis'], 'Change your mind in writing, with reasons'),
  logic: skill('Logic', 'Intellectual', ['intelligence'], ['critical', 'maths'], 'Finish a course on proofs'),
  'problem-solving': skill('Problem Solving', 'Intellectual', ['problems'], ['programming', 'analysis'], 'Solve 50 medium puzzles'),
  learning: skill('Learning', 'Intellectual', ['knowledge'], ['critical', 'discipline'], 'Teach a topic to someone else'),
  analysis: skill('Analytical Reasoning', 'Intellectual', ['intelligence'], ['critical', 'problem-solving'], 'Write an analysis that changes a decision'),
  strength: skill('Strength', 'Physical', ['strength'], ['fitness'], 'Do 25 push-ups in one set'),
  endurance: skill('Endurance', 'Physical', ['endurance'], ['fitness', 'discipline'], 'Run 5 km without stopping'),
  mobility: skill('Mobility', 'Physical', ['fitness'], ['fitness'], 'Touch your toes with straight legs'),
  fitness: skill('General Fitness', 'Physical', ['fitness'], ['strength', 'endurance', 'mobility'], 'Train three times a week for eight weeks'),
  discipline: skill('Discipline', 'Personal', ['discipline'], ['consistency', 'learning'], 'Keep one commitment for 90 days'),
  consistency: skill('Consistency', 'Personal', ['consistency'], ['discipline'], 'Finish a full focus cycle'),
  communication: skill('Communication', 'Personal', ['social'], ['empathy'], 'Give a talk of ten minutes'),
  empathy: skill('Emotional Intelligence', 'Personal', ['emotional'], ['communication'], 'Resolve a conflict calmly'),
  creativity: skill('Creativity', 'Personal', ['creativity'], ['communication', 'programming'], 'Finish and show a creative piece'),
}

type Line = [title: string, rank: Rank, skills: string[], minutes?: number]
const library: Record<string, Line[]> = {
  strength: [['Three sets of push-ups, close to your limit', 'D', ['strength']], ['Strength training for 20 minutes', 'C', ['strength', 'fitness'], 20], ['Squats or lunges for ten minutes', 'D', ['strength'], 10]],
  endurance: [['Walk or run for 20 minutes at an easy pace', 'D', ['endurance'], 20], ['Climb stairs or a hill for ten minutes', 'D', ['endurance'], 10], ['Move for 30 minutes without stopping', 'C', ['endurance', 'fitness'], 30]],
  fitness: [['Stretch hips, back and shoulders for 15 minutes', 'D', ['mobility'], 15], ['Balance on each leg for five minutes in total', 'E', ['mobility']], ['A mixed workout of 25 minutes', 'C', ['fitness'], 25]],
  discipline: [['Do the task you have been avoiding, first', 'C', ['discipline']], ['Finish one thing you left half done', 'D', ['discipline']], ['Write tomorrow\u2019s three most important tasks tonight', 'E', ['discipline']]],
  consistency: [['Do every habit due today before evening', 'D', ['consistency']], ['Repeat yesterday\u2019s best hour at the same time', 'D', ['consistency']], ['Lay out what tomorrow\u2019s first habit needs', 'E', ['consistency']]],
  focus: [['Work for 40 minutes without interruption', 'C', ['discipline'], 40], ['Two blocks of 25 minutes with your phone in another room', 'C', ['discipline'], 50], ['Read or study for 25 minutes with nothing else open', 'D', ['learning'], 25]],
  intelligence: [['Write an argument, then the best case against it', 'C', ['critical']], ['Explain something difficult in five plain sentences', 'D', ['analysis']], ['Solve one puzzle slightly above your level', 'D', ['logic']]],
  knowledge: [['Study one topic for 30 minutes and note three facts', 'C', ['learning'], 30], ['Read ten pages of non-fiction', 'D', ['learning']], ['Recall last week\u2019s notes from memory, then check', 'D', ['learning']]],
  creativity: [['Sketch or write three ideas for one problem', 'D', ['creativity']], ['Make something small and finish it today', 'C', ['creativity']], ['Copy a technique you admire, then change it', 'D', ['creativity']]],
  social: [['Start one conversation you could have avoided', 'D', ['communication']], ['Write to someone you have not spoken to this month', 'D', ['communication']], ['Ask someone a question and hear the whole answer', 'D', ['communication', 'empathy']]],
  emotional: [['Write down one strong feeling and what set it off', 'D', ['empathy']], ['Pause for a minute before one difficult reply', 'D', ['empathy']], ['Tell someone what you appreciate about them', 'D', ['empathy', 'communication']]],
  problems: [['Break one stuck problem into five smaller ones', 'D', ['problem-solving']], ['Work on a hard problem for 30 minutes before looking anything up', 'C', ['problem-solving'], 30], ['Fix one small thing that has annoyed you for weeks', 'D', ['problem-solving']]],
}

const templates: Record<string, Fields> = Object.fromEntries(Object.entries(library).flatMap(([attr, lines]) => lines.map(([title, rank, own, minutes], i) => [
  `${attr}-${i + 1}`,
  { title, rank, attribute: attr, skills: own, condition: minutes ? { type: 'minutes', target: minutes } : { type: 'manual' } } satisfies Omit<Template, 'key'> as Fields,
])))

export const STARTER: Catalogue = { attribute: attributes, test: tests, skill: skills, template: templates }

/** Offered at the start. Chosen ones become real habits. */
export const HABIT_IDEAS: Record<string, Pick<Habit, 'name' | 'mode' | 'rank' | 'schedule' | 'skills'>> = {
  read: { name: 'Read ten pages', mode: 'build', rank: 'E', schedule: { type: 'daily' }, skills: ['learning'] },
  stretch: { name: 'Stretch for ten minutes', mode: 'build', rank: 'E', schedule: { type: 'daily' }, skills: ['mobility'] },
  bed: { name: 'In bed before midnight', mode: 'build', rank: 'E', schedule: { type: 'daily' }, skills: [] },
  train: { name: 'Train for 30 minutes', mode: 'build', rank: 'D', schedule: { type: 'week', times: 3 }, skills: ['fitness'] },
  study: { name: 'Study for 25 minutes', mode: 'build', rank: 'D', schedule: { type: 'days', days: [0, 1, 2, 3, 4] }, skills: ['learning'] },
  tidy: { name: 'Tidy for ten minutes', mode: 'build', rank: 'E', schedule: { type: 'daily' }, skills: [] },
  plan: { name: 'Plan tomorrow', mode: 'build', rank: 'E', schedule: { type: 'daily' }, skills: ['discipline'] },
  phone: { name: 'No phone in bed', mode: 'avoid', rank: 'D', schedule: { type: 'daily' }, skills: ['discipline'] },
  scroll: { name: 'No scrolling before noon', mode: 'avoid', rank: 'D', schedule: { type: 'daily' }, skills: ['discipline'] },
}
