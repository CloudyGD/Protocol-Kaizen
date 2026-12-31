# Protocol-Kaizen: design specification

Status: awaiting approval. No application code exists yet.

Protocol-Kaizen is a personal evolution system for one person, running as a Linux desktop app and an Android app (APK). It records daily life, turns those records into a level, attributes and skills, and shows where its owner is improving, stalling or slipping.

Items marked **(call)** were decided by the designer, not requested. Section 17 collects the ones most worth checking.

## 1. Purpose

The owner wants to improve in every area of life and to see honestly whether it is happening. The app must answer seven questions from recorded data:

| Question | Where it is answered |
|---|---|
| Am I improving? | Analytics: each area marked rising, steady, falling or not enough data |
| What is stagnating? | Areas steady for 56 days, listed at each focus changeover |
| Which habits help? | Habit pages: how linked areas moved while the habit was kept |
| Where do I keep failing? | Missed-commitment view, grouped by area, weekday and difficulty |
| What skills have I developed? | Skill network and each skill's history |
| What should I do next? | Today screen and the companion's "what next?" answer |
| How have I changed over time? | Improvement chart: now, 28 days ago, and the first week |

### Goals

- A daily check-in that takes under one minute.
- One recorded act updates everything connected to it.
- Every score can be opened to show the records and formula behind it.
- Full use on either device with no connection.
- The diary stays on the owner's devices.

### Non-goals

- Accounts, cloud hosting, several users, social features.
- iPhone, Windows and macOS.
- Medical, dietary or psychological advice.

### What would make this a failure

- Points that can be farmed with trivial actions.
- A guilt machine the owner stops opening.
- Any number that looks measured but was invented.
- Losing a single journal entry.
- Decoration that slows down or hides the information.

## 2. Approaches considered

| | Trade-off |
|---|---|
| **1. Two real apps that sync directly (chosen)** | Works offline and keeps the diary private. Devices sync only on the same network, and the APK is installed by hand. |
| 2. Online account | Syncs anywhere and suits any phone, but needs a server to run and pay for, holding an encrypted copy of the diary. |
| 3. Phone opens a page served by the PC | Least to build, but the phone is useless away from home or when the PC is off. |

The owner chose an APK, which means route 1.

## 3. The core loop

1. **First week.** The owner enters a name, picks tests and habits, and records a baseline. Attributes show "not enough data" until they have it.
2. **Every day.** The app opens on Today: up to six quests and the check-in (mood, sleep, energy, habits, one line of journal).
3. **Every week.** A short review shows commitments kept and missed, and sets up to three weekly objectives.
4. **Every four weeks.** Focus changeover. All twelve attributes are always tracked, but only three are in focus at a time. The app suggests the next three, and the owner decides.
5. **Every month.** Self-ratings, repeat tests and a monthly summary.

Suggestions for focus are ordered: falling areas first, then stagnating ones, then the lowest scores, with ties going to the area longest out of focus.

**Recovery mode** covers illness, travel or rest. While it is on, nothing is due, streaks are frozen, and those days are left out of every score.

**Backdating.** Any record can be given an earlier date. A day ends at 04:00 by default (configurable), so late-night entries belong to the day before.

## 4. Navigation

Twelve flat sections do not fit a phone, so they are grouped into five. **(call)**

| Group | Contains |
|---|---|
| **Today** | Dashboard, check-in, today's quests |
| **System** | Level and rank, attributes, skills, achievements |
| **Log** | Journal, mood, health, habits |
| **Work** | Quests, projects, goals |
| **Analytics** | Improvement chart, trends, summaries |

Linux shows a left rail with every section listed under its group. Android shows five bottom tabs. Settings, including the companion's, opens from the header on both.

Sections that are not built yet appear dimmed with "Planned: release N". They contain no sample data.

## 5. Progression rules

These are the defaults. The owner can change the values in Settings. A change applies from that day on, so past XP is never rewritten.

