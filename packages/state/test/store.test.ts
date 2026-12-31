import { addDays, Clock, exportFile, HABIT_IDEAS, type KaizenEvent, levelFromXp } from '@kaizen/core'
import { MemoryStore, type Store } from '@kaizen/storage'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createKaizen, type Kaizen } from '../src/store.ts'

const NOON = new Date('2027-01-04T12:00:00')
let apps: Kaizen[] = []
const open = async (store: Store = new MemoryStore(), now: Date = NOON) => {
  vi.setSystemTime(now)
  const k = createKaizen({ kind: 'web', version: 'test', openStore: async () => store, share: async () => 'x' })
  apps.push(k)
  await k.getState().start()
  return k
}
const begin = (k: Kaizen, habits: string[] = ['read']) => k.getState().actions.welcome({ name: 'Test', habits, tests: ['pushups'] })
const settle = () => vi.advanceTimersByTimeAsync(10)

beforeEach(() => { vi.useFakeTimers(); apps = [] })
afterEach(() => { for (const k of apps) k.getState().stop(); vi.useRealTimers() })

describe('the first launch', () => {
  it('waits for the welcome, then lists baseline quests and chosen habits', async () => {
    const k = await open(); expect(k.getState().view.started).toBeNull()
    begin(k)
    const v = k.getState().view
    expect([v.name, v.started]).toEqual(['Test', '2027-01-04'])
    expect(v.quests.map((q) => q.title)).toEqual(['Push-ups in one set: first test', 'Rate yourself on six attributes', HABIT_IDEAS.read!.name])
    expect(v.xp).toBe(0)
  })
})

describe('saving', () => {
  it('brings everything back after a restart', async () => {
    const store = new MemoryStore(), a = await open(store); begin(a); a.getState().actions.toggleHabit('read'); await settle()
    const b = await open(store)
    expect(b.getState().view).toEqual(a.getState().view)
    expect(b.getState().view.xp).toBe(10)
  })
  it('keeps a change on screen when saving fails, warns, and retries until it is stored', async () => {
    const store = new MemoryStore(), k = await open(store); begin(k); await settle()
    const real = store.append.bind(store); let broken = true
    store.append = async (e) => { if (broken) throw new Error('disk full'); return real(e) }
    k.getState().actions.toggleHabit('read'); await settle()
    expect(k.getState().view.xp).toBe(10)
    expect(k.getState().unsaved).toBe(1)
    expect(k.getState().saveError).toMatch(/disk full/)
    broken = false; await vi.advanceTimersByTimeAsync(60_000)
    expect([k.getState().unsaved, k.getState().saveError]).toEqual([0, null])
    expect((await store.load()).events.some((e) => e.kind === 'tick')).toBe(true)
  })
  it('sorts new events after old ones when the device time went back', async () => {
    const store = new MemoryStore(), a = await open(store); begin(a); a.getState().actions.toggleHabit('read'); await settle()
    const b = await open(store, new Date('2027-01-04T09:00:00')); b.getState().actions.toggleHabit('read')
    expect(b.getState().view.xp).toBe(0)
  })
  it('says so when the storage cannot be opened', async () => {
    const k = createKaizen({ kind: 'web', version: 't', openStore: async () => { throw new Error('locked') }, share: async () => null }); apps.push(k)
    await k.getState().start()
    expect([k.getState().status, k.getState().saveError]).toEqual(['failed', 'locked'])
  })
})

describe('days', () => {
  it('gives a tick at 01:30 on New Year to 31 December, and starts the new day at 04:00', async () => {
    const k = await open(new MemoryStore(), new Date('2026-12-31T23:00:00')); begin(k)
    vi.setSystemTime(new Date('2027-01-01T01:30:00')); await vi.advanceTimersByTimeAsync(31_000)
    expect(k.getState().view.today).toBe('2026-12-31')
    k.getState().actions.toggleHabit('read')
    vi.setSystemTime(new Date('2027-01-01T04:00:01')); await vi.advanceTimersByTimeAsync(31_000)
    const v = k.getState().view
    expect(v.today).toBe('2027-01-01')
    expect(v.habits[0]).toMatchObject({ done: false, kept: 1 })
  })
  it('writes focus quests once a cycle is chosen, and again each new day', async () => {
    const k = await open(); begin(k); k.getState().actions.chooseFocus(['focus', 'strength', 'social'])
    const first = k.getState().view.quests.slice(0, 3)
    expect(first.map((q) => q.source)).toEqual(['Focus', 'Strength', 'Social Skills'])
    vi.setSystemTime(new Date('2027-01-05T12:00:00')); await vi.advanceTimersByTimeAsync(31_000)
    expect(k.getState().view.quests.slice(0, 3).every((q) => q.id.startsWith('d:2027-01-05'))).toBe(true)
  })
})

