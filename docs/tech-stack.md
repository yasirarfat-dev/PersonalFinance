# Tech stack

> Owns: every dependency (role, rationale, alternatives rejected, licence), the version and upgrade policy, and the toolchain.
> How the pieces fit together is in [architecture.md](architecture.md). Decisions with lasting consequences also have an entry in
> [decisions.md](decisions.md).

## Version policy ("latest stable, verified, pinned")

1. **Use the latest stable release** at the time a dependency is added or upgraded. Never use pre-releases, canaries or `@next`.
2. **Expo-managed packages** (`expo-*`, `react-native`, `react`, `react-native-reanimated`, …) use the versions Expo's SDK pins:
   install with `pnpm expo install <pkg>` and check with `pnpm expo install --check`. Don't override them unless an ADR says so.
3. **Pin exact versions** (`"1.2.3"`, no `^`/`~`). `pnpm-lock.yaml` is committed. Set `packageManager` in the root `package.json`.
4. **Renovate** opens grouped PRs weekly: Expo SDK as one group, dev tooling as one group. Security fixes are opened immediately.
   An Expo SDK major upgrade is its own task with a full gate run (G-QA-01, G-PERF smoke, G-MIG).
5. Before adding a dependency, check (and record in the PR):
   - Licence is GPL-3.0-compatible.
   - Maintained (release within 12 months).
   - No telemetry and no network calls.
   - No Google Play Services or Firebase in core.
   - Bundle size impact.
   - It could not reasonably be ≤ 200 lines of our own code.

<a id="installed"></a>
## Installed and queued dependencies (scaffold, 2026-11-26)

**Installed by M0-T1** (exact pins in each `package.json`; `pnpm-lock.yaml` is authoritative). Expo-managed versions came from `expo install`
for SDK 58.

| Area | Packages (version) |
|---|---|
| App runtime (`apps/mobile`) | expo 58.0.26 · react-native 0.88.1 · react 19.3.0 · expo-router 58.0.32 · react-native-screens 4.30.1 · react-native-safe-area-context 5.11.1 · expo-linking 58.0.17 · expo-constants 58.0.16 · expo-status-bar 58.0.5 · expo-system-ui 58.0.7 · expo-splash-screen 58.0.14 · expo-build-properties 58.0.12 |
| Platform (decided, wired per feature) | expo-sqlite 58.0.18 (SQLCipher + FTS on) · expo-file-system 58.0.14 · expo-localization 58.0.5 · expo-local-authentication 58.0.3 · expo-crypto 58.0.8 · expo-sharing 58.0.23 · expo-print 58.0.9 · expo-haptics 58.0.8 |
| UI | @shopify/flash-list 2.3.2 · react-native-reanimated 4.7.1 · react-native-worklets 0.13.0 · react-native-gesture-handler 3.3.0 · react-native-svg 15.16.0 · lucide-react-native 1.81.0 (D-029) · zustand 5.1.0 |
| i18n | i18next 27.2.9 · react-i18next 18.0.3 · i18next-icu 2.7.1 · intl-messageformat 12.2.1 |
| Tooling (root) | typescript 6.0.3 (D-028) · eslint 10.15.0 · @eslint/js 10.0.1 · typescript-eslint 8.74.0 · eslint-plugin-react-hooks 7.1.1 · eslint-config-prettier 10.1.8 · globals 17.14.0 · prettier 3.10.1 · dependency-cruiser 18.9.0 · vitest 5.1.2 · @vitest/coverage-v8 5.1.2 · fast-check 4.11.0 · @types/node 26.6.11 · @formatjs/icu-messageformat-parser 3.5.23 |
| RN tests | jest 30.5.2 · jest-expo 58.0.15 · @testing-library/react-native 14.1.0 · test-renderer 1.3.1 · @react-native/jest-preset 0.88.1 · babel-preset-expo 58.0.26 |

**Installed by M0-T2:** @changesets/cli 3.0.3 (MIT), license-checker-rseidelsohn 5.0.1 (BSD-3-Clause) and Maestro CLI 2.12.1
(Apache-2.0, at `~/.maestro/bin/maestro`). Renovate configuration is at `renovate.json`.

**Queued: install with the task that first uses them** (latest stable re-checked 2026-11-26; re-check again at install time):