### 5.1 XP

One XP is about one minute of moderate effort. Difficulty uses ranks:

| Rank | XP | Meaning |
|---|---|---|
| E | 10 | Routine, about ten minutes |
| D | 20 | Short but deliberate |
| C | 40 | Real effort in one sitting |
| B | 80 | A demanding session or half a day |
| A | 160 | A multi-day result |
| S | 320 | A result of weeks or months |

| Source | Allowed ranks or formula |
|---|---|
| Habit | E or D |
| Quest | E to S |
| Project task | E to C |
| Milestone | C to A |
| Finished project or goal | B to S |
| Timed session (workout, study, practice) | minutes × 0.5 light, 1 moderate, 1.5 hard; at most 120 minutes counted |

Limits that stop farming:

- **One act is paid once.** If a workout also completes a habit and a quest, all three are marked done and only the highest value is paid.
- E-rank acts pay at most 60 XP per day in total.
- The same habit or quest pays in full once a day, half the second time, then nothing.
- All acts together pay at most 400 XP per day, except milestones, finished projects, goals and rank trials.
- Recording data pays nothing, apart from a built-in E-rank "daily record" habit.
- Weight never affects XP or attributes.

Consistency pays a bonus when a habit has been kept on at least 85% of its due days: 50 XP at 30 days, 200 at 90, 400 at 180 and 1,000 at 365.

A-rank and S-rank completions need a short evidence note. The app trusts the owner and does not try to verify it.

### 5.2 Level and rank

Moving from level *n* to *n + 1* costs `100 + 50 × (n − 1)` XP. Level and XP never fall, except when a record is undone or corrected.

| Rank | Level | Reached at 150 XP a day |
|---|---|---|
| E | 1 | Start |
| D | 10 | 18 days |
| C | 20 | 10 weeks |
| B | 35 | 7 months |
| A | 50 | 14 months |
| S | 75 | 2.6 years |

Reaching the level unlocks a **rank trial**. The new rank is granted only when the trial is passed: a quest the owner defines, of at least this difficulty: D needs C, C needs B, B needs A, A needs S, and S needs S.

### 5.3 Attributes

Attributes run from 0 to 100, show current ability and can fall. Each one displays how it is obtained and when it was last updated.

| Attribute | Default source | Kind |
|---|---|---|
| Strength | Chosen strength tests, such as push-ups in one set | Measured |
| Endurance | Chosen endurance test, such as distance covered in 12 minutes | Measured |
| Physical Fitness | Average of Strength, Endurance and a mobility test | Measured |
| Discipline | Commitments completed on time over 28 days, weighted by rank XP | From records |
| Consistency | Average share of the last eight weekly habit targets that were met | From records |
| Focus | Timed focused minutes over 28 days against the owner's target | From records |
| Intelligence, Knowledge, Creativity, Social Skills, Emotional Intelligence, Problem Solving | Monthly rating of five described statements each | Self-rated |

Rules:

- **Measured:** the owner sets a floor and a target for each test. The score is the position between them, and the screen says so. Several tests are averaged. Tests where lower is better are supported.
- **Self-rated** scores always carry that label. Any attribute can be switched to a measured test, such as a puzzle rating for Problem Solving.
- **Unrecorded is not missed.** On a day with any record, an unfinished commitment counts as missed until it is corrected. On a day with none, its commitments count as unrecorded and are left out. If more than half of the window is unrecorded, the app shows "not enough data" instead of a score.
- An attribute falls only because of a worse test, a lower self-rating, or commitments and focus targets missed on recorded days.
- The owner can add attributes of any kind.

An area is **rising** or **falling** when its score moved by three points or more over 28 days. Otherwise it is steady.

### 5.4 Skills

Skills measure practice, so their levels do not fall. An act can be linked to up to three skills, which divide its XP between them. Moving from skill level *n* to *n + 1* costs `60 + 30 × (n − 1)` XP: level 10 takes about 27 hours of moderate practice, and level 20 about 105.

