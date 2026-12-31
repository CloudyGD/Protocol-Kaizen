/** The running app: documents in memory, changes shown at once, and saving that never gives up quietly. */
import {
  answer, buildView, Clock, dayOf, Docs, type Day, type EventBody, exportFile, isQuiet, type KaizenEvent, levelFromXp, type Line,
  openDay, type Profile, speak, type Spoken, STARTER, type ViewData,
} from '@kaizen/core'
import type { Store } from '@kaizen/storage'
import { createStore, type StoreApi } from 'zustand/vanilla'
import { type Actions, createActions } from './actions.ts'
import type { BackupInfo, Platform } from './platform.ts'

export interface Timer { title: string; intensity: 'light' | 'moderate' | 'hard'; skills: string[]; focused: boolean; completes: string[]; started: number | null; banked: number }

export interface KaizenState {
  status: 'loading' | 'ready' | 'failed'
  platform: Platform
  docs: Docs
  view: ViewData
  /** How many events are waiting to be stored. */
  unsaved: number
  saveError: string | null
  /** Stored records that could not be read. */
  damaged: number
  levelUp: number | null
  line: Line | null
  /** True when the owner asked for the line that is showing. */
  asked: boolean
  hushed: boolean
  timer: Timer | null
  backup: BackupInfo | null
  actions: Actions
  start(): Promise<void>
  stop(): void
  events(): KaizenEvent[]
  commit(bodies: EventBody[], options?: { quiet?: boolean }): KaizenEvent[]
  merge(events: readonly KaizenEvent[]): number
  dismissLevelUp(): void
  ask(question: 'next' | 'status' | 'week'): void
  closeLine(): void
  hush(): void
  setTimer(timer: Timer | null): void
  backUp(): Promise<void>
  /** Writes today's focus quests if they are still missing. */
  beginDay(): void
  /** Unfinished journal text, kept on this device only. */
  getDraft(day: Day): Promise<string | null>
  setDraft(day: Day, text: string): void
}
export type Kaizen = StoreApi<KaizenState>

const TICK = 30_000
const RETRY = [2_000, 5_000, 15_000, 30_000]
const words = (e: unknown) => (e instanceof Error ? e.message : String(e))

