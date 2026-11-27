# Architecture

> Owns: system context, repository/module structure, layering and dependency rules, ports and adapters, command and query flow,
> extension points, background work, localization architecture, error handling, diagnostics, performance design and build variants.
> Library choices and versions are in [tech-stack.md](tech-stack.md), the schema in [data-model.md](data-model.md), keys and backups in
> [security-and-recovery.md](security-and-recovery.md), and coding rules in [conventions.md](conventions.md).

## Quality attributes (in priority order)

1. **Correctness of money:** invariants enforced in one pure domain package, property-tested.
2. **Durability and recoverability:** no write can corrupt history; every format is versioned and readable forever.
3. **Privacy:** no network in release builds and a minimal permission set (D-002).
4. **Evolvability:** strict module boundaries, ports and adapters, registries instead of conditionals, forward-only migrations.
5. **Performance on low-end devices** with 10 years of history (gate G-PERF).
6. **Accessibility and localization** built into the component layer, not bolted on per screen.

## System context

```
                    ┌──────────────────────── Android device (trust boundary) ────────────────────────┐
  User ──touch/TalkBack──▶  App process (React Native, Hermes)                                        │
                    │        │  domain + application (TypeScript)                                     │
                    │        ├─▶ SQLCipher DB (app-private storage)                                   │
                    │        ├─▶ pf-native module ─▶ Android Keystore (key wrap) · WorkManager · SAF │
                    │        └─▶ Android system: BiometricPrompt, notifications, share/print sheets   │
                    │                                                                                 │
                    │  User-chosen SAF folder ◀── encrypted backup files (app writes; provider owns) │
                    └───────────────┬─────────────────────────────────────────────────────────────────┘
                                    │  (outside the app's control, user's choice)
                     Document provider sync (e.g. Google Drive app uploads the file) · Android Auto Backup / D2D
```

