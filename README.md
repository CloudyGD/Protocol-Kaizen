# Protocol-Kaizen

A personal evolution system for one person: quests, levels, attributes, skills, journal, mood and health, with a companion named Ren. It is planned as a Linux app and an Android APK that sync directly and keep all data on your own devices.

**Status:** release 0, a clickable prototype with sample data. Nothing is saved yet.

- [Design specification](docs/superpowers/specs/2026-12-31-protocol-kaizen-design.md)
- [Release 0 plan](docs/superpowers/plans/2026-12-31-release-0-prototypes.md)

## Run the prototype

Needs Node 22.12 or later.

```bash
npm install
npm run dev
```

## Check it

```bash
npm test            # rules, dialogue, geometry
npm run typecheck
npm run build       # one self-contained page: apps/prototype/dist/index.html
npm run e2e         # browser checks on that page; needs Playwright and Chromium
```

## Layout

| Folder | Contents |
|---|---|
| `packages/core` | Levels, ranks and trends. No screen or storage code |
| `packages/ui` | Screens, Ren, charts and 3D scenes. They only show the data they are given |
| `apps/prototype` | Sample data and in-memory state. Disposable |
| `art/ren` | Ren's source painting and the script that prepares it |

This repository is public. Never commit personal data, exports or signing keys.

Bundled fonts are Saira, Doto and DotGothic16, under the SIL Open Font License. Their licences sit beside the files.
