import { describe, expect, it } from 'vitest'
import { addDays, answer, buildView, Docs, eachDay, exportFile, readFile, speak, STARTER } from '../src/index.ts'
import { kit } from './kit.ts'

const MON = '2027-01-04'
const at = (n: number) => addDays(MON, n)
const noon = (day: string) => new Date(`${day}T12:00:00`)

describe('the view', () => {
  it('lists focus quests, then deadlines, then habits, six at most', () => {
    const k = kit(); k.start(MON); k.set('cycle', MON, { areas: ['focus', 'strength', 'creativity'] })
    for (const a of ['focus', 'strength', 'creativity']) k.quest(`d:${MON}:${a}`, MON, { done: false, attribute: a, source: a, template: 'x' })
    k.quest('own', at(1), { done: false, deadline: true, title: 'Tokenizer tests' }); k.quest('later', at(9), { done: false, deadline: true, title: 'Later' })
    for (let i = 0; i < 4; i++) k.habit(`h${i}`)
    const v = buildView(k.docs, MON)
    expect(v.quests.map((q) => q.id)).toEqual([`d:${MON}:focus`, `d:${MON}:strength`, `d:${MON}:creativity`, 'own', 'habit:h0', 'habit:h1'])
    expect(v.quests[3]!.due).toBe('Due tomorrow')
    expect(v.waiting.map((q) => q.id)).toEqual(['habit:h2', 'habit:h3', 'later'])
    expect(v.blocks.find((b) => b.id === 'quests')!.alert).toBe('Tokenizer tests, due tomorrow')
  })
  it('invents nothing on the first day', () => {
    const k = kit(); k.start(MON); const v = buildView(k.docs, MON)
    expect(v.xp).toBe(0)
    expect(v.attributes.every((a) => a.now === null && a.before === null && a.baseline === null)).toBe(true)
    expect(v.blocks.every((b) => b.records === 0)).toBe(true)
    expect(v.skills).toHaveLength(20)
  })
  it('counts the last seven days, including today, but no day without records', () => {
    const k = kit(); k.start(MON); k.habit('read'); for (const d of [at(0), at(1), at(3)]) k.tick('read', d)
    const w = buildView(k.docs, at(3)).week
    expect(w).toHaveLength(7)
    expect(w.map((d) => `${d.kept}/${d.due}`)).toEqual(['0/0', '0/0', '0/0', '1/1', '1/1', '0/0', '1/1'])
  })
  it('counts a habit over recorded days only, and today only once it is done', () => {
    const k = kit(); k.start(MON); k.habit('read'); k.tick('read', at(0)); k.checkin(at(1)); k.checkin(at(3))
    expect(buildView(k.docs, at(3)).habits[0]).toMatchObject({ kept: 1, of: 2 })
    k.tick('read', at(3)); expect(buildView(k.docs, at(3)).habits[0]).toMatchObject({ kept: 2, of: 3 })
  })
  it('explains a measured score with its own numbers', () => {
    const k = kit(); k.start(MON); k.set('result', 'r', { test: 'pushups', value: 20, day: MON })
    expect(buildView(k.docs, MON).attributes.find((a) => a.id === 'strength')!.how).toBe('Push-ups in one set: 20. Your floor is 0 and your target is 50.')
  })
})

describe('System messages', () => {
  const busy = () => { const k = kit(); k.start(MON); k.checkin(MON); k.quest('own', at(1), { done: false, deadline: true, title: 'Tokenizer tests' }); return buildView(k.docs, MON) }
  it('put an open deadline first and give the figures', () => {
    const line = speak(busy(), [], noon(MON))!
    expect(line.text).toBe('"Tokenizer tests" is due tomorrow. The rest of the list can wait for it.')
    expect(line.why.length).toBeGreaterThan(0)
  })
  it('do not repeat within 14 days', () => {
    const v = busy(), first = speak(v, [], noon(MON))!
    expect(speak(v, [{ key: first.key, at: noon(at(-13)).getTime() }], noon(MON))?.key).not.toBe(first.key)
    expect(speak(v, [{ key: first.key, at: noon(at(-15)).getTime() }], noon(MON))?.key).toBe(first.key)
  })
  it('stop at four a day and wait 90 minutes', () => {
    const v = busy(), ago = (m: number) => ({ key: `x${m}`, at: noon(MON).getTime() - m * 60_000 })
    expect(speak(v, [ago(89)], noon(MON))).toBeNull()
    expect(speak(v, [ago(91)], noon(MON))).not.toBeNull()
    expect(speak(v, [ago(100), ago(200), ago(300), ago(400)], noon(MON))).toBeNull()
  })
  it('keep quiet hours, across midnight', () => {
    const v = busy()
    expect(speak(v, [], new Date(`${MON}T22:30:00`))).toBeNull()
    expect(speak(v, [], new Date(`${MON}T06:59:00`))).toBeNull()
    expect(speak(v, [], new Date(`${MON}T07:00:00`))).not.toBeNull()
  })
  it('claim no numbers before there are records, and never speak as a character', () => {
    const k = kit(); k.start(MON); const v = buildView(k.docs, MON)
    expect(answer(v, 'status').text).not.toMatch(/\d/)
    for (const view of [v, busy()]) for (const q of ['status', 'next', 'week'] as const) expect(answer(view, q).text).not.toMatch(/\b(I|me|my)\b/)
  })
  it('suggest rest and company after two low weeks, without a diagnosis', () => {
    const k = kit(); k.start(MON)
    eachDay(MON, at(13)).forEach((d, i) => k.set('mood', `m${i}`, { day: d, feeling: 'Sad', intensity: 4 }))
    const line = speak(buildView(k.docs, at(13)), [], noon(at(13)))!
    expect(line.text).toMatch(/recovery mode/i)
    expect(line.text).toMatch(/someone you trust/)
  })
})

describe('export and import', () => {
  const k = kit(); k.start(MON); k.habit('read'); k.tick('read', MON); k.quest('q', MON)
  it('brings everything back', () => {
    const file = readFile(exportFile(k.events, 'dev', noon(MON)))
    if (!file.ok) throw new Error(file.reason)
    expect(new Docs(STARTER).apply(file.events).all('quest')).toEqual(k.docs.all('quest'))
    expect(file.from).toBe('dev')
  })
  it.each([
    ['not json at all', /not a Protocol-Kaizen file/], ['{"a":1}', /not a Protocol-Kaizen file/], ['[]', /not a Protocol-Kaizen file/],
    ['{"format":"protocol-kaizen","version":2,"events":[]}', /newer version/], ['{"format":"protocol-kaizen","version":1}', /damaged/],
  ])('refuses %s and says why', (text, reason) => {
    const file = readFile(text)
    expect(file.ok).toBe(false)
    if (!file.ok) expect(file.reason).toMatch(reason)
  })
  it('sets damaged records aside and counts them', () => {
    const raw = JSON.parse(exportFile(k.events, 'dev', noon(MON)))
    raw.events.push({ id: 'x' }, null, { ...raw.events[0], kind: 'virus' }, { ...raw.events[0], clock: 'zzz' })
    const file = readFile(JSON.stringify(raw))
    if (!file.ok) throw new Error(file.reason)
    expect([file.events.length, file.damaged]).toEqual([k.events.length, 4])
  })
})