describe('acting', () => {
  it('announces a level, and withdraws it when the act is undone', async () => {
    const k = await open(); begin(k); const a = k.getState().actions
    a.addQuest({ title: 'Big one', rank: 'B' }); a.addQuest({ title: 'Another', rank: 'C' })
    const id = (t: string) => k.getState().view.quests.find((q) => q.title === t)!.id
    a.toggleQuest(id('Big one')); expect(k.getState().levelUp).toBeNull()
    a.toggleQuest(id('Another')); expect(k.getState().levelUp).toBe(2)
    a.toggleQuest(id('Another')); expect(k.getState().levelUp).toBeNull()
    expect(levelFromXp(k.getState().view.xp).level).toBe(1)
  })
  it('pays a session once with the quest and habit it completes, and undoes them together', async () => {
    const k = await open(); begin(k); const a = k.getState().actions
    a.addQuest({ title: 'Read a chapter', rank: 'D' })
    const quest = k.getState().view.quests.find((q) => q.title === 'Read a chapter')!.id
    const s = a.addSession({ title: 'Reading', minutes: 30, intensity: 'moderate', skills: ['learning'], focused: true, completes: [quest, 'habit:read'] })
    expect(k.getState().view.xp).toBe(30)
    expect(k.getState().view.quests.filter((q) => q.done).map((q) => q.id).sort()).toEqual(['habit:read', quest].sort())
    a.removeSession(s)
    expect(k.getState().view.xp).toBe(0)
    expect(k.getState().view.quests.some((q) => q.done)).toBe(false)
  })
  it('finishes a baseline quest when its result is recorded', async () => {
    const k = await open(); begin(k); k.getState().actions.addResult('pushups', 20)
    expect(k.getState().view.quests.find((q) => q.id === 'b:test:pushups')!.done).toBe(true)
    expect(k.getState().view.attributes.find((x) => x.id === 'strength')!.now).toBe(40)
  })
  it('moves a missed quest to today, keeps the miss, and counts the tries', async () => {
    const k = await open(); begin(k); k.getState().actions.addQuest({ title: 'Call the bank', rank: 'D' }); k.getState().actions.toggleHabit('read')
    vi.setSystemTime(new Date('2027-01-05T12:00:00')); await vi.advanceTimersByTimeAsync(31_000)
    const missed = k.getState().view.missed; expect(missed.map((q) => q.title)).toEqual(['Call the bank'])
    k.getState().actions.moveQuest(missed[0]!.id)
    const v = k.getState().view
    expect(v.missed).toEqual([]); expect(v.quests.find((q) => q.title === 'Call the bank')).toMatchObject({ tries: 1, done: false })
    expect(v.week.at(-2)).toMatchObject({ kept: 1, due: 2 })
  })
  it('gives a missed weekly objective the whole new week', async () => {
    const k = await open(); begin(k); k.getState().actions.addWeekly('Finish the draft', 'C'); k.getState().actions.toggleHabit('read')
    vi.setSystemTime(new Date('2027-01-10T12:00:00')); await vi.advanceTimersByTimeAsync(31_000); k.getState().actions.toggleHabit('read')
    vi.setSystemTime(new Date('2027-01-12T12:00:00')); await vi.advanceTimersByTimeAsync(31_000)
    const missed = k.getState().view.missed.find((q) => q.title === 'Finish the draft')!; k.getState().actions.moveQuest(missed.id)
    expect(k.getState().view.weekly).toMatchObject([{ title: 'Finish the draft', day: '2027-01-17', tries: 1 }])
  })
  it('keeps the check-in, one line and mood together, and undoes the payment only', async () => {
    const k = await open(); begin(k); const a = k.getState().actions
    a.saveCheckin({ sleep: 6.5, energy: 4, water: 5, feeling: 'Calm', intensity: 4, line: 'Fine' })
    expect(k.getState().view.xp).toBe(10)
    expect(k.getState().view.checkin).toMatchObject({ sleep: 6.5, energy: 4, water: 5, feeling: 'Calm', intensity: 4, line: 'Fine', saved: true })
    a.undoCheckin(); expect(k.getState().view.xp).toBe(0); expect(k.getState().view.checkin.line).toBe('Fine')
  })
})

