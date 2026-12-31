/** Everything the owner can do, as events. */
import {
  addDays, type Attribute, type Day, exportFile, type Fields, HABIT_IDEAS, type Habit, type Intensity, type JournalBody, type KaizenEvent, type Kind,
  type Quest, type Rank, type Rules, type SetBody, type Skill, type Template, type Test, weekOf,
} from '@kaizen/core'
import type { KaizenState } from './store.ts'

export interface NewQuest { title: string; rank: Rank; day?: Day; deadline?: boolean; attribute?: string; skills?: string[]; count?: { target: number; unit: string } }
export interface NewSession { day?: Day; title: string; minutes: number; intensity: Intensity; skills: string[]; focused: boolean; completes: string[] }
export interface CheckinInput { sleep: number; energy: number; water: number; feeling: string | null; intensity: number; line: string }
export type HabitInput = Pick<Habit, 'name' | 'mode' | 'rank' | 'schedule' | 'skills'>

export type Actions = ReturnType<typeof createActions>

export function createActions(get: () => KaizenState) {
  const set = (kind: Kind, key: string, fields: Fields, replaces?: string[]): SetBody => ({ type: 'set', kind, key, fields, ...(replaces ? { replaces } : {}) })
  const commit = (...bodies: SetBody[]) => get().commit(bodies)
  const today = () => get().view.today
  const id = () => crypto.randomUUID()
  const quest = (key: string) => get().docs.get('quest', key) as unknown as Quest | undefined
  /** Marks a quest or a "habit:…" as done by a session, or takes that back. */
  const complete = (item: string, done: boolean, via: string | null, day: Day): SetBody => (item.startsWith('habit:')
    ? set('tick', `${item.slice(6)}:${day}`, { habit: item.slice(6), day, done, via })
    : set('quest', item, { done, doneDay: done ? day : null, via }))

  const finishBy = (type: 'test' | 'rating', test?: string): SetBody[] => get().view.quests.concat(get().view.waiting)
    .filter((q) => !q.done && q.condition.type === type && (q.condition.type !== 'test' || q.condition.test === test))
    .map((q) => complete(q.id, true, null, today()))

  return {
    welcome({ name, habits, tests }: { name: string; habits: string[]; tests: string[] }) {
      const day = today(), week = addDays(day, 6)
      const names = (t: string) => (get().docs.get('test', t) as unknown as Test).name
      const baseline = { rank: 'D', scope: 'day', day: week, pin: true, deadline: true, source: 'First week', skills: [], done: false }
      commit(
        set('profile', 'me', { name: name.trim(), started: day }),
        ...habits.map((h) => set('habit', h, { ...HABIT_IDEAS[h], since: day })),
        ...tests.flatMap((t) => [set('test', t, { active: true }), set('quest', `b:test:${t}`, { ...baseline, title: `${names(t)}: first test`, condition: { type: 'test', test: t } })]),
        set('quest', 'b:~rate', { ...baseline, title: 'Rate yourself on six attributes', condition: { type: 'rating' } }),
      )
    },

    toggleQuest(key: string, evidence?: string) {
      if (key.startsWith('habit:')) return this.toggleHabit(key.slice(6))
      const q = quest(key)
      if (!q) return
      commit(set('quest', key, { done: !q.done, doneDay: q.done ? null : today(), via: null, ...(evidence ? { evidence } : {}) }))
    },
    setCount(key: string, count: number) {
      const q = quest(key)
      if (!q || q.condition?.type !== 'count') return
      const done = count >= q.condition.target
      commit(set('quest', key, { count: Math.max(0, count), ...(done !== !!q.done ? { done, doneDay: done ? today() : null, via: null } : {}) }))
    },
    addQuest(q: NewQuest) {
      const key = id()
      commit(set('quest', key, {
        title: q.title.trim(), rank: q.rank, scope: 'day', day: q.day ?? today(), deadline: !!q.deadline, skills: q.skills ?? [], done: false, source: 'Your own',
        ...(q.attribute ? { attribute: q.attribute } : {}), condition: q.count ? { type: 'count', ...q.count } : { type: 'manual' },
      }))
      return key
    },
    addWeekly(title: string, rank: Rank, monday = weekOf(today())) {
      commit(set('quest', id(), { title: title.trim(), rank, scope: 'week', day: addDays(monday, 6), skills: [], done: false }))
    },
    addTrial(title: string, rank: Rank, trialFor: Rank) {
      commit(set('quest', id(), { title: title.trim(), rank, scope: 'trial', trialFor, day: today(), skills: [], done: false }))
    },
    /** Offers a missed quest again today, or a weekly one until Sunday. The miss stays in the record. */
    moveQuest(key: string, change: { title?: string; rank?: Rank } = {}) {
      const q = quest(key)
      if (!q) return
      const { key: _, moved: _m, done: _d, doneDay: _dd, via: _v, template: _t, ...rest } = q
      commit(set('quest', key, { moved: true }), set('quest', `${key.split('>')[0]}>${today()}`, { ...rest, ...change, day: q.scope === 'week' ? addDays(weekOf(today()), 6) : today(), done: false, tries: (q.tries ?? 0) + 1 }))
    },
    /** It was done in time, only not recorded. */
    doneThen(key: string) { const q = quest(key); if (q) commit(set('quest', key, { done: true, doneDay: q.day, via: null })) },
    dropQuest: (key: string) => { commit(set('quest', key, { dropped: true })) },
    deleteQuest: (key: string) => { commit(set('quest', key, { deleted: true })) },

    toggleHabit(key: string, day = today()) {
      const t = get().docs.get('tick', `${key}:${day}`)
      commit(set('tick', `${key}:${day}`, { habit: key, day, done: !t?.done, via: null }))
    },
    toggleSlip(key: string, day = today()) {
      const t = get().docs.get('tick', `${key}:${day}`)
      commit(set('tick', `${key}:${day}`, { habit: key, day, slip: !t?.slip }))
    },
    addHabit(h: HabitInput) { commit(set('habit', id(), { ...h, name: h.name.trim(), since: today() })) },
    editHabit(key: string, h: Partial<HabitInput>) { commit(set('habit', key, { ...h })) },
    endHabit: (key: string) => { commit(set('habit', key, { ended: today() })) },

    addSession(s: NewSession) {
      const key = id(), day = s.day ?? today()
      commit(
        set('session', key, { title: s.title.trim() || 'Session', day, minutes: Math.max(1, Math.round(s.minutes)), intensity: s.intensity, skills: s.skills.slice(0, 3), focused: s.focused, completes: s.completes, made: new Date().toISOString() }),
        ...s.completes.map((c) => complete(c, true, key, day)),
      )
      return key
    },
    removeSession(key: string) {
      const s = get().docs.get('session', key) as unknown as { day: Day; completes?: string[] } | undefined
      if (s) commit(set('session', key, { deleted: true }), ...(s.completes ?? []).map((c) => complete(c, false, null, s.day)))
    },

    saveCheckin(c: CheckinInput, day = today()) {
      commit(
        set('checkin', day, { day, sleep: c.sleep, energy: c.energy, water: c.water, saved: true }),
        ...(c.feeling ? [set('mood', `ci:${day}`, { day, feeling: c.feeling, intensity: c.intensity, made: new Date().toISOString(), deleted: false })] : []),
        ...(c.line.trim() || get().docs.get('journal', day)?.line ? [set('journal', day, { line: c.line.trim() })] : []),
      )
    },
    undoCheckin: () => { commit(set('checkin', today(), { saved: false })) },
    addMood(feeling: string, intensity: number, note: string, day = today()) { commit(set('mood', id(), { day, feeling, intensity, note: note.trim(), made: new Date().toISOString() })) },
    removeMood: (key: string) => { commit(set('mood', key, { deleted: true })) },
    /** `replaces` names the versions this text was written over. */
    saveJournal: (day: Day, body: JournalBody, replaces: string[]) => get().commit([set('journal', day, { body }, replaces)])[0]!.id,
    erase(kind: Kind, key: string) { get().commit([{ type: 'erase', kind, key }]) },

    addResult(test: string, value: number, day = today()) { commit(set('result', id(), { test, value, day, made: new Date().toISOString() }), set('test', test, { active: true }), ...finishBy('test', test)) },
    removeResult: (key: string) => { commit(set('result', key, { deleted: true })) },
    rate(answers: Record<string, number[]>) {
      const day = today()
      commit(...Object.entries(answers).map(([a, list]) => set('rating', `${a}:${day}`, { attribute: a, day, answers: list })), ...finishBy('rating'))
    },
    chooseFocus(areas: string[]) {
      const s = get(), day = today(), chosen = areas.slice(0, 3)
      // Changing the choice on the same day swaps that day's open focus quests.
      const mine = s.docs.all('attribute').map((a) => a.key).filter((a) => s.docs.has('quest', `d:${day}:${a}`) && !quest(`d:${day}:${a}`)?.done)
      s.commit([set('cycle', day, { areas: chosen }), ...mine.map((a) => set('quest', `d:${day}:${a}`, { deleted: !chosen.includes(a) }))])
      s.beginDay()
    },

    rest(on: boolean) {
      const { resting } = get().view
      if (on && !resting) commit(set('recovery', id(), { from: today(), to: null }))
      if (!on && resting) commit(resting.from === today() ? set('recovery', resting.key, { deleted: true }) : set('recovery', resting.key, { to: addDays(today(), -1) }))
      get().beginDay()
    },
    finishReview(monday: Day, note: string) { commit(set('review', monday, { done: true, note: note.trim() })) },

    setProfile(fields: Fields) { commit(set('profile', 'me', fields)) },
    setRules(rules: Omit<Rules, 'key'>) { commit(set('rules', today(), rules as Fields)) },
    setAttribute(key: string, fields: Partial<Attribute>) { commit(set('attribute', key, fields as Fields)) },
    addAttribute(name: string, statements: string[]) { const key = id(); commit(set('attribute', key, { name: name.trim(), kind: 'self-rated', slot: null, statements })); return key },
    setTest(key: string, fields: Partial<Test>) { commit(set('test', key, fields as Fields)) },
    addTest(fields: Omit<Test, 'key'>) { const key = id(); commit(set('test', key, { ...fields, active: true } as unknown as Fields)); return key },
    setSkill(key: string, fields: Partial<Skill>) { commit(set('skill', key, fields as Fields)) },
    addSkill(name: string, branch: string) { const key = id(); commit(set('skill', key, { name: name.trim(), branch, related: [], attributes: [], proofs: [] })); return key },
    setProof(skill: string, proof: string, met: boolean) { commit(set('skill', skill, { [`met:${proof}`]: met ? today() : null })) },
    addProof(skill: string, text: string) {
      const proofs = (get().docs.get('skill', skill)?.proofs as { id: string; text: string }[] | undefined) ?? []
      commit(set('skill', skill, { proofs: [...proofs, { id: id().slice(0, 8), text: text.trim() }] }))
    },
    setTemplate(key: string, fields: Partial<Template>) { commit(set('template', key, fields as Fields)) },
    addTemplate(t: Omit<Template, 'key'>) { commit(set('template', id(), t as unknown as Fields)) },
    remove(kind: 'skill' | 'attribute' | 'template' | 'habit' | 'test', key: string) { commit(set(kind, key, { deleted: true })) },

    importEvents: (events: readonly KaizenEvent[]) => get().merge(events),
    exportNow() {
      const s = get(), stamp = new Date().toISOString().slice(0, 10)
      return s.platform.share(`protocol-kaizen-${stamp}.kaizen.json`, exportFile(s.events(), 'export'))
    },
  }
}