| Package | Version | Licence | Install in | Task |
|---|---|---|---|---|
| fflate | 0.8.3 | MIT | `packages/backup` | M0-T7 / F-BAK-01 |
| @noble/hashes | 2.4.0 | MIT | `packages/backup` (SHA-256, HKDF) | M0-T7 |
| age-encryption (typage) | 0.3.1 | BSD-3-Clause | `packages/backup` (Node always; device if R-02 picks JS) | M0-T7 (R-02) |
| @noble/ciphers | 2.4.0 | MIT | only if R-02 needs it directly | M0-T7 |
| androidx.work / documentfile / biometric | latest stable | Apache-2.0 | `modules/pf-native/android/build.gradle` | M0-T8, M0-T9 (F-PLAT-09) |
| @notifee/react-native | 9.1.8 | Apache-2.0 | only if R-13 proves it free of FCM | M2 (R-13) |
| commander | 15.1.0 | MIT | only if `node:util` `parseArgs` stops being enough | F-IO-02 |
| Charting approach | — | — | decided by R-15 | M3 |

**Explicitly not installed:** `expo-dev-client` (debug builds load from Metro without it; it would add network code to release builds), and `expo-updates` (D-024).

## Runtime stack

| Concern | Choice | Why | Rejected alternatives | Licence |
|---|---|---|---|---|
| Framework | **Expo SDK (latest, 58 at time of writing) with dev builds and CNG** | Maintained native modules, config plugins give full manifest control, mechanical SDK upgrades, matches the owner's existing practice | Bare RN CLI (more native upkeep); Expo Go (cannot load SQLCipher or our module) | MIT |
| UI runtime | **React Native (New Architecture) + React 19, Hermes** | Required by current Expo; JSI/Fabric performance; Hermes bytecode for fast start | — | MIT |
| Language | **TypeScript, strict** | Type safety across domain and UI | — | Apache-2.0 |
| Navigation | **expo-router** | File-based, typed routes, deep links for widgets and notifications | React Navigation directly (expo-router builds on it) | MIT |
| Database | **SQLite + SQLCipher via expo-sqlite** (`useSQLCipher`) | Single-file and durable, a Library of Congress recommended archival format, FTS5, encrypted at rest, first-party Expo module | op-sqlite (fallback if R-01 fails its perf or feature gates), WatermelonDB/Realm (extra abstraction, harder to migrate and export) | MIT; SQLCipher community BSD-style |
| Query layer | **Hand-written SQL + typed repositories** (D-021) | Auditable SQL for a ledger, exact control of transactions and indexes, no ORM migration magic | Drizzle, Kysely (reconsider if repositories become repetitive; a decision entry is required) | — |
| Lists | **@shopify/flash-list** | Recycling and blank-area metrics for G-PERF-03 | FlatList (slower at 100k) | MIT |
| UI state | **Zustand** (small stores) + React state | Tiny; ledger data stays in SQLite | Redux Toolkit (heavier); TanStack Query (no server) | MIT |
| Animation and gestures | **react-native-reanimated, react-native-gesture-handler** | Smooth on low-end, honours reduced motion | Animated API alone | MIT |
| Graphics and charts | **react-native-svg**, with a charting approach chosen in M3 (R-15) | Lightweight; Skia-based charts may be too heavy for low-end | — | MIT |
| i18n | **i18next + react-i18next + i18next-icu**, number/date formatting in `packages/money`/`i18n` | ICU plurals for bn/hi/es/fr/de/pt, namespaces, lazy catalogs | FormatJS/react-intl (heavier Intl polyfills on Hermes) | MIT |
| Locale info | **expo-localization** | Device locales, region, calendar and week info | — | MIT |
| Device auth | **expo-local-authentication** + pf-native for the API < 30 credential path | Covers BiometricPrompt; our module handles the API 28–29 combination limit ([R-08](research.md#r-08)) | — | MIT |
| Crypto | **age-encryption (typage)** on Hermes *or* a native Kotlin age implementation, decided by R-02. `@noble/hashes` for SHA-256/HKDF in JS. Keystore AES-GCM in pf-native | age is a published spec with independent stock tools (the recovery promise) | Custom encryption format (not readable without us) | BSD-3 (typage), MIT (noble) |
| Zip | **fflate** | Fast, streaming, pure JS | JSZip (slower, no streaming) | MIT |
| Files and sharing | **expo-file-system** (incl. `Directory.pickDirectoryAsync`), **expo-sharing**, **expo-print** (Recovery Kit and reports as PDF) | First-party; SAF persistence gaps are covered by pf-native (R-03) | — | MIT |
| Background, SAF, Keystore, widget | **modules/pf-native** (Expo Modules API, Kotlin): WorkManager, DocumentsContract, AndroidKeyStore, App Widget, TileService | `expo-background-task` requires network (R-06); persisted SAF tree grants are not exposed by Expo | Third-party background libs (network or FCM assumptions) | GPL-3.0-or-later (ours) |
| Notifications (M2) | Local-only: pf-native NotificationCompat, *or* notifee if R-13 shows it is free of FCM and Play Services | `expo-notifications` pulls in Firebase Messaging on Android, which conflicts with F-Droid and D-002 | expo-notifications | — |
| IDs | **UUIDv7** generator in `packages/ledger` (≈ 40 lines, uses `Crypto.random`) | No dependency for something this small | `uuidv7` npm package | — |

**Explicitly excluded:** `expo-updates` (no OTA, D-024), any analytics/crash SDK (D-019), Google Play Services and Firebase in core
(F-Droid, D-002), `INTERNET`-requiring libraries in release builds.

## Quality and tooling stack

| Concern | Choice | Notes |
|---|---|---|
| Package manager | **pnpm** workspaces (standalone install on this machine; `packageManager` pinned) | `node-linker=hoisted` (`.npmrc`) for Metro and RN autolinking; undeclared imports are caught by depcruise `no-undeclared-dependencies` instead |
| Node | **Node 26 LTS** via fnm (`.nvmrc`) | `node:sqlite` is used in tests |
| Type checking | `tsc -b` with project references, TypeScript 6.0.3 (D-028) | `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride` |
| Lint | **ESLint 10 flat config** + typescript-eslint (strict, type-checked) + react-hooks + project rules as `no-restricted-syntax` selectors: no float money ops, no `Date` in the domain, no literal UI text, logical start/end only, no raw colours, every pressable has a role (D-027) | `--max-warnings 0` |
| Format | **Prettier** | Enforced in CI |
| Boundaries | **dependency-cruiser** | Layer rules from architecture.md |
| Unit/property tests (pure packages, CLI) | **Vitest** + **fast-check** | Fast, native ESM/TS in Node |
| RN component tests | **jest-expo** + @testing-library/react-native | Includes accessibility queries (`getByRole`, labels) |
| E2E | **Maestro** flows in `apps/mobile/e2e/` (machine-wide CLI) | Journeys, restore, TalkBack-adjacent checks; runs against the connected device or emulator |
| Versioning | **Changesets** updates the app package version and changelog. Expo derives Android `versionCode` from stable SemVer. | [Changesets workflow](../.changeset/README.md) |
| CI | **GitHub Actions**: install → typecheck → lint → depcruise → test → i18n coverage → licence audit → release APK build → permission check → APK size | `tools/scripts/*` are reusable locally |
| Dependency updates | **Renovate** | Grouping as in the version policy |
| Licence audit | `license-checker-rseidelsohn` inventories installed packages. [The audit script](../tools/scripts/license-check.mjs) checks exact approved licence identifiers and expressions. | Unknown licences fail CI. CC BY data clauses are limited to the named upstream data packages. |

## Toolchain on the development machine

WSL Ubuntu 24.04, as set up machine-wide. Don't install per-project copies.

- Node via fnm (default 26 LTS), pnpm standalone, JDK 17 (`JAVA_HOME`), Android SDK `/opt/android-sdk` (platform 36 + 37, build-tools
  36/37). Gradle downloads NDK and CMake itself.
- `adb` uses the Windows adb server (owns USB phones and the Windows emulator). Use whichever device is connected (D-004).
- **Gradle is capped** (`~/.gradle/gradle.properties`: Xmx3g, 6 workers). Run **one heavy build or test suite at a time**.
- Maestro: install the official CLI in `~/.maestro` and use `~/.maestro/bin/maestro` or add that directory to PATH.
- Reproduce GitHub Actions locally with `tools/scripts/ci.sh install`, `check`, `android-sdk`, `build-release`, `permissions` and `apk-size`
  in order. The build regenerates the ignored Android project and writes test-signed arm64-v8a and x86_64 release APKs.
  The report records compressed APK bytes against the 35 MB size target from G-PERF-06.