export function createKaizen(platform: Platform): Kaizen {
  let store: Store | null = null
  let clock = new Clock('unset')
  let log: KaizenEvent[] = []
  const known = new Set<string>()
  let waiting: KaizenEvent[] = []
  let doomed: string[] = []
  let saving = false
  let tries = 0
  let spoken: Spoken[] = []
  let ticking: ReturnType<typeof setInterval> | undefined
  let retrying: ReturnType<typeof setTimeout> | undefined

  const empty = new Docs(STARTER)
  const profile = (docs: Docs) => (docs.get('profile', 'me') ?? { key: 'me' }) as unknown as Profile
  const todayFor = (docs: Docs): Day => dayOf(new Date(), profile(docs).dayStart ?? 4)

  return createStore<KaizenState>()((set, get) => {
    async function save(): Promise<void> {
      if (saving || !store || (waiting.length === 0 && doomed.length === 0)) return
      saving = true
      // Copies: changes made while this is saving join the queue, not this batch.
      const batch = [...waiting], ids = [...doomed]
      try {
        await store.append(batch)
        if (ids.length) await store.drop(ids)
        // By id, because erasing something meanwhile also takes it out of the queue.
        const stored = new Set(batch.map((e) => e.id)), dropped = new Set(ids)
        waiting = waiting.filter((e) => !stored.has(e.id))
        doomed = doomed.filter((id) => !dropped.has(id))
        tries = 0
        set({ unsaved: waiting.length, saveError: null })
        saving = false
        if (waiting.length || doomed.length) void save()
      } catch (e) {
        saving = false
        set({ unsaved: waiting.length, saveError: words(e) })
        clearTimeout(retrying)
        retrying = setTimeout(() => void save(), RETRY[Math.min(tries++, RETRY.length - 1)])
      }
    }

    /** Takes in events from here or from another device, and leaves out whatever was erased. */
    function absorb(events: readonly KaizenEvent[]) {
      const { docs } = get()
      const fresh = events.filter((e) => !known.has(e.id))
      for (const e of fresh) { known.add(e.id); clock.see(e.clock) }
      docs.apply(fresh)
      if (fresh.some((e) => e.type === 'erase')) {
        const gone = new Set(docs.stale(log).map((e) => e.id))
        if (gone.size) {
          log = log.filter((e) => !gone.has(e.id))
          waiting = waiting.filter((e) => !gone.has(e.id))
          doomed.push(...gone)
        }
      }
      // An older file can still contain text that was erased since. It must not come back.
      const stale = new Set(docs.stale(fresh))
      const kept = fresh.filter((e) => !stale.has(e))
      log = log.concat(kept)
      waiting = waiting.concat(kept)
      return kept
    }

    function refresh(announce: boolean) {
      const { docs, view: old, levelUp } = get()
      const view = buildView(docs, todayFor(docs))
      const was = levelFromXp(old.xp).level, is = levelFromXp(view.xp).level
      set({ view, unsaved: waiting.length, levelUp: is > was && announce ? is : is < was ? null : levelUp })
      void save()
      if (announce && view.quests.length > 0 && view.quests.every((q) => q.done) && !old.quests.every((q) => q.done)) sayIfAllowed()
    }

    function commit(bodies: EventBody[], { quiet = false } = {}): KaizenEvent[] {
      if (bodies.length === 0) return []
      const events = bodies.map((b) => ({ id: crypto.randomUUID(), device: clock.device, clock: clock.next(), v: 1, ...b }) as KaizenEvent)
      absorb(events)
      refresh(!quiet)
      return events
    }

    /** Writes the day's focus quests the first time the day is seen. */
    function beginDay() {
      const { docs } = get()
      if (profile(docs).started) commit(openDay(docs, todayFor(docs)), { quiet: true })
    }

    const writing = () => typeof document !== 'undefined' && !!document.activeElement?.matches('textarea, input[type=text], input[type=number], input[type=date]')

    function sayIfAllowed() {
      const { view, docs, hushed } = get()
      if (!view.started || hushed || writing()) return
      const line = speak(view, spoken, new Date(), profile(docs))
      if (!line) return
      set({ line, asked: false })
      if (line.key === 'empty') return
      spoken = [...spoken.filter((s) => Date.now() - s.at < 15 * 86_400_000), { key: line.key, at: Date.now() }]
      void store?.setMeta('spoken', JSON.stringify(spoken)).catch(() => {})
    }

    function tick() {
      const { docs, view, line } = get()
      if (get().status !== 'ready') return
      if (todayFor(docs) !== view.today) {
        set({ hushed: false, line: null })
        refresh(false)
        beginDay()
        void get().backUp()
      }
      if (line && !get().asked && isQuiet(new Date(), profile(docs))) set({ line: null })
      if (!get().line) sayIfAllowed()
    }

    return {
      status: 'loading', platform, docs: empty, view: buildView(empty, todayFor(empty)), unsaved: 0, saveError: null, damaged: 0,
      levelUp: null, line: null, asked: false, hushed: false, timer: null, backup: null,
      actions: createActions(() => get()),

      async start() {
        try {
          store = await platform.openStore()
          let device = await store.getMeta('device')
          if (!device) { device = crypto.randomUUID().slice(0, 8); await store.setMeta('device', device) }
          clock = new Clock(device)
          const { events, damaged } = await store.load()
          for (const e of events) { known.add(e.id); clock.see(e.clock) }
          const docs = new Docs(STARTER).apply(events)
          // Finishes an erasure that was interrupted.
          const stale = new Set(docs.stale(events))
          log = events.filter((e) => !stale.has(e))
          doomed = [...stale].map((e) => e.id)
          const parse = <T,>(text: string | null, other: T): T => { try { return text ? (JSON.parse(text) as T) : other } catch { return other } }
          spoken = parse<Spoken[]>(await store.getMeta('spoken'), [])
          const timer = parse<Timer | null>(await store.getMeta('timer'), null)
          const hushed = (await store.getMeta('hushed')) === todayFor(docs)
          set({ docs, damaged, timer, hushed, view: buildView(docs, todayFor(docs)), status: 'ready' })
          beginDay()
          void save()
          sayIfAllowed()
          ticking = setInterval(tick, TICK)
          void get().backUp()
        } catch (e) {
          set({ status: 'failed', saveError: words(e) })
        }
      },
      beginDay,
      stop() { clearInterval(ticking); clearTimeout(retrying) },
      events: () => [...log],
      commit,
      merge(events) {
        const n = absorb(events).length
        refresh(false)
        beginDay()
        return n
      },
      dismissLevelUp: () => set({ levelUp: null }),
      ask: (question) => set({ line: answer(get().view, question), asked: true }),
      closeLine: () => set({ line: null, asked: false }),
      hush() {
        set({ hushed: true, line: null, asked: false })
        void store?.setMeta('hushed', get().view.today).catch(() => {})
      },
      setTimer(timer) {
        set({ timer })
        void store?.setMeta('timer', JSON.stringify(timer)).catch(() => {})
      },
      getDraft: async (day) => (await store?.getMeta(`draft:${day}`)) || null,
      setDraft(day, text) { void store?.setMeta(`draft:${day}`, text).catch((e: unknown) => set({ saveError: words(e) })) },
      async backUp() {
        if (!platform.backups || !get().view.started) return
        try { set({ backup: await platform.backups.write(exportFile(log, clock.device)) }) } catch (e) { set({ backup: { folder: '', last: null, error: words(e) } }) }
      },
    }
  })
}
