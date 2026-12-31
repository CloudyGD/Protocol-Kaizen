# Release 0: prototypes, implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Clickable Today, System and Skills screens at Linux and phone sizes, plus samples of Ren, so the owner can approve the look before release 1.

**Architecture:** An npm workspace. `packages/core` holds the real progression rules, `packages/ui` holds screens that only receive data, and `apps/prototype` feeds them clearly labelled sample data. Core and ui carry over into release 1; the prototype app is disposable.

**Tech stack:** TypeScript, React 19, Vite, Zustand, three.js with React Three Fiber, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-31-protocol-kaizen-design.md`

> **Changed on 31 December 2026:** the owner dropped the anime companion after seeing her in the prototype. Task 3 and every other mention of Ren below are history. Her rules became plain System messages in `packages/ui/src/voice`, opened through Bit.

## Global constraints

- Colours: background `#0C0F11`, panel `#14191C`, text `#E6ECEB`, muted `#8D9A99`, signal `#7FE0CF`, ascend `#A583FF`, alert `#FF7A45`.
- Ascend is for XP, levels and ranks only. Alert is for deadlines, warnings and falling areas only.
- Only one element glows at a time. Meaning never depends on colour alone.
- Animations last under 300 ms, except level-ups, which can be skipped. Reduced motion is respected.
- 3D only on Today and Skills, loaded when opened, each with a flat version.
- Sample data is labelled on every screen. Unbuilt sections say "Planned: release N" and show no data.
- Fonts are bundled and open-licensed. No text under 13 px. Works from 360 px wide.
- No personal data in the repository, which is public.

## Design direction

| Part | Choice | Reason |
|---|---|---|
| Interface type | Saira, variable width | Squared and technical but readable, and its width axis suits both dense rails and headings |
| Large numerals | Doto | Dot matrix, from the dotted wordmark in the Corespeed reference. Clock, level and countdowns only |
| Ren's voice and kanji | DotGothic16 | Bitmap Japanese lettering, as in 2000s desktop mascots. Nobody else in the interface uses it |
| Memorable element | Ren standing beside the isometric platform | Joins the first two references into one scene |
| Labels | Sentence case, no tracked capitals | Readability |

```
Linux (from 1000 px)                          Phone
+------+---------------------------+--------+  +----------------+
|clock |  platform (3D)        Ren |check-in|  | date    level  |
|nav   |                           |        |  | platform   Ren |
|      +---------------------------+        |  | quests         |
|week  |  six quests, two columns  |        |  | check-in       |
+------+---------------------------+--------+  | five tabs      |
                                               +----------------+
```

On the platform, each block is a section and its height is this week's records. Orange marks a block with a deadline, with a line leading to the reason.

## Review focus

1. **First day, no records:** attributes read "Not enough data", never 0, and no chart draws a shape.
2. **No WebGL:** the flat version appears by itself, with a one-line reason.
3. **Unticking the quest that caused a level-up:** level and XP go back, and the level-up window closes.
4. **Very long quest and skill names:** they wrap, and a 360 px screen does not scroll sideways.
5. **Reduced motion:** no idle motion from Ren and no camera movement.

## Files

```
packages/core/src/{progression,attributes,index}.ts   packages/core/test/*.test.ts
packages/ui/src/model.ts                              view types shared by every screen
packages/ui/src/theme/{tokens,base}.css, fonts/
packages/ui/src/shell/{nav.ts,Shell.tsx,Planned.tsx}
packages/ui/src/parts/{Ruler,XpBar,Hexagon,LevelUp}.tsx, hexagon.ts
packages/ui/src/three/{support.ts,Platform.tsx,PlatformFlat.tsx,SkillNet.tsx,SkillFlat.tsx,netLayout.ts}
packages/ui/src/ren/{surfaces.ts,Shell.tsx,Bit.tsx,Companion.tsx,lines.ts}
packages/ui/src/screens/{Today,System,Skills,RenSheet}.tsx
apps/prototype/{index.html,vite.config.ts,src/{main.tsx,store.ts,sample.ts}}
apps/prototype/test/{store.test.ts,e2e.cjs}
```

---

### Task 1: Progression rules