The app has **no server, no account and no `INTERNET` permission** in release builds. Everything that leaves the device does so through
an Android system component the user controls ([security-and-recovery.md § Data inventory](security-and-recovery.md#data-inventory)).

## Repository layout (pnpm workspace monorepo)

```
apps/
  mobile/                 Expo app (dev builds / CNG). Composition root. Routes + feature UI.
    app/                  expo-router routes: thin files that render feature screens
    src/features/<feature>/   shell · home · capture · activity · accounts · categories · reports · plan · books · backup · security · settings · onboarding · dev (debug-only tools)
      screens/ components/ hooks/ index.ts      (public API of the feature = index.ts only)
    src/composition/      wiring adapters → ports, app bootstrap, lock gate, error boundary
    src/platform/         thin TS wrappers over Expo/native modules (implement core ports)
    src/testing/          test-only helpers (render with providers); never imported by app code
    plugins/              config plugins (release-only INTERNET removal, debug app-id suffix)
modules/
  pf-native/              In-repo Expo Module (Kotlin): WorkManager jobs, persisted SAF tree access, Keystore wrap/unwrap,
                          PIN HMAC, FLAG_SECURE/recents, widget & QS tile (M2)
packages/
  money/                  Currency registry (ISO 4217, pinned), Money, Rate, BigInt conversion, half-even rounding, formatting primitives
  ledger/                 Pure domain: Book, Account, Entry, Posting, invariants, entry builders (expense/transfer/split/refund/…),
                          balance & report & forecast calculators, Result types. No I/O.
  core/                   Application layer: use cases (commands & queries), ports (interfaces), unit-of-work, change bus,
                          health check orchestration, backup/restore orchestration
  db/                     SQLite adapter: migrations, repositories, query implementations, SqlDriver port + drivers
                          (expo-sqlite/SQLCipher on device, node:sqlite in tests)
  backup/                 Backup container: manifest, zip, age envelope, verification; runs on device and in Node
  i18n/                   Message catalogs (ICU), locale resolution, number/date formatters, pseudo-locales
  ui/                     Design-system tokens + accessible components (React Native), no business logic
  testkit/                Fixture generator (deterministic seeds, 100k/10y), golden examples, fakes for every port
tools/
  recovery-cli/           Node CLI: backup → CSV/JSONL/SQLite without the app (G-REC-05)
  scripts/                CI helpers: permission check, i18n coverage, licence audit, APK size
docs/                     This documentation set
```

Why a monorepo with pure packages: the money and ledger logic, which is the part that must be correct for decades, has **no React Native
dependency**. It is tested in Node at full speed, reused by the recovery CLI, and keeps iOS, desktop or web clients possible later without a
rewrite.

## Layers and dependency rules

```
 apps/mobile (features, composition)            ← may import everything below, only via package public APIs
     │
 packages/ui      packages/i18n                 ← presentation building blocks (no domain imports in ui)
     │
 packages/core  (use cases, ports)              ← imports ledger, money; never imports db/backup/expo/react-native
     │
 packages/ledger                                ← imports money only
     │
 packages/money                                 ← imports nothing internal
 packages/db, packages/backup = adapters        ← implement core ports; import core, ledger, money; never ui
```

These are enforced by **dependency-cruiser** in CI (F-PLAT-02):
- No cycles. Packages import each other only via `package.json` `exports`.
- `ledger`, `money` and `core` must not import `react`, `react-native`, `expo*` or Node built-ins.
- Feature folders import another feature only through its `index.ts`. Routes contain no logic.
- Only `src/composition` may import concrete adapters.

## Ports and adapters

| Port (in `core`) | Device adapter | Test adapter |
|---|---|---|
| `SqlDriver` (exec, query, transaction) | expo-sqlite + SQLCipher | `node:sqlite` |
| `KeyVault` (wrap/unwrap DEK, store recovery key, PIN verifier) | pf-native → Android Keystore | in-memory fake |
| `Clock`, `IdGenerator` (UUIDv7) | system | fixed/seeded |
| `FileStore` (app-private files, snapshots) | expo-file-system | tmp dir |
| `BackupDestination` (list/write/read/delete in user folder) | pf-native SAF tree | tmp dir / fault-injecting fake |
| `Crypto` (random, SHA-256, age encrypt/decrypt, HKDF) | per spike R-02: typage on Hermes or native | Node |
| `Scheduler` (periodic/one-off background jobs) | pf-native WorkManager | manual trigger |
| `Notifier` (local reminders, M2) | per R-13 | recorder |
| `DeviceAuth` (biometric/credential prompt, capability query) | expo-local-authentication + pf-native for API < 30 path | scripted fake |
| `Locale` (current locale, digits, week start) | expo-localization | fixed |

Every port has a **contract test suite** in `testkit` that both adapters must pass.

## Command and query flow

```
UI event → use case (core) → domain builder validates (ledger, Result<Entry, DomainError>)
        → UnitOfWork.transaction { repositories write entry + postings + revision + caches }
        → ChangeBus.emit({ tables, bookId, accountIds, months })
        → subscribed queries whose dependencies intersect re-run → UI re-renders
```

- **Writes are commands** (`recordExpense`, `recordTransfer`, `splitEntry`, `refundEntry`, `adjustBalance`, `editEntry`, `deleteEntry`,
  `restoreEntry`, …). Each is one SQLite transaction. A failure means nothing is written.
- **Reads are queries** (`getHomeSummary`, `listActivity(cursor, filters)`, `explainBalance(accountId, asOf)`, `spendingByCategory(range)`, …)
  with declared dependencies for invalidation. A small in-house `useLedgerQuery(query, args)` hook subscribes to the ChangeBus.
  There is no server-cache library and no global store of ledger data.
- **UI state** (draft entry, filters, sheet visibility) lives in component state or small Zustand stores. Drafts persist to
  device-local storage (F-CAP-12).

## Extension points (registries, not conditionals)

| Registry | Adds | Example |
|---|---|---|
| Account types | subtype metadata: icon, default flags, allowed currencies, UI fields | add "Gold" (commodity XAU-g) |
| Entry builders | a new user-facing transaction kind compiled to postings | "Loan payment" (principal + interest) |
| Importers | `parse(file) → rows`, `map(rows, profile) → draft entries` | CSV profile, OFX, QIF, SMS-text template |
| Reports | definition: query, grouping, chart, Explain mapping | "Category trend", "Income vs spending" |
| Backup destinations | `BackupDestination` implementations | SAF folder (R1); Drive API (only after an opt-in network ADR) |
| Currencies / commodities | registry entries + user commodities | ISO 4217 update, BTC |
| Feature flags | local, compile-time default + Diagnostics toggle (debug builds) | ship M2 screens dark |

A new capability should usually be a registry entry plus a use case, not an edit to an existing `switch` statement.

## Background work

- **Backups and the health check** use the `Scheduler` port, implemented by **pf-native on WorkManager**:
  - Unique periodic work (24 h) with constraints *battery not low* and *storage not low*, and **no network constraint**. This is
    deliberate: `expo-background-task` requires connectivity, and local/SAF backups do not ([research.md R-06](research.md#r-06)).
  - The worker runs a headless JS task (or a native pipeline if R-02 chooses native age) using the same `core` orchestration.
  - It runs **opportunistically**: when the app goes to the background with ≥ 1 change since the last backup, debounced 2 min.
- OEM battery managers may defer work, so the UI never claims a backup that hasn't completed. The status comes from recorded `backup_events`.
- **Reminders** (M2) use inexact alarms or WorkManager and local notifications only. There is no FCM or Play Services (R-13).

## Device-local state

Some state is **per device** and must not travel inside backups: the backup folder URI and persisted grant, lock settings and the
PIN verifier, Keystore aliases, and "last fresh-device restore" for this device. It lives in an encrypted device-local store (pf-native,
Keystore-wrapped) outside `ledger.db`. Ledger-meaningful preferences live in the `settings` table and travel with backups.

## Localization architecture

- **Catalogs:** `packages/i18n/locales/<bcp47>/<namespace>.json`, ICU MessageFormat (plurals, selects). Launch locales are **en, bn, hi,
  es, fr, de, pt** (D-003), with pseudo-locales `en-XA` (accented, +40% length) and `ar-XB` (RTL) in debug builds.
- **Resolution:** device locale → best match among those shipped → `en`. Users can override per app (Android 13 per-app language +
  in-app setting).
- **Formatting:**
  - `packages/money` formats amounts. Grouping (incl. **lakh/crore** for `bn-BD`, `hi-IN`, `en-IN`), decimal separator, native digits (Bengali ০-৯ and Devanagari ०-९
    as an option) and currency placement come from `Intl.NumberFormat` if R-04 proves Hermes support for all launch locales. Otherwise they come from
    bundled CLDR-derived data for shipped locales. The amount keypad accepts the locale decimal separator and native digits.
  - Dates use the same approach.
- **RTL:** layout uses logical start/end properties only (lint rule). Icons with direction are mirrored, and Arabic/Urdu are ready to add.
- **Adding a language** means adding catalogs, passing the coverage check and pseudo-locale run, and recording a native-speaker review (G-L10N).

## Error handling

- `ledger` and `core` return `Result<T, E>` for **expected** failures (validation, invariant, not found, conflict) with typed codes.
  Every code maps to an i18n message and **one next action**.
- **Unexpected** exceptions are caught at the use-case boundary and the React error boundary, logged locally, and shown as "Something went
  wrong; your data is safe" with **Copy diagnostics** and **Export data**. Input drafts are preserved.
- Storage errors during a write roll back the transaction. The UI never shows a success state before commit.
- Native module errors are normalized to stable codes (e.g. `BACKUP_DEST_UNAVAILABLE`, `KEY_INVALIDATED`, `SAF_PERMISSION_LOST`).

## Diagnostics without telemetry

A local rolling log (≤ 1 MB, 14 days) records app version, schema version, step timings, error codes and health-check results.
**Amounts, notes, payees and account names are redacted at write time.** The user can view it and share it manually (share sheet). Nothing
is ever sent automatically (D-019).

## Performance design (100k entries / 10 years on a low-end device)

- Keyset pagination for Activity (`date, id` cursor), never `OFFSET`. FlashList with fixed-height rows where possible.
- Home and reports read **caches** (`balance_cache`, `monthly_totals`), with O(accounts) work at start, not O(entries).
- Startup budget: open DB plus key unwrap ≤ 300 ms, first Home query ≤ 200 ms, minimal JS before first frame. Routes are lazy, and heavy
  libraries (charts, import parsers, age) load on demand.
- Backup snapshots stream (zip and age in 64 KiB chunks), so memory is O(chunk), not O(DB size).
- The perf harness (F-PLAT-06) loads the 100k fixture and records timings via logcat markers in a `perf` build variant (G-PERF).

## Build variants and configuration

| Variant | Purpose | Network | Notes |
|---|---|---|---|
| `debug` | Development with Metro | `INTERNET` present (Metro) | Pseudo-locales, feature-flag toggles, dev menu |
| `perf` | Release config + perf markers and a synthetic fixture | none | Isolated `app.personal.finance.perf` sandbox (D-035) |
| `release` | Shipped | **none** (removed via a config plugin in the release manifest; verified by `aapt2`, G-PRIV-01) | R8/minify on, Hermes bytecode, no dev tools, no OTA updates (D-024) |

- **Application ID: `app.personal.finance`** (D-025). Debug uses the suffix `.debug` and perf uses `.perf` so all three builds can be installed side by side.
- `minSdk` is the Expo SDK default (A-03). `targetSdk` = **36**, as required by Google Play since 2026-08-31 ([research.md](research.md#platform-facts)).
  `compileSdk` = **37** with build-tools 37.0.0, because Expo SDK 58 modules require it (D-030). That changes only the APIs we compile against, not runtime behaviour.
- **CNG (Continuous Native Generation):** `android/` is generated by `expo prebuild` and **not committed**. All native configuration lives in
  `app.config.ts` and config plugins, so SDK upgrades stay mechanical.
- Builds run locally (WSL, Gradle capped as described in CLAUDE.md) and in GitHub Actions. There is no EAS dependency for releases, which keeps builds reproducible
  and F-Droid compatible (M6).
