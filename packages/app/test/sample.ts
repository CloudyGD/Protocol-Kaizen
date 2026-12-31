/** Writes an export file full of invented records, for screenshots and speed checks. Never shipped. Usage: node --experimental-transform-types sample.ts <file> <days> [today] */
import { writeFileSync } from 'node:fs'
import { addDays, Clock, dayOf, exportFile, HABIT_IDEAS, type KaizenEvent, weekday } from '../../core/src/index.ts'

const [file, count = '70', now = dayOf(new Date())] = process.argv.slice(2)
const days = Number(count), today = now, start = addDays(today, 1 - days)
const clock = new Clock('sample')
const events: KaizenEvent[] = []
let at = Date.parse(start) + 12 * 3_600_000, seed = 7
const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const put = (kind: KaizenEvent['kind'], key: string, fields: Record<string, unknown>) => events.push({ id: `s${events.length}`, device: 'sample', clock: clock.next((at += 500)), v: 1, type: 'set', kind, key, fields })
put('profile', 'me', { name: 'Sample', started: start })
for (const [key, h] of Object.entries(HABIT_IDEAS)) if (key !== 'tidy' && key !== 'scroll') put('habit', key, { ...h, since: start })
const areas = [['focus', 'strength', 'creativity'], ['endurance', 'knowledge', 'emotional'], ['discipline', 'focus', 'social']]
const rated = ['intelligence', 'knowledge', 'creativity', 'social', 'emotional', 'problems']
const lines = ['Finished the parser and slept early.', 'Slow start, better evening.', 'Trained although it rained.', 'Too many tabs, too little work.', 'Called an old friend.']
for (let i = 0; i < days; i++) {
  const day = addDays(start, i), last = i === days - 1
  at = Math.max(at, Date.parse(day) + 8 * 3_600_000)
  if (i % 28 === 0) {
    if (i >= 7 || days < 40) put('cycle', day, { areas: areas[(i / 28) % 3]! })
    put('result', `pushups${i}`, { test: 'pushups', day, value: Math.round(14 + (i / 28) * 5) }); put('result', `distance${i}`, { test: 'distance12', day, value: 1.7 + i / 280 }); put('result', `toes${i}`, { test: 'toes', day, value: -6 + i / 14 })
    for (const [n, a] of rated.entries()) put('rating', `${a}:${day}`, { attribute: a, day, answers: [0, 1, 2, 3, 4].map((q) => Math.max(1, Math.min(5, Math.round(2.4 + ((n * 7 + q * 3) % 5) / 3 + (i / 28) * (n % 3 === 0 ? 0.6 : -0.15))))) })
  }
  if (chance() < 0.07 && !last) continue
  if (!last) {
    put('checkin', day, { day, sleep: Math.round((6 + chance() * 2.5) * 2) / 2, energy: 2 + Math.floor(chance() * 4), water: 3 + Math.floor(chance() * 6), saved: true })
    put('mood', `ci:${day}`, { day, feeling: ['Calm', 'Tired', 'Proud', 'Anxious', 'Content', 'Determined'][Math.floor(chance() * 6)], intensity: 2 + Math.floor(chance() * 3), made: `${day}T20:00:00Z` })
    put('journal', day, { line: lines[i % lines.length], ...(i % 3 === 0 ? { body: { text: `${lines[(i + 1) % lines.length]} Tomorrow I start with the hardest task.`, achieved: 'Two hours of real work.' } } : {}) })
  }
  for (const [key, h] of Object.entries(HABIT_IDEAS)) {
    if (key === 'tidy' || key === 'scroll') continue
    if (h.mode === 'avoid') { if (chance() < 0.06) put('tick', `${key}:${day}`, { habit: key, day, slip: true }); continue }
    if (h.schedule.type === 'days' && !h.schedule.days.includes(weekday(day))) continue
    if (chance() < (h.schedule.type === 'week' ? 0.42 : last ? 0.4 : 0.8)) put('tick', `${key}:${day}`, { habit: key, day, done: true })
  }
  if (!last && chance() < 0.7) put('session', `w${i}`, { title: ['Kernel study', 'Compiler project', 'Drawing', 'Logic problems'][i % 4], day, minutes: 25 + Math.floor(chance() * 60), intensity: 'moderate', skills: [['os', 'architecture'], ['programming'], ['creativity'], ['logic', 'maths']][i % 4], focused: true })
  if (!last && chance() < 0.6) put('quest', `q${i}`, { title: ['Write the lexer tests', 'Clean the desk', 'Send the application', 'Run 3 km'][i % 4], rank: ['C', 'D', 'B', 'C'][i % 4], scope: 'day', day, skills: [['programming'], [], ['communication'], ['endurance']][i % 4], source: 'Your own', done: chance() < 0.8, doneDay: day })
}
put('quest', 'due', { title: 'Tokenizer tests', rank: 'B', scope: 'day', day: addDays(today, 1), deadline: true, source: 'Your own', skills: ['programming'], done: false })
put('quest', 'pages', { title: 'Read the scheduler chapter', rank: 'D', scope: 'day', day: today, source: 'Your own', skills: ['os'], condition: { type: 'count', target: 24, unit: 'pages' }, count: 9, done: false })
put('quest', 'week', { title: 'Finish the tokenizer', rank: 'B', scope: 'week', day: addDays(today, 6 - weekday(today)), skills: ['programming'], done: false })
put('skill', 'programming', { 'met:1': addDays(today, -3) })
writeFileSync(file!, exportFile(events, 'sample'))
console.log(`${events.length} events over ${days} days`)