**Produces:** `RANK_XP: Record<Rank, number>`; `levelFromXp(xp): { level, into, needed }`; `skillLevelFromXp(xp)` with the same shape; `rankForLevel(level): Rank`; `nextRank(rank): { rank, level, trial } | null`; `trend(now, before): 'rising' | 'steady' | 'falling' | 'unknown'`; `summarise(trends): string`; `cycleDay(startIso, todayIso): number`. `Rank` is `'E'|'D'|'C'|'B'|'A'|'S'`.

- [x] Write failing tests with the spec's values: 100 XP is level 2; 2,700 is level 10; 63,700 is level 50; 1,620 skill XP is skill level 10; level 19 is rank D and 20 is C; the trial for D is C and for S is S; a change of 3 is rising, 2 is steady, a missing value is unknown; the summary reads "5 rising, 4 steady, 1 falling, 2 not enough data".
- [x] Run `npm test -w packages/core`. Expected: fails, module not found.
- [x] Implement. Negative or non-finite XP throws `RangeError`.
- [x] Run again. Expected: all pass. Commit.

### Task 2: Shell, theme and prototype store

**Consumes:** Task 1. **Produces:** `ViewData` and its parts in `model.ts`; `useProto` store with `mode: 'sample' | 'first-day'`, `xp`, `toggleQuest(id)`, `levelUp: number | null`, `dismissLevelUp()`, `setCheckin(patch)`; `Shell({ view, route, go, children })`; hash routes `today`, `system`, `skills`, `companion`, and `plan-<section>`.

- [x] Write failing store tests: ticking a C quest adds 40; ticking twice returns to the start; crossing a level sets `levelUp`; unticking that quest clears it; first-day mode starts at level 1 with 0 XP and null attributes.
- [x] Run, expect failure. Implement store, sample data, fonts, tokens and shell. Run, expect pass.
- [x] Look at the shell at 1440×900 and 390×844. Commit.

### Task 3: Ren

> Changed during the work: the owner supplied a master painting, so it replaced the drawn figure. `pose` and `still` went with the drawing, `pleased` became `happy`, and `annoyed` was added. Expressions without art show the neutral face.

**Produces:** `Expression` (`neutral happy focused annoyed surprised proud concerned tired deadpan`); `RenArt({ expression, light, crop })`; `Bit({ state: 'asleep' | 'idle' | 'alert' })`; `pickLine(view): Line` where `Line = { text, expression, why: string[] }`; `Companion({ view, size })`.

- [x] Write failing tests for `pickLine`: every data-based line has at least one `why` entry; with no records the line states no figure; a due deadline outranks praise.
- [x] Run, expect failure. Implement the rules, then the art as layered SVG, then blinking, breathing and glancing.
- [x] Dropped with the companion: paint the eight remaining expressions.

### Task 4: Today

**Consumes:** `ViewData`, `Companion`, store. **Produces:** `Platform({ sections, go })`, `PlatformFlat` with the same props, `use3D(): { on, reason }`.

- [x] Build the stage, quests and check-in (mood, sleep, energy, habits, one line).
- [x] Browser check: ticking a quest raises XP and the Quests block; clicking a block opens its section. Commit.

### Task 5: System

> Changed after review: the owner supplied a reference for the chart, so the hexagon became a round stats chart (`parts/radar.ts`, `Radar.tsx`) with matching segmented bars (`SegmentBar.tsx`).

**Produces:** `hexPoints(scores, radius): Point[]` where a null score yields no point; `Hexagon({ axes })`; `LevelUp({ level, onClose })`.

- [x] Write failing tests: a score of 100 lands on the rim, 0 at the centre, and any null makes that series undrawn.
- [x] Implement. Show level, rank, XP, next trial, the hexagon with three periods, and all twelve attributes with kind, score, change and trend in words. Commit.

### Task 6: Skills

**Produces:** `layoutNet(skills): Record<id, [x, y, z]>`, deterministic; `SkillNet`, `SkillFlat` and an inspector.

- [x] Write failing tests: the same input gives the same layout, and no two nodes are closer than 0.9 units.
- [x] Implement. Size is level, ring is progress, brightness is the last 30 days, and a solid core is a met proof milestone. Drag, arrow keys and node clicks work. Commit.

### Task 7: Verify and deliver

- [x] `e2e.cjs` covers the five review-focus lines, both sizes, all routes, console errors, sideways scrolling and text size.
- [x] Build one self-contained page, publish it privately, and check it renders there.
- [x] Review the whole branch against the spec, fix what matters, push.