Each skill has:

- a branch (Technical, Intellectual, Physical, Personal or custom) and links to related skills;
- the attributes it supports, used to choose focus quests and show related practice;
- **proof milestones**, which only a demonstrated result unlocks, such as "shipped a program someone else uses";
- its full history of linked acts.

The starting set is the 20 skills in the owner's brief. All can be renamed, removed or added to.

### 5.5 Quests

- Today shows at most six daily quests: up to three for focus areas, then due habits and tasks. The rest wait in the list.
- Daily quests come from editable templates and due items. Both devices produce the same quests for the same date, so syncing never duplicates them.
- Each quest has a rank, optional deadline, completion condition and links to projects, goals and skills. Conditions are a manual tick, a count, a duration or a linked record.
- **A missed quest costs no XP.** It counts as missed for Discipline and can be rescheduled for full XP. After a second miss, the app asks whether to shrink, drop or keep it.
- Weekly objectives, long-term objectives and custom challenges use the same rules with longer deadlines.

## 6. Modules

| Module | Contents |
|---|---|
| **Journal** | Daily entry, free writing, prompts for achievements, setbacks and observations, links to mood, projects, goals and activities, full-text search, calendar |
| **Mood** | Several entries a day: a feeling from twelve in four groups, intensity 1 to 5, a note. Pleasantness is the intensity, positive or negative by group |
| **Health** | Sleep, exercise, activity, water, energy, rest, and weight (off by default). Configurable goals, charts, manual entry, and a defined import interface for later integrations |
| **Habits** | Daily, weekly or custom schedules; build or avoid. The headline is "26 of the last 28 days", with the streak second, so one miss does not erase the record |
| **Projects** | Description, objectives, milestones, tasks, deadlines, priority, notes, history. Progress is the share of task and milestone XP completed |
| **Goals** | Short, medium or long term, category, target date, measurable condition, linked habits and projects |
| **Quests** | Section 5.5 |
| **Achievements** | Earned from recorded facts only, such as a first 90-day habit |

An avoided habit pays D rank for each successful week. A slip is recorded without losing XP.

## 7. Analytics

**The improvement chart** is the centre of this section and has three views of the same data:

1. **Hexagon:** six chosen attributes, comparing now, 28 days ago and the baseline. It can expand to all twelve on Linux.
2. **Lines:** every attribute's change since its baseline, with focus areas highlighted and the rest muted.
3. **Heatmap:** areas by week, showing where effort went.

There is no single "overall improvement" score, because no honest formula exists for one. The summary reads "5 rising, 4 steady, 1 falling, 2 not enough data".

Other charts cover skill progress, habit consistency, mood, health, project completion, daily and weekly productivity, monthly summaries and period comparisons. Each has a table view.

**Correlations** cover mood, sleep, habits, workload and productivity. A pair appears only with at least 21 days of data. It shows the number of days and a scatter plot, uses the wording "moved together", and states that this does not show cause.

## 8. The companion

**Ren** (練, "to train, to refine") is a working name and can be changed.

- **Character:** dry, precise and observant. She states failures plainly, without insults, and gives praise only when the data supports it.
- **Look:** an original design, not a copy of the reference character. The owner chose the master painting on 31 December 2026 (`art/ren/source/neutral.webp`): a pencil-shaded figure in an off-white techwear jacket, with a charcoal bob, one mint streak, triangular mint hair clips, a headset and two antenna fins. Her mint accents turn violet only at a level-up or a new rank.
- **Sidekick:** Bit, a small black cat built from the same isometric blocks as the dashboard. It sleeps when nothing is due and sits up when a deadline is near.
- **Expressions:** neutral, happy, focused, annoyed, surprised, proud, concerned, tired and deadpan, with blinking and breathing as idle motion. Each is edited from the master painting.

**When she speaks**

