# Release 1: foundation, implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Linux app and an Android APK in which the owner can live a full week, with everything saved on the device.

**Architecture:** One permanent list of events is stored. `packages/core` folds it into documents and calculates every score from them. `packages/app` joins core, storage and the screens in `packages/ui`, and both shells load the same build. The prototype app is removed.

**Tech stack:** TypeScript, React, Zustand, React Three Fiber, Electron 45 with `node:sqlite`, Capacitor 8.7 with `@capacitor-community/sqlite`, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-31-protocol-kaizen-design.md`

## Global constraints

- The spec's section 5 values are exact: ranks 10, 20, 40, 80, 160, 320 XP; E-rank cap 60 a day; day cap 400; sessions minutes × 0.5, 1 or 1.5, at most 120 minutes; repeats pay full, half, nothing; one act is paid once.
- A day ends at 04:00 by default. Dates are local calendar days.
- Unrecorded is not missed. More than half a window unrecorded means "not enough data".
- Merging gives the same result whatever order events arrive in.
- No network access, accounts or analytics. Android cloud backup is off.
- No personal data, exports or signing keys in the repository, which is public.
- Unbuilt sections still say "Planned: release N".
- The look approved in release 0 stays, and the hexagon returns as a second chart style.

## Design decisions

**Events.** There are two kinds. `set` gives fields to a document; `erase` removes a document's content for good. For each field the latest clock wins, which makes merging order-free. Undo is another `set`. A journal text also names the versions it replaces, so two edits made apart are both kept.

```ts
interface SetEvent { id: string; clock: string; device: string; type: 'set'; v: 1; kind: Kind; key: string; fields: Record<string, unknown>; replaces?: string[] }
interface EraseEvent { id: string; clock: string; device: string; type: 'erase'; v: 1; kind: Kind; key: string }
type Kind = 'profile' | 'rules' | 'attribute' | 'test' | 'result' | 'rating' | 'skill' | 'habit' | 'tick'
  | 'template' | 'quest' | 'session' | 'checkin' | 'mood' | 'journal' | 'cycle' | 'recovery' | 'review'
```

**Daily quests** are written down when a day is first opened, under keys made from the date and the template. The past therefore never changes when templates do, and a day that was never opened has no commitments to miss.

**Two parts of later releases come early**, because the prototype already has them: the 3D skill network and the isometric Today.

## Review focus

1. **Clock set wrong or moved back:** new events still sort after existing ones.
2. **Two devices tick the same habit on the same day:** it pays once after merging.
3. **Saving fails (disk full):** the change stays on screen, a warning appears, and it is retried.
4. **Importing the wrong file:** nothing changes and the reason is shown.
5. **Midnight and 04:00:** a tick at 01:30 counts for the day before, also across a year end and a clock change.

## Files

```
packages/core/src/   progression.ts attributes.ts (kept)  time.ts events.ts docs.ts ledger.ts scores.ts
                     quests.ts starter.ts view.ts history.ts messages.ts transfer.ts
packages/storage/src/ types.ts memory.ts web.ts sql.ts contract.ts
packages/ui/src/     existing screens, plus Journal Mood Health Habits Quests Settings Welcome Review
packages/state/src/  store.ts actions.ts platform.ts
packages/app/        index.html vite.config.ts src/{main,App,linux,android,web}  test/{e2e.cjs,sample.ts}
apps/desktop/        main.cjs preload.cjs sqlite.cjs backups.cjs  test/{desktop.cjs,backups.test.ts}
apps/android/        capacitor.config.json test-device.cjs android/
```

---

### Task 1: Time, events and documents
**Produces:** `dayOf(date, dayStart)`, `addDays`, `daysBetween`, `weekOf(day)` (Monday); `Clock(device, last).next(now)`; `Docs` with `applyEvents(docs, events)`, `get(kind, key)`, `all(kind)`, `heads(key)`.
- [x] Failing tests: order-free merging over 200 random shuffles, clocks that never go back, erase, journal conflicts, day boundaries. Then implement. Commit.

### Task 2: XP ledger
**Produces:** `ledger(docs, today): { entries, total, skillXp, byDay }`, each entry with `day, kind, key, title, base, paid, note`.
- [x] Failing tests for every number in section 5.1, including caps, repeats, single payment, avoided habits, consistency bonuses, rule changes and undo. Then implement. Commit.

### Task 3: Scores, focus and quests
**Produces:** `scoreOn(docs, attribute, day)`, `suggestFocus(docs, today)`, `dailyQuests(docs, day): SetEvent fields[]`, `missed(docs, today)`, `rankOf(docs, today)`.
- [x] Failing tests from sections 3, 5.2, 5.3 and 5.5. Then implement. Commit.

### Task 4: View, messages and transfer
**Produces:** `buildView(docs, today, now)`, `message(view, log, now)` with its limits, `exportFile(events)`, `readFile(text)`.
- [x] Failing tests: limits of four a day, 90 minutes, quiet hours and 14 days; a bad file is refused with a reason; export then import is the same. Then implement. Commit.

### Task 5: Storage
**Produces:** `Store { load(), append(events), getMeta(key), setMeta(key, value) }`, SQL version over a small driver, web and memory versions.
- [x] One set of contract tests runs against all, including a crash in the middle of a write. Commit.

### Task 6: App and screens
- [x] App store with optimistic saving and retry. Welcome, Today, System, Skills, Journal, Mood, Health, Habits, Quests, Review and Settings.
- [x] Browser checks cover a first week, undo, reload, export and import, both sizes and the review focus. Commit.

### Task 7: Linux app
- [x] Electron shell with a sandboxed page, SQLite, daily backups (14 daily, 12 monthly), folder choice and single instance. Tested by driving the packaged app. AppImage and `.deb`. Commit.

### Task 8: Android app
- [x] Capacitor project with SQLite, share-sheet export, no cloud backup and no network permission. Signed with a key that never enters the repository. Installed on an emulator if one will run. Commit.

### Task 9: Speed and review
- [x] Five years of generated data load in under three seconds. Review the branch against the spec, fix what matters, push, deliver.