describe('two devices', () => {
  it('merge by file: a habit ticked on both pays once, and both journal texts survive', async () => {
    const a = await open(); begin(a); const seed = a.getState().events()
    const b = await open(); b.getState().actions.importEvents(seed)
    a.getState().actions.toggleHabit('read'); b.getState().actions.toggleHabit('read')
    a.getState().actions.saveJournal('2027-01-04', { text: 'computer' }, []); b.getState().actions.saveJournal('2027-01-04', { text: 'phone' }, [])
    a.getState().actions.importEvents(b.getState().events()); b.getState().actions.importEvents(a.getState().events())
    expect(a.getState().view.xp).toBe(10)
    expect(a.getState().docs.versions('2027-01-04').map((v) => (v.body as { text: string }).text).sort()).toEqual(['computer', 'phone'])
    expect(b.getState().view).toEqual(a.getState().view)
  })
  it('finishes an erasure that a crash interrupted', async () => {
    const store = new MemoryStore(), a = await open(store); begin(a); a.getState().actions.saveJournal('2027-01-04', { text: 'secret' }, []); await settle()
    const drop = store.drop.bind(store); store.drop = async () => { throw new Error('crash') }
    a.getState().actions.erase('journal', '2027-01-04'); await settle(); a.getState().stop(); store.drop = drop
    expect(JSON.stringify((await store.load()).events)).toContain('secret')
    const b = await open(store); await settle()
    expect(JSON.stringify((await store.load()).events)).not.toContain('secret'); expect(exportFile(b.getState().events(), 'd')).not.toContain('secret')
  })
  it('keeps erased text out when an older file brings it back', async () => {
    const a = await open(), store = new MemoryStore(); begin(a); a.getState().actions.saveJournal('2027-01-04', { text: 'secret' }, []); const old = a.getState().events()
    const b = await open(store); b.getState().actions.importEvents(old); b.getState().actions.erase('journal', '2027-01-04'); await settle()
    const c = await open(store); c.getState().actions.importEvents(old); await settle()
    expect(JSON.stringify((await store.load()).events)).not.toContain('secret'); expect(exportFile(c.getState().events(), 'd')).not.toContain('secret')
    a.getState().actions.importEvents(c.getState().events()); expect(exportFile(a.getState().events(), 'd')).not.toContain('secret')
  })
  it('erases a journal entry from memory, storage and later exports', async () => {
    const store = new MemoryStore(), k = await open(store); begin(k); const a = k.getState().actions
    a.saveJournal('2027-01-04', { text: 'secret' }, []); await settle(); a.erase('journal', '2027-01-04'); await settle()
    expect(JSON.stringify((await store.load()).events)).not.toContain('secret')
    expect(exportFile(k.getState().events(), 'd')).not.toContain('secret')
  })
})

describe('speed', () => {
  it('loads five years of records in under two seconds', async () => {
    const store = new MemoryStore(), clock = new Clock('old'), events: KaizenEvent[] = []; let n = 0
    const put = (kind: KaizenEvent['kind'], key: string, fields: Record<string, unknown>) => events.push({ id: `o${n}`, device: 'old', clock: clock.next(1_600_000_000_000 + n++ * 1000), v: 1, type: 'set', kind, key, fields })
    const start = addDays('2027-01-04', -1826)
    put('profile', 'me', { name: 'Old', started: start })
    for (const [key, h] of Object.entries(HABIT_IDEAS)) put('habit', key, { ...h, since: start })
    for (let i = 0; i < 1826; i++) {
      const day = addDays(start, i)
      put('checkin', day, { day, sleep: 7, energy: 3, water: 5, saved: true }); put('mood', `m${i}`, { day, feeling: 'Calm', intensity: 3 }); put('journal', day, { body: { text: 'A normal day. '.repeat(20) } })
      for (const h of ['read', 'stretch', 'bed', 'tidy', 'plan']) if ((i * 7 + h.length) % 9) put('tick', `${h}:${day}`, { habit: h, day, done: true })
      for (let q = 0; q < 3; q++) put('quest', `d:${day}:${q}`, { title: `Quest ${q}`, rank: 'D', scope: 'day', day, skills: ['learning'], template: 't', attribute: 'focus', done: i % 5 !== q, doneDay: i % 5 !== q ? day : undefined })
      put('session', `s${i}`, { title: 'Work', day, minutes: 40, intensity: 'moderate', skills: ['programming'], focused: true })
      if (i % 28 === 0) { put('result', `r${i}`, { test: 'pushups', day, value: 10 + i / 60 }); put('cycle', day, { areas: ['focus', 'strength', 'creativity'] }) }
    }
    await store.append(events); vi.useRealTimers()
    const at = performance.now()
    const k = createKaizen({ kind: 'web', version: 't', openStore: async () => store, share: async () => null }); apps.push(k)
    await k.getState().start()
    const loaded = performance.now() - at, before = performance.now()
    k.getState().actions.toggleHabit('read')
    const acted = performance.now() - before
    console.log(`${events.length} events: loaded in ${Math.round(loaded)} ms, one act in ${Math.round(acted)} ms`)
    expect(loaded).toBeLessThan(2000)
    expect(acted).toBeLessThan(400)
  })
})