- At most four unprompted lines a day, at least 90 minutes apart.
- Never during quiet hours (22:00 to 07:00 by default) or while the owner is writing.
- The same remark is not repeated within 14 days.
- Level-ups, rank trials and direct clicks do not count towards the limit.
- On the phone, at most two reminder notifications a day, at times the owner sets.

**What she says** comes from rules over recorded data. Every remark based on data has a "why?" that shows the numbers. Examples:

- "Programming: five sessions this week, two last week. The change is real."
- "Physical activity is down 40% on last month. Two missed workouts account for most of it."
- "Three days complete. Too early to call it a habit. Continue."

Clicking her offers: status, what next, weekly report, quiet for today.

She never reads or comments on journal text. If recorded mood stays low for two weeks, she suggests recovery mode and speaking to someone the owner trusts or a professional, and makes no diagnosis.

Her art, speech bubble and dialogue rules are separate files, as in [ukagaka](https://en.wikipedia.org/wiki/Ukagaka), so each can be replaced without changing code.

**On the Linux desktop.** She lives inside the app first. Letting her stand on the desktop depends on the Linux environment, because some Wayland desktops do not let apps place a window or keep it on top. This will be tested with a throwaway experiment on the owner's machine. If it fails there, she gets a small ordinary window instead.

## 9. Visual design

| Role | Colour | Use |
|---|---|---|
| Background | `#0C0F11` | Page |
| Panel | `#14191C` | Cards, translucent where layered |
| Text | `#E6ECEB` | Body |
| Muted | `#8D9A99` | Labels |
| Signal | `#7FE0CF` | Active controls and current data |
| Ascend | `#A583FF` | XP, levels, ranks and nothing else |
| Alert | `#FF7A45` | Deadlines, warnings, falling areas |

Every text colour has a contrast of at least 6:1 on both backgrounds.

What each reference contributes:

| Reference | Contribution |
|---|---|
| Corespeed page | Isometric blocks, dot grid, hairline edges |
| eDEX-UI | Side rails and information density on Linux; every readout is real data |
| Black-and-white instruments | Chart line style and contour textures |
| Solo Player window | System screen, level-up and rank windows |
| Camera UI | Cards, dials and spacing for daily input |
| XP desktop companion | A character who stands apart from the interface |

Rules:

- Only one element glows at a time.
- Meaning never depends on colour alone.
- Animations last under 300 ms, except level-ups and rank trials, which can be skipped.
- The system's reduced-motion setting is respected.
- Fonts are open-licensed and bundled: Saira for the interface, Doto for large numerals, and DotGothic16 for Ren's voice and kanji.

**3D appears in two places, each with a job:**

1. **Today:** an isometric platform where each block is a section, its height shows this week's activity, and clicking it opens that section.
2. **Skills:** a rotatable network. Node size is level, the ring is progress to the next level, brightness is practice in the last 30 days, and a solid core means a proof milestone is met.

Both have a flat version, used when 3D is switched off, unavailable or unsuitable.

## 10. Architecture

One TypeScript codebase in an npm workspace:

| Package | Responsibility | Depends on |
|---|---|---|
| `packages/core` | Records, scoring, quest generation, insight and dialogue rules. Pure functions with no screen, storage or network code | Nothing |
| `packages/storage` | Storage interface with a Linux and an Android implementation | core |
| `packages/sync` | Pairing, encryption, exchange and merge | core, storage |
| `packages/ui` | React screens by section, design system, charts, 3D, companion | core |
| `apps/desktop` | Electron shell, files, tray, sync listener | all |
| `apps/android` | Capacitor shell, notifications, sync client | all |

| Choice | Reason |
|---|---|
| Electron | A known browser engine, which the 3D needs. [Tauri's documentation](https://v2.tauri.app/develop/debug/linux-graphics/) describes blank windows and rendering faults on some Linux graphics setups. Costs more memory |
| Capacitor | Puts the same interface in an APK. The current version supports Android 8 and later |
| SQLite on both | A real database file. Browser storage is too easy to clear for a diary |
| React, Zustand, Vite | Common, well-documented tools for the interface, its state and its builds |
| three.js with React Three Fiber | The 3D scenes, loaded only when opened |
| Own SVG charts using d3 scales | Full control of the visual style |
| Vitest and Playwright | Rule tests and whole-app tests |

## 11. Data model

### 11.1 Everything is a record

The app stores a permanent list of events. Levels, scores, streaks and charts are all calculated from it. This one decision gives undo, history, syncing and changeable scoring.

Example: completing a milestone stores one `milestone.completed` event. From it the app calculates project progress, the XP, the shares for linked skills, the activity history and the companion's reaction. Undoing stores a reversal event, and every one of those results reverts.

| Event field | Meaning |
|---|---|
| `id` | Unique. For generated quests and once-a-day habits it is derived from the date and template, so the same tick on both devices counts once |
| `device`, `clock` | Origin and a logical timestamp that gives both devices the same order |
| `day`, `offset` | Local date the event belongs to, and time zone |
| `type`, `version`, `data` | What happened, its format version and its contents |

Calculated results are cached for fast starts and can always be rebuilt.

### 11.2 Entities

| Entity | Key contents | Links |
|---|---|---|
| Profile and rules | Name, day boundary, XP values with start dates | |
| Attribute | Kind, tests or statements, floor, target | Skills |
| Skill | Branch, related skills, proof milestones | Attributes |
| Act | Kind, duration, intensity, rank, evidence | Up to three skills; any habits, quests, tasks and goals it completes |
| Habit | Schedule, build or avoid, rank | Skills, attributes, goals |
| Quest | Template, rank, deadline, condition, status | Project, goal, attribute, skills |
| Project → Milestone → Task | Priority, deadline, rank, status, notes | Skills, goals |
| Goal | Term, category, condition, target date | Habits, projects |
| Journal entry | Text, prompts | Mood, projects, goals, acts |
| Mood entry | Feeling, intensity, note | Journal entry |
| Health entry | Metric, value, unit, source | Act |
| Test result | Test, value | Attribute |
| Self-rating | Statement answers | Attribute |
| Focus cycle | Start date, three attributes | Attributes |
| Recovery period | Start, end | |

Deleting something hides it and keeps its history. A separate "erase permanently" removes the content from this device and, at the next sync, from the other. The app warns that existing backup files are not changed.

## 12. Sync

1. **Pairing:** Linux shows a QR code with its address and a random secret key. The phone scans it, so the key never crosses the network.
2. **Syncing:** when the phone app opens, returns to the foreground or the owner taps Sync, it looks for the Linux app on the local network. Each side sends the events the other lacks, encrypted with that key.
3. **Merging:** the result is the same whatever order events arrive in. For most fields the latest change wins. If the same journal entry was edited on both devices, both versions are kept and the owner chooses.

The Linux app must be running. If the device cannot be found, the owner can type its address. The sync screen names the network port in case a firewall blocks it.

Until Wi-Fi sync arrives in release 2, the two apps combine by exporting a file from one and importing it into the other. It uses the same merge rules and remains as a fallback.

## 13. Backup, privacy and failures

**Backup:** Linux writes a daily backup to a folder the owner picks, keeping 14 daily and 12 monthly copies. Android exports through the share menu. Exports contain everything in documented JSON. Import shows a preview before changing anything.

**Privacy**

- No accounts, analytics or outside servers.
- Android's cloud backup is disabled for the app, because it would copy the diary to Google.
- Sync keys are kept in the system's secure storage.
- On Linux the database is not encrypted in release 1, so anyone using the owner's login could read it. Encryption is planned.
- **The code repository is public.** Personal data, exports and signing keys must never be committed, and the ignore rules will block them.

| Failure | Behaviour |
|---|---|
| Save fails | The text stays in the editor, a warning appears, and the app retries |
| One damaged record | It is set aside and reported, and the rest loads |
| Sync interrupted | It continues from where it stopped |
| Other device has a newer format | Sync stops and says which device to update |
| Bad import file | Nothing changes, and the reason is shown |
| 3D unavailable | The flat version is used |

## 14. Building the APK

- The APK is built in the project's cloud environment, which allows Google's Android download host. A throwaway test on 31 December 2026 produced a valid signed APK there, using Capacitor 8.7.2. It has not been run on a phone.
- Capacitor 9 needs Node 24, which the environment also has.
- Maven Central limited the first test build, so builds there use Google's mirror of it.
- **It must always be signed with the same key.** Android refuses an update signed with a different one, and reinstalling would erase the phone's data. The key is created once, kept by the owner with a backup, and given to the build as a secret.
- The APK is installed by hand. Google is adding developer checks during 2026 and 2027 but [says owners can still install their own apps](https://android-developers.googleblog.com/2026/03/android-developer-verification.html). The README will give the current steps.
- Linux gets an AppImage and a `.deb`.

## 15. Testing

- **Rules:** every number in section 5 has a test, including caps, single payment and undo.
- **Merging:** random sets of events, delivered in random orders, must give identical results.
- **Storage:** both implementations pass the same tests, including a crash during a save.
- **Whole app:** check-in, quest completion, undo, export and import run on Linux and on the phone layout.
- **Speed:** with five years of generated data, the app is usable within three seconds, and 3D holds at least 30 frames per second on a mid-range phone.
- **APK:** installed and updated on an emulator where possible, and on the owner's phone before each release is called finished.

## 16. Roadmap

Each release is usable by itself and gets its own implementation plan.

| Release | Contents | Finished when |
|---|---|---|
| **0. Prototypes** | Today, System and Skills screens at both sizes, and samples of Ren | The owner approves the look |
| **1. Foundation** | Both apps, check-in, mood, sleep, energy and water, timed sessions, habits, daily and weekly quests, journal, level, rank trials, attributes with the hexagon and basic history charts, weekly review, focus cycles, recovery mode, plain skill list, backup, file merge, simple Ren | The owner can live a full week in it on both devices |
| **2. Connection** | Wi-Fi sync, projects, goals, long-term objectives, custom challenges, phone reminders | A milestone finished on the phone shows its XP on Linux |
| **3. Skills** | 3D skill network, proof milestones, achievements, isometric Today | Every skill can be inspected in 3D and flat views |
| **4. Insight** | Full health section, improvement chart views, correlations, monthly summaries | All seven questions in section 1 are answered on screen |
| **5. Ren** | Full art, expressions, dialogue set, desktop form if the experiment succeeds | She reacts in every section within her limits |
| **6. Refinement** | Animation, performance, accessibility, database encryption | All tests in section 15 pass on real devices |

Acts can be linked to skills from release 1, so the network has history when it arrives.

**Planned, with no release assigned:** health integrations, an optional AI-written dialogue mode (off by default, since it would send data to an outside service), and home-screen widgets.

## 17. For the owner to check

Not blocking release 1:

1. **Ren's name.** Her look is settled: the owner supplies paintings, and a script prepares them for the app.
2. **The Linux desktop in use**, which decides whether she can stand on it.

Designer's calls most worth a look:

- Three focus areas for four weeks at a time.
- Five navigation groups in place of twelve sections.
- No overall improvement score.
- Six attributes are self-rated and labelled that way.
- Rank-ups require a trial, not only XP.
- Missed quests cost no XP but do lower Discipline.
- The hexagon's first six: Strength, Endurance, Focus, Discipline, Knowledge, Emotional Intelligence.

## 18. Left to the builder

Exact table layouts, component names, animation details, the wording of starter templates and self-rating statements, library versions, and the network discovery method.
