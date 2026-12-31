# Protocol-Kaizen

A personal evolution system for one person: quests, levels, attributes, skills, journal, mood and health. It runs on Linux and Android and keeps all data on your own devices. There is no account, no analytics and no connection to any server.

**Status:** version 1.0.0, release 1 of 5. You can live in it daily on both devices. The two do not sync by themselves yet; you merge them with an export file. Sections that are not built say "Planned" and show no data.

- [Design specification](docs/superpowers/specs/2026-12-31-protocol-kaizen-design.md)
- [Release 1 plan](docs/superpowers/plans/2026-12-31-release-1-foundation.md)

## Install

**Linux, Debian, Ubuntu or Mint:** the `.deb` is the better choice, because it keeps the browser engine's sandbox on.

```bash
sudo apt install ./Protocol-Kaizen-1.0.0-amd64.deb
```

**Other Linux systems:** make the AppImage executable and start it. Some systems need the package `libfuse2`.

```bash
chmod +x Protocol-Kaizen-1.0.0-x86_64.AppImage
```

**Android 8 or later:** copy the APK to the phone and open it. Android asks you to allow installs from that app once, and may warn that it does not know the developer. Updates must be signed with the same key, or Android refuses them.

## Your data

| | Linux | Android |
|---|---|---|
| Records | `~/.config/Protocol-Kaizen/kaizen.db`, not encrypted, readable by your login only | Inside the app, out of reach of other apps |
| Backups | Daily, 14 daily and 12 monthly copies, in a folder you choose under Settings | None by itself. Export under Settings. Uninstalling deletes everything |
| Permissions | No network | None |

**Combining both devices:** export on one, open the file on the other under Settings, then do the same in the other direction. Merging adds what is missing. The later change wins, and journal texts written on both are both kept.

## Develop

Needs Node 22.12 or later.

```bash
npm install
npm run dev          # in a browser, with browser storage
```

```bash
npm test             # rules, merging, storage, saving, backups
npm run typecheck
npm run build && npm run e2e                     # a first week in a browser, at both sizes
npm run dist -w apps/desktop                     # AppImage and .deb in apps/desktop/dist
xvfb-run -a node apps/desktop/test/desktop.cjs   # drives the packaged Linux app
npm run apk -w apps/android                      # needs Java 21 and the Android SDK
```

The browser tests need Playwright and Chromium. The APK is signed when `KAIZEN_KEYSTORE` and `KAIZEN_KEYSTORE_PASSWORD` are set, and unsigned otherwise.

| Folder | Contents |
|---|---|
| `packages/core` | Events, merging, XP, scores, quests, messages and the export format. No screen or storage code |
| `packages/storage` | SQLite, browser and in-memory storage, and the checks all of them must pass |
| `packages/state` | The running app: actions, saving with retries, days, timer |
| `packages/ui` | Screens, charts and 3D scenes. They only show what the state holds |
| `packages/app` | Joins the parts and picks the right storage for each device |
| `apps/desktop`, `apps/android` | The shells |

This repository is public. Never commit personal data, exports or signing keys.

Bundled fonts are Saira, Doto and DotGothic16, under the SIL Open Font License. Their licences sit beside the files.
