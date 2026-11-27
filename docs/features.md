# Feature register

> Owns: every feature's stable ID, priority, milestone, dependencies, user outcome, acceptance criteria (ACs), and **separate**
> implementation and verification states. Journeys are in [product.md](product.md), rules in [financial-rules.md](financial-rules.md),
> sequencing in [roadmap.md](roadmap.md), and gates in [verification.md](verification.md).

## How to use this register

- **IDs** `F-<AREA>-<NN>` are permanent. They are never renumbered or reused, and a dropped feature is marked `dropped` with a reason.
- **Priority:**
  - **P0** is required for R1 (the first trustworthy release).
  - **P1** is high value, following R1 within the full product.
  - **P2** is valuable but can wait.
  - **P3** is nice-to-have or research.
- **Impl state:** `todo` → `doing` → `done` (code merged, ACs implemented).
- **Verify state:** `unverified` → `verified` (every AC proven, with an **evidence link**) → `regressed` (a later check failed; fix before release).
  `done` is not `verified`. **`verified` without an evidence link is invalid**, and agents must revert it to `unverified`.
- **Evidence** links to an implementation-log entry plus artifacts in `docs/evidence/<F-ID>/<date>/` (test output with AC names, Maestro
  report, screenshots, device and Android version).
- ACs are numbered (`F-CAP-03.AC2`) and cited in test names (conventions.md § Tests).
- Areas: PLAT platform · CAP capture · ACC accounts · CAT categories · RPT activity & reports · REC recurring · BUD budgets · FC forecast ·
  GOAL goals · DEBT debts & IOUs · FX currencies · NW net worth · AST assets & investments · BOOK books · IO import/export · SEC security ·
  BAK backup & restore · L10N localization · A11Y accessibility · SYNC research.

## Index

State as of 2026-11-27. F-PLAT-01 has release smoke evidence on the API 37 emulator and phone. F-PLAT-02 passed local and hosted
CI checks. F-PLAT-03 has a verified Hermes number matrix. F-PLAT-04 has verified ledger builders, invariants and calculators.
F-PLAT-05 has a shared Node and emulator storage contract. F-PLAT-07 has started with shared components, contrast tests and the iOS-inspired shell.

| ID | Title | P | Milestone | Depends on | Impl | Verify | Evidence |
|---|---|---|---|---|---|---|---|
| F-PLAT-01 | Workspace & app scaffold | P0 | M0 | — | done | verified | [log](implementation_log/2026-11-26.md), [evidence](evidence/F-PLAT-01/2026-11-26/), [emulator rerun](evidence/F-PLAT-01/2026-11-27/) |
| F-PLAT-02 | CI & quality automation | P0 | M0 | PLAT-01 | done | verified | [log](implementation_log/2026-11-27.md), [local evidence](evidence/F-PLAT-02/2026-11-26/), [hosted evidence](evidence/F-PLAT-02/2026-11-27/) |
| F-PLAT-03 | Money package | P0 | M0 | PLAT-01 | done | verified | [log](implementation_log/2026-11-26.md#codex-continuation-for-m0-t3-and-physical-device-checks), [evidence](evidence/F-PLAT-03/2026-11-26/) |
| F-PLAT-04 | Ledger domain core | P0 | M0 | PLAT-03 | done | verified | [log](implementation_log/2026-11-27.md), [evidence](evidence/F-PLAT-04/2026-11-27/) |
| F-PLAT-05 | Encrypted DB, repositories & migrations | P0 | M0 | PLAT-04, R-01 | done | verified | [log](implementation_log/2026-11-27.md#sqlcipher-and-atomic-storage), [Node and emulator evidence](evidence/F-PLAT-05/2026-11-27/) |
| F-PLAT-06 | Testkit: fixtures, golden examples, perf harness | P0 | M0 | PLAT-04, PLAT-05 | done | verified | [Fixture, suite and emulator](evidence/F-PLAT-06/2026-11-27/) |
| F-PLAT-09 | pf-native module | P0 | M0 | PLAT-01, R-03, R-05, R-06, R-08 | todo | unverified | — |
| F-PLAT-07 | Design-system foundation | P0 | M1 | PLAT-01 | doing | unverified | — |
| F-PLAT-08 | Diagnostics log & ledger health check | P0 | M1 | PLAT-05 | todo | unverified | — |
| F-PLAT-10 | App shell, navigation & settings | P0 | M1 | PLAT-07 | todo | unverified | — |
| F-PLAT-12 | Local feature flags | P1 | M1 | PLAT-10 | todo | unverified | — |
| F-PLAT-11 | Release pipeline & distribution | P1 | M6 | PLAT-02 | todo | unverified | — |
| F-CAP-01 | First-run quick expense | P0 | M1 | PLAT-10, CAT-01, ACC-01 | todo | unverified | — |
| F-CAP-02 | Expense & income entry | P0 | M1 | PLAT-05, PLAT-07 | todo | unverified | — |
| F-CAP-03 | Transfers (fee, cross-currency, pay card) | P0 | M1 | CAP-02, FX-01 | todo | unverified | — |
| F-CAP-04 | Split transactions | P0 | M1 | CAP-02 | todo | unverified | — |
| F-CAP-05 | Refunds (full & partial) | P0 | M1 | CAP-02 | todo | unverified | — |
| F-CAP-06 | Edit, delete, undo & history | P0 | M1 | CAP-02 | todo | unverified | — |
| F-CAP-12 | Draft preservation | P0 | M1 | CAP-02 | todo | unverified | — |
| F-CAP-07 | Templates, recents & smart defaults | P1 | M1 | CAP-02 | todo | unverified | — |
| F-CAP-11 | Keypad arithmetic | P1 | M1 | PLAT-07 | todo | unverified | — |
| F-CAP-13 | Payees & tags | P1 | M1 | CAP-02 | todo | unverified | — |
| F-CAP-08 | Quick-add widget & Quick Settings tile | P1 | M2 | CAP-01, PLAT-09 | todo | unverified | — |
| F-CAP-09 | Paste/share SMS text to pre-fill | P2 | M4 | CAP-02, CAP-14 | todo | unverified | — |
| F-CAP-14 | Auto-categorisation rules | P2 | M4 | CAP-13 | todo | unverified | — |
| F-CAP-10 | Receipt attachments | P2 | M5 | CAP-02, BAK-02 | todo | unverified | — |
| F-ACC-01 | Accounts (types, currency, opening balance) | P0 | M1 | PLAT-05 | todo | unverified | — |
| F-ACC-02 | Balance adjustment & cash count | P0 | M1 | ACC-01 | todo | unverified | — |
| F-ACC-04 | Account ledger, archive & reorder | P0 | M1 | ACC-01 | todo | unverified | — |
| F-ACC-03 | Reconciliation with statements | P1 | M2 | ACC-04 | todo | unverified | — |
| F-ACC-05 | Credit-card cycle (statement & due dates) | P1 | M2 | ACC-01, REC-02 | todo | unverified | — |
| F-CAT-01 | Categories (defaults, hierarchy, flags) | P0 | M1 | PLAT-05, L10N-01 | todo | unverified | — |
| F-CAT-02 | Merge & move categories | P1 | M2 | CAT-01 | todo | unverified | — |
| F-RPT-01 | Activity: list, search & filters | P0 | M1 | CAP-02 | todo | unverified | — |
| F-RPT-02 | Explain any number | P0 | M1 | RPT-01 | todo | unverified | — |
| F-RPT-03 | Home summary (five questions, R1 subset) | P0 | M1 | ACC-01, RPT-04, BAK-04 | todo | unverified | — |
| F-RPT-04 | Monthly "where did it go" report | P0 | M1 | CAT-01 | todo | unverified | — |
| F-RPT-06 | Calendar view | P2 | M2 | RPT-01 | todo | unverified | — |
| F-RPT-05 | Trends, cash flow & year in review | P1 | M3 | RPT-04, FX-03 | todo | unverified | — |
| F-RPT-07 | PDF / print reports | P2 | M5 | RPT-05 | todo | unverified | — |
| F-REC-01 | Recurring bills & income | P1 | M2 | CAP-02 | todo | unverified | — |
| F-REC-02 | Local reminders | P1 | M2 | REC-01, R-13 | todo | unverified | — |
| F-REC-03 | Catch-up after absence | P1 | M2 | REC-01, ACC-02 | todo | unverified | — |
| F-REC-04 | Subscriptions overview | P2 | M3 | REC-01 | todo | unverified | — |
| F-BUD-01 | Monthly category budgets | P1 | M2 | CAT-01, RPT-04 | todo | unverified | — |
| F-BUD-02 | Bill reserves (earmarks) | P1 | M2 | REC-01 | todo | unverified | — |
| F-BUD-03 | Envelope / zero-based mode | P2 | M3 | BUD-01, GOAL-01 | todo | unverified | — |
| F-FC-01 | Safe to spend until next income | P1 | M2 | REC-01, BUD-02 | todo | unverified | — |
| F-FC-02 | Runway | P1 | M2 | RPT-04 | todo | unverified | — |
| F-FC-03 | Cash-flow forecast & what-if | P2 | M3 | FC-01 | todo | unverified | — |
| F-GOAL-01 | Savings goals | P1 | M3 | BUD-02 | todo | unverified | — |
| F-DEBT-01 | Loans & debts with interest | P1 | M3 | ACC-01, REC-01 | todo | unverified | — |
| F-DEBT-02 | Owed to me & IOUs with people | P1 | M3 | ACC-01 | todo | unverified | — |
| F-DEBT-03 | Shared expenses & settle-up | P2 | M3 | DEBT-02, CAP-04 | todo | unverified | — |
| F-FX-01 | Multi-currency accounts & per-currency totals | P0 | M1 | PLAT-03, ACC-01 | todo | unverified | — |
| F-FX-02 | Exchange-rate table | P1 | M3 | FX-01 | todo | unverified | — |
| F-FX-03 | Converted reports & revaluation | P1 | M3 | FX-02 | todo | unverified | — |
| F-NW-01 | Net worth & history | P1 | M3 | FX-03, DEBT-01 | todo | unverified | — |
| F-BOOK-01 | Multiple books | P1 | M4 | PLAT-05 | todo | unverified | — |
| F-BOOK-02 | Cross-book owner transfers | P1 | M4 | BOOK-01 | todo | unverified | — |
| F-BOOK-03 | Consolidated view | P1 | M4 | BOOK-02, FX-03 | todo | unverified | — |
| F-BOOK-04 | Fiscal year & year-end summary | P2 | M4 | BOOK-01 | todo | unverified | — |
| F-IO-01 | Export CSV / JSONL | P0 | M1 | PLAT-05 | todo | unverified | — |
| F-IO-02 | Recovery CLI | P0 | M1 | BAK-01 | todo | unverified | — |
| F-IO-03 | CSV import with mapping & review | P1 | M4 | IO-05 | todo | unverified | — |
| F-IO-05 | Duplicate detection | P1 | M4 | CAP-02 | todo | unverified | — |
| F-IO-04 | OFX / QIF import | P2 | M4 | IO-03 | todo | unverified | — |
| F-AST-01 | Assets with valuations | P2 | M5 | NW-01 | todo | unverified | — |
| F-AST-02 | Investment holdings | P2 | M5 | AST-01, FX-02 | todo | unverified | — |
| F-AST-03 | Investment performance (XIRR) | P3 | M5 | AST-02 | todo | unverified | — |
| F-SEC-03 | Encryption at rest & key hierarchy | P0 | M1 | PLAT-05, PLAT-09 | todo | unverified | — |
| F-SEC-05 | Recovery Kit | P0 | M1 | SEC-03 | todo | unverified | — |
| F-SEC-01 | App lock (biometric / device credential) | P0 | M1 | PLAT-09, PLAT-10 | todo | unverified | — |
| F-SEC-02 | App PIN fallback | P0 | M1 | SEC-01 | todo | unverified | — |
| F-SEC-04 | Privacy screen & screenshot control | P0 | M1 | PLAT-09 | todo | unverified | — |
| F-SEC-06 | Privacy statement screen | P0 | M1 | PLAT-10 | todo | unverified | — |
| F-SEC-07 | Optional additional passphrase | P2 | M5 | SEC-05 | todo | unverified | — |
| F-BAK-07 | Pre-migration & pre-restore snapshots | P0 | M1 | PLAT-05 | todo | unverified | — |
| F-BAK-01 | Backup destination & back up now | P0 | M1 | SEC-05, PLAT-09, R-02 | todo | unverified | — |
| F-BAK-02 | Scheduled backups & retention | P0 | M1 | BAK-01 | todo | unverified | — |
| F-BAK-03 | Restore drill (verification) | P0 | M1 | BAK-01 | todo | unverified | — |
| F-BAK-04 | Backup status | P0 | M1 | BAK-02, BAK-03 | todo | unverified | — |
| F-BAK-05 | Restore (staging, compare, undo) | P0 | M1 | BAK-03, BAK-07 | todo | unverified | — |
| F-BAK-06 | System backup convenience & key-less restore | P1 | M1 | SEC-03, R-05, R-07 | todo | unverified | — |
| F-L10N-01 | i18n framework & 7 launch locales | P0 | M1 | PLAT-01 | todo | unverified | — |
| F-L10N-02 | Locale-aware amount entry & formatting | P0 | M1 | PLAT-03, R-04 | todo | unverified | — |
| F-L10N-03 | RTL readiness | P1 | M1 | PLAT-07 | todo | unverified | — |
| F-L10N-05 | Per-app language setting | P1 | M1 | L10N-01 | todo | unverified | — |
| F-L10N-04 | Additional languages | P2 | M6 | L10N-03 | todo | unverified | — |
| F-A11Y-01 | Screen-reader complete journeys | P0 | M1 | PLAT-07 | todo | unverified | — |
| F-A11Y-02 | Large text (200%) | P0 | M1 | PLAT-07 | todo | unverified | — |
| F-A11Y-03 | Contrast, motion & non-colour cues | P0 | M1 | PLAT-07 | todo | unverified | — |
| F-A11Y-04 | High-contrast theme | P2 | M3 | PLAT-07 | todo | unverified | — |
| F-SYNC-01 | Multi-device sync (research only) | P3 | backlog | BAK-05 | todo | unverified | — |

---

## Platform

<a id="f-plat-01"></a>
### F-PLAT-01 · Workspace & app scaffold — P0 · M0
**Outcome:** every later task has a buildable, type-checked, boundary-enforced workspace and an installable Android app.
- AC1. The pnpm workspace contains `apps/mobile`, `packages/{money,ledger,core,db,backup,i18n,ui,testkit}`, `modules/pf-native`,
  `tools/{recovery-cli,scripts}`. Each package has `package.json` `exports`, `src/index.ts`, a tsconfig project reference and one passing placeholder test.
- AC2. The root scripts `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm depcruise` and `pnpm check` (all of them) pass on a clean clone with Node 26.
- AC3. `apps/mobile` uses the latest stable Expo SDK (versions via `expo install`), New Architecture, Hermes, expo-router with a 4-slot
  placeholder tab shell (Home, Activity, +, More), `applicationId app.personal.finance` (debug suffix `.debug`), targetSdk 36 (compileSdk 37 per D-030).
- AC4. `pnpm --filter mobile prebuild` then `./gradlew assembleRelease` produces a release APK, and `aapt2 dump permissions` shows **no**
  `android.permission.INTERNET`. A debug build still connects to Metro.
- AC5. The app installs and launches on the connected device or emulator and shows the tab shell. Startup has no red-box or yellow-box errors.
- AC6. dependency-cruiser rules from architecture.md are in place, and a deliberate violation fails `pnpm depcruise`.
- AC7. `.gitignore` excludes `android/`, `ios/`, build outputs, `.env*` and keystores. `.nvmrc` and `packageManager` are pinned.

<a id="f-plat-02"></a>
### F-PLAT-02 · CI & quality automation — P0 · M0
**Outcome:** regressions are caught automatically on every push.
- AC1. The GitHub Actions workflow runs install → typecheck → lint → depcruise → tests → i18n coverage → licence audit → release APK build → permission
  allowlist check → APK size report, with each step reproducible locally via `tools/scripts`.
- AC2. The permission allowlist check fails if the release manifest gains any permission not in `tools/scripts/permissions.allow` (G-PRIV-01).
- AC3. The licence audit fails on licences outside the allowlist (tech-stack.md).
- AC4. PR template (conventions.md checklist), CODEOWNERS, issue templates (bug, feature request linking to queue), Renovate config, changesets.

<a id="f-plat-03"></a>
### F-PLAT-03 · Money package — P0 · M0
**Outcome:** a single, proven implementation of amounts, currencies, rates and rounding.
- AC1. The ISO 4217 registry (pinned version noted) exposes minor units for all active codes. Custom commodities support 0–8 decimals.
- AC2. Conversion uses BigInt rational arithmetic with half-even rounding, and reproduces every row of financial-rules [Example 7](financial-rules.md#ex7) and [Example 8](financial-rules.md#ex8).
- AC3. Parsing user input respects currency decimals (rejects excess precision, R3). Values outside the safe-integer range are rejected (I6).
- AC4. Property tests: conversion round-trips within one source minor unit when a source minor unit is worth at least half a
  target minor unit and both results fit I6. Sums of rounded parts are deterministic. Lint enforces BigInt arithmetic in the package.
- AC5. The formatting primitives produce grouping and digits per locale for the 7 launch locales (data from Intl or bundled CLDR per R-04).

<a id="f-plat-04"></a>
### F-PLAT-04 · Ledger domain core — P0 · M0
**Outcome:** money rules live in one pure, exhaustively tested package.
- AC1. Entry builders exist for expense, income, transfer (+fee, +cross-currency via trading accounts), split, refund, adjustment and opening balance. Each
  returns `Result<Entry, DomainError>`. The book-link builder returns a `Result` with the pair of entries for one atomic write.
- AC2. Invariants I1–I8 are enforced. The property suite (10k random entries × 100 seeds) finds no imbalanced entry (G-FIN-01).
- AC3. Calculators for balance-as-of, spending/income by category and period (with the refund attribution option), and per-currency totals reproduce
  Examples 1–6 and 9 as golden fixtures (G-FIN-02).
- AC4. No imports of RN, Expo or Node built-ins (depcruise).

<a id="f-plat-05"></a>
### F-PLAT-05 · Encrypted DB, repositories & migrations — P0 · M0
**Outcome:** durable, encrypted storage that can evolve without losing a record.
- AC1. Migration `0001` creates the M0/M1 tables from data-model.md (STRICT, CHECKs, indexes, FTS5 if R-01 confirms it).
- AC2. On device, `PRAGMA cipher_version` is non-empty and the DB file header is not `SQLite format 3` (G-PRIV-02). Startup refuses to run otherwise.
- AC3. Repositories write an entry, its postings, its revision and its caches in one transaction. Killing the process mid-write leaves no partial entry
  (fault-injection test with the node driver).
- AC4. The migration runner: checksums, one transaction, pre-migration snapshot hook, downgrade protection (G-MIG-03).
- AC5. The same repository contract tests pass on `node:sqlite` and on expo-sqlite (device run).

<a id="f-plat-06"></a>
### F-PLAT-06 · Testkit: fixtures, golden examples, perf harness — P0 · M0
**Outcome:** correctness and performance claims are measured, not assumed.
- AC1. A deterministic generator (seeded) produces ledgers of N entries over Y years with realistic shapes (salary, rent, daily cash, transfers,
  cards, refunds, 3 currencies). The 100k/10y fixture builds in under 60 s in Node.
- AC2. Every worked example in financial-rules.md exists as a golden JSON fixture and runs in CI.
- AC3. A `perf` build variant emits logcat timing markers. `tools/scripts/perf.sh` loads the fixture on the connected device and prints G-PERF metrics.

<a id="f-plat-07"></a>
### F-PLAT-07 · Design-system foundation — P0 · M1
**Outcome:** screens are accessible, localizable and consistent by construction.
- AC1. Tokens satisfy design-system.md contrast rules, verified by a unit test computing ratios for every text/surface pair in light and dark.
- AC2. Components from the inventory needed in R1 exist with light, dark, 200%-font and RTL samples.
- AC3. `<Amount>` produces locale-correct visual and spoken forms for the 7 locales (snapshot tests).
- AC4. `<AmountKeypad>` passes accessibility tests (labels, announcements) and enforces currency decimals.

<a id="f-plat-08"></a>
### F-PLAT-08 · Diagnostics log & ledger health check — P0 · M1
**Outcome:** problems are detected early and can be reported without leaking data.
- AC1. The health check runs every data-model.md check, is time-boxed and resumable, and is triggered after migration, after restore, in drills, weekly and on demand.
- AC2. A seeded corruption (imbalanced entry, bad cache, date mismatch) is detected and reported in plain language. Caches self-heal.
- AC3. The diagnostics log redacts amounts, notes, payees and names at write time (test asserts that no fixture strings appear). The user can view and share it manually.

<a id="f-plat-09"></a>
### F-PLAT-09 · pf-native module — P0 · M0 (spikes) → M1 (hardened)
**Outcome:** the Android capabilities Expo doesn't cover, behind typed ports.
- AC1. WorkManager unique periodic and one-off jobs with battery-not-low and storage-not-low constraints and **no network constraint**, invoking a headless task (R-06).
- AC2. SAF: pick a tree, persist the grant across restarts and reboots, then list, create, write, rename (when supported), read and delete documents, including from a
  background job (R-03).
- AC3. Keystore: generate, wrap and unwrap the AES-GCM key (StrongBox when available, not auth-bound). PIN HMAC key. Normalized error codes (`KEY_INVALIDATED`, …).
- AC4. Privacy screen controls (`FLAG_SECURE`, recents screenshot).
- AC5. The port contract tests from `testkit` pass against the module on a device.

<a id="f-plat-10"></a>
### F-PLAT-10 · App shell, navigation & settings — P0 · M1
**Outcome:** a coherent frame that is fast to start, forgiving and accessible.
- AC1. Tabs as in product.md (five slots, Plan present with a preview until M2, D-031). The book switcher is hidden with a single book. Deep links to entry, account and backup screens work.
- AC2. Lock gate, error boundary ("your data is safe" plus copy diagnostics plus export), and a startup sequence within the G-PERF-01 budget.
- AC3. Settings: language, region/home currency, digits, week start, theme, lock and backup entry points.

<a id="f-plat-11"></a>
### F-PLAT-11 · Release pipeline & distribution — P1 · M6
**Outcome:** users can install trustworthy builds from F-Droid and Google Play.
- AC1. Signed release build from CI with the key held outside the repo. The versionCode is monotonic.
- AC2. F-Droid metadata, reproducible build instructions, and a verified reproduction by a second build.
- AC3. Play listing with a Data safety form matching security-and-recovery.md § Data inventory ("no data collected").

<a id="f-plat-12"></a>
### F-PLAT-12 · Local feature flags — P1 · M1
- AC1. Typed flags with compile-time defaults. A Diagnostics toggle exists in debug builds only. Release builds can't enable unfinished features.

## Capture

<a id="f-cap-01"></a>
### F-CAP-01 · First-run quick expense — P0 · M1
**Outcome:** a first-time user records a cash expense within seconds, with no setup (product.md J1).
- AC1. A fresh install opens directly to the amount keypad (no account creation, no forced onboarding). The currency chip is pre-set from the device region.
- AC2. Amount → category → Save takes **≤ 3 taps after typing the amount**. The defaults are a Cash account and today.
- AC3. In a moderated test (or a Maestro timing proxy), the median time from first launch to saved is **≤ 10 s** (vision.md measure).
- AC4. The confirmation offers Undo for 10 s and announces "Saved" to screen readers.
- AC5. A "Restoring from another phone?" link is visible on the first screen and leads to F-BAK-05.

<a id="f-cap-02"></a>
### F-CAP-02 · Expense & income entry — P0 · M1
- AC1. Fields: amount, type, category, account, date (default today, past and future allowed), optional time, note. Saving writes one balanced entry (I1, I2).
- AC2. Category and account chips show recent choices first. The last-used account per category is remembered.
- AC3. A future-dated entry is clearly marked "planned" and excluded from current balances until its date (it shows in Activity under "Upcoming").
- AC4. Validation errors are spoken and shown next to the field, with one next action.

<a id="f-cap-03"></a>
### F-CAP-03 · Transfers (fee, cross-currency, pay card) — P0 · M1
- AC1. A transfer between two own accounts posts no category lines, and spending is unchanged ([Example 1](financial-rules.md#ex1), [Example 3](financial-rules.md#ex3)).
- AC2. "Add fee" posts the fee as a separate expense from the source account. The fee category defaults to *Fees*.
- AC3. Accounts in different currencies require both amounts, store the implied rate, and post through trading accounts ([Example 5](financial-rules.md#ex5)).
- AC4. A credit-card account offers **Pay card**, which pre-fills a transfer of the full amount owed from the default bank account (product.md J10).

<a id="f-cap-04"></a>
### F-CAP-04 · Split transactions — P0 · M1
- AC1. One payment can be split across ≥ 2 categories. "Remaining to assign" is shown until it is 0, and saving is blocked while it isn't 0 (I2; [Example 6](financial-rules.md#ex6)).
- AC2. Split lines can have their own memo. Reports attribute each line to its own category.

<a id="f-cap-05"></a>
### F-CAP-05 · Refunds — P0 · M1
- AC1. "Refund" on an entry creates a linked entry reversing the chosen categories, fully or partially ([Example 2](financial-rules.md#ex2)).
- AC2. A refund is never income. By default spending drops in the refund's period, and the report option attributes it to the original period.
- AC3. Refunding more than the original warns (I7) but can be saved after confirmation.

<a id="f-cap-06"></a>
### F-CAP-06 · Edit, delete, undo & history — P0 · M1
- AC1. Any entry can be edited, and each save writes a revision. History shows before/after per revision in plain language.
- AC2. Delete is soft with Undo, items stay in *Recently deleted* for 90 days, and can be restored from there.
- AC3. Editing a reconciled line requires confirmation and records `reconciled_edit` (I8).
- AC4. Balances, caches and reports update immediately after edit, delete or restore (ChangeBus).

<a id="f-cap-12"></a>
### F-CAP-12 · Draft preservation — P0 · M1
- AC1. An unsaved entry survives navigation, app lock, process death and an incoming call, and is restored when Add reopens, with "Continue draft / Discard".

<a id="f-cap-07"></a>
### F-CAP-07 · Templates, recents & smart defaults — P1 · M1
- AC1. Save any entry as a template. Long-press **+** lists templates. Recent entries can be duplicated with one tap.
- AC2. Smart defaults (account per category, payee → category) are suggestions only and never auto-save.

<a id="f-cap-11"></a>
### F-CAP-11 · Keypad arithmetic — P1 · M1
- AC1. `+ − × ÷` with a previewed result. The result is rounded to the currency minor unit half-even, and the expression is stored in the memo when used.

<a id="f-cap-13"></a>
### F-CAP-13 · Payees & tags — P1 · M1
- AC1. Optional payee and tags per entry, with autocomplete, filters in Activity, and inclusion in exports.

<a id="f-cap-08"></a>
### F-CAP-08 · Quick-add widget & Quick Settings tile — P1 · M2
- AC1. A home-screen widget and a QS tile open the keypad directly (behind the lock gate when lock is enabled). The widget shows no amounts unless the user opts in.

<a id="f-cap-09"></a>
### F-CAP-09 · Paste/share SMS text to pre-fill — P2 · M4
- AC1. Sharing or pasting a mobile-wallet or bank message parses amount, fee, counterparty and balance via data-driven templates (e.g. bKash, Nagad, common banks)
  into a **draft** for confirmation. There is no `READ_SMS` permission.
- AC2. Unknown formats fall back to amount detection, and the user can save a new template.

<a id="f-cap-14"></a>
### F-CAP-14 · Auto-categorisation rules — P2 · M4
- AC1. Rules (payee/memo contains, amount range, account → category/payee/tags) apply to imports and SMS drafts. They are previewable and never applied silently to saved entries.

<a id="f-cap-10"></a>
### F-CAP-10 · Receipt attachments — P2 · M5
- AC1. Attach photos or PDFs (camera or picker), stored encrypted in app storage, included in backups, with size warnings and an excluded-from-Auto-Backup rule.

## Accounts & categories

<a id="f-acc-01"></a>
### F-ACC-01 · Accounts — P0 · M1
- AC1. Types: cash, bank, mobile wallet, credit card (with optional limit), savings, loan, plus others hidden until needed. Each has a name, currency, icon and optional institution and last 4 digits.
- AC2. Opening balance posts against Equity: Opening balances, so it is never income.
- AC3. Liabilities display "You owe …". Spendable flags default by type (financial-rules § Forecasts).

<a id="f-acc-02"></a>
### F-ACC-02 · Balance adjustment & cash count — P0 · M1
- AC1. "Set actual balance" creates an adjustment entry to *Unrecorded* (expense or income), labelled and excluded from budgets by default ([Example 9](financial-rules.md#ex9)).
- AC2. Cash count helper: enter note and coin counts per denomination (from a per-currency denomination table) → actual balance.

<a id="f-acc-04"></a>
### F-ACC-04 · Account ledger, archive & reorder — P0 · M1
- AC1. Account detail lists entries with a running balance (keyset-paged) and "balance on date" lookup.
- AC2. Archiving hides the account from pickers but keeps its history in reports. Accounts can be reordered.

<a id="f-acc-03"></a>
### F-ACC-03 · Reconciliation — P1 · M2
- AC1. Statement date plus closing balance, tick matching lines, live difference, Finish only at difference 0. Reconciled lines are then locked (I8, product.md J9).

<a id="f-acc-05"></a>
### F-ACC-05 · Credit-card cycle — P1 · M2
- AC1. Statement day and due day per card. The card shows "Statement balance" vs "Current balance", and a reminder fires before the due date.

<a id="f-cat-01"></a>
### F-CAT-01 · Categories — P0 · M1
- AC1. Localized default sets for expense and income (incl. Fees and Unrecorded), with subcategories, icons, colours and the `is_essential` flag.
- AC2. Users can create, rename, re-parent and archive categories. History is preserved, and a category with entries can't be deleted (only archived or merged in F-CAT-02).

<a id="f-cat-02"></a>
### F-CAT-02 · Merge & move categories — P1 · M2
- AC1. Merging moves all postings to the target and writes revisions. It can be undone for 30 days.

## Activity & reports

<a id="f-rpt-01"></a>
### F-RPT-01 · Activity — P0 · M1
- AC1. A day-grouped list with day totals, keyset paging, and smooth scrolling on the 100k fixture (G-PERF-03).
- AC2. Full-text search across notes, payees and memos plus filters (account, category, type, amount range, date range). Searching 100k entries takes ≤ 500 ms (G-PERF-04).
- AC3. Entry detail shows the lines in plain language (no debit/credit), history, Explain, and Refund, Duplicate and Delete actions.

<a id="f-rpt-02"></a>
### F-RPT-02 · Explain any number — P0 · M1
- AC1. Every balance and total on Home, Accounts and Reports opens an Explain sheet listing its contributing entries (filterable), whose sum equals the number shown.
- AC2. Estimates list their assumptions, each editable or linked to its source. Converted values show the rate, its date and source.

<a id="f-rpt-03"></a>
### F-RPT-03 · Home summary (R1) — P0 · M1
- AC1. *What I have*: spendable total per currency plus the accounts list. *Where it went*: this month's top categories. *What I owe*: cards and loans. *Backup* status per F-BAK-04.
- AC2. Totals are per currency without conversion in R1 (D-016). Each total is explainable (RPT-02).

<a id="f-rpt-04"></a>
### F-RPT-04 · Monthly "where did it go" — P0 · M1
- AC1. Spending by category for any month (and custom range), with subcategory drill-down, previous-period comparison, refunds shown, and the adjustment line separate.
- AC2. Totals use caches and render in ≤ 1 s on the 100k fixture (G-PERF-04).

<a id="f-rpt-06"></a>
### F-RPT-06 · Calendar view — P2 · M2
- AC1. A month grid with daily net spending and scheduled bills. Tapping a day opens its entries.

<a id="f-rpt-05"></a>
### F-RPT-05 · Trends, cash flow & year in review — P1 · M3
- AC1. Income vs spending per month, category trends over 12/24 months, cash flow by account, and a year-in-review summary. Charts have accessible data tables.

<a id="f-rpt-07"></a>
### F-RPT-07 · PDF / print reports — P2 · M5
- AC1. Any report can be exported to PDF via the system print framework, with a warning about network printers.

## Planning

<a id="f-rec-01"></a>
### F-REC-01 · Recurring bills & income — P1 · M2
- AC1. Schedules with RRULE-subset rules (monthly on the 1st or last day, weekly, every N days, yearly), fixed / average-of-last-3 / ask amount modes, pause and end.
- AC2. Due occurrences appear in Plan for confirm or skip. Nothing is posted automatically without the user's per-schedule opt-in ("auto-confirm").

<a id="f-rec-02"></a>
### F-REC-02 · Local reminders — P1 · M2
- AC1. Reminders N days before due, delivered without network or FCM (R-13). Lock-screen content is private, and the `POST_NOTIFICATIONS` permission is requested only when the first reminder is enabled.

<a id="f-rec-03"></a>
### F-REC-03 · Catch-up after absence — P1 · M2
- AC1. After ≥ 14 days without entries, Home offers catch-up: missed occurrences (confirm all / review / skip) and balance updates (F-ACC-02). The copy is nonjudgmental.

<a id="f-rec-04"></a>
### F-REC-04 · Subscriptions overview — P2 · M3
- AC1. Lists recurring outflows with monthly and yearly cost and the next date. Possible subscriptions are detected from repeated payees as suggestions.

<a id="f-bud-01"></a>
### F-BUD-01 · Monthly category budgets — P1 · M2
- AC1. A monthly amount per category (subcategories roll up), rollover none/positive/all, remaining shown with calm wording, adjustments excluded by default.

<a id="f-bud-02"></a>
### F-BUD-02 · Bill reserves (earmarks) — P1 · M2
- AC1. Earmark part of an account for upcoming bills or goals with no money movement. Earmarks reduce safe-to-spend when protected.

<a id="f-bud-03"></a>
### F-BUD-03 · Envelope / zero-based mode — P2 · M3
- AC1. An optional per-book mode where income is assigned to envelopes until "left to assign" reaches 0, built on earmarks.

<a id="f-fc-01"></a>
### F-FC-01 · Safe to spend until next income — P1 · M2
- AC1. Implements the formula in financial-rules § Forecasts and reproduces [Example 10](financial-rules.md#ex10). It is labelled an estimate and every assumption is editable in Explain.

<a id="f-fc-02"></a>
### F-FC-02 · Runway — P1 · M2
- AC1. Implements the runway formula and reproduces [Example 11](financial-rules.md#ex11), with an essential vs flexible breakdown and what-if cuts per category.

<a id="f-fc-03"></a>
### F-FC-03 · Cash-flow forecast & what-if — P2 · M3
- AC1. Projected daily balance for 90 days from schedules and averages, with the lowest-point warning and what-if scenarios. Everything is an estimate.

<a id="f-goal-01"></a>
### F-GOAL-01 · Savings goals — P1 · M3
- AC1. A target and optional date with progress from earmarks or a dedicated account, plus a suggested monthly amount. Completing or abandoning a goal is never shamed.

<a id="f-debt-01"></a>
### F-DEBT-01 · Loans & debts — P1 · M3
- AC1. Loan accounts with principal, rate and schedule. A payment splits principal and interest (interest = spending, principal = transfer). Amortisation and payoff-date estimates are shown.

<a id="f-debt-02"></a>
### F-DEBT-02 · Owed to me & IOUs — P1 · M3
- AC1. Receivable and payable accounts per person or client, with partial settlements, due dates and reminders. Lending and borrowing are never income or spending.

<a id="f-debt-03"></a>
### F-DEBT-03 · Shared expenses & settle-up — P2 · M3
- AC1. Split a payment with people (equal, shares or exact amounts). Your share is spending and the others' shares are receivables. Settle-up suggestions and a history are provided.

## Currencies & net worth

<a id="f-fx-01"></a>
### F-FX-01 · Multi-currency accounts & per-currency totals — P0 · M1
- AC1. Accounts in any ISO currency or custom commodity. Totals are grouped per currency, never summed across currencies without a rate (D-016).
- AC2. Cross-currency transfers per F-CAP-03.AC3. The implied rates are stored for later use by F-FX-02.

<a id="f-fx-02"></a>
### F-FX-02 · Exchange-rate table — P1 · M3
- AC1. Manual rates, implied rates from entries, and CSV rate-file import. The lookup order follows financial-rules § Currencies. Stale rates are flagged.

<a id="f-fx-03"></a>
### F-FX-03 · Converted reports & revaluation — P1 · M3
- AC1. Reports in a chosen display currency: flows convert per posting at entry-date rates and stocks at the valuation-date rate. Currency revaluation is shown separately and unconvertible items are visibly excluded.

<a id="f-nw-01"></a>
### F-NW-01 · Net worth & history — P1 · M3
- AC1. Assets minus liabilities over time (monthly points), per book and consolidated, with Explain down to accounts and the revaluation line.

## Books

<a id="f-book-01"></a>
### F-BOOK-01 · Multiple books — P1 · M4
- AC1. Create personal or business books, each with its own base currency, accounts, categories and fiscal year. The switcher appears at ≥ 2 books.

<a id="f-book-02"></a>
### F-BOOK-02 · Cross-book owner transfers — P1 · M4
- AC1. Owner contribution and owner pay / return-of-capital flows create linked entry pairs exactly as in [Example 4](financial-rules.md#ex4). Editing or deleting one side updates both atomically.

<a id="f-book-03"></a>
### F-BOOK-03 · Consolidated view — P1 · M4
- AC1. The "All books" view eliminates linked pairs so totals are never doubled, and converts book currencies via F-FX-03. It is read-only.

<a id="f-book-04"></a>
### F-BOOK-04 · Fiscal year & year-end summary — P2 · M4
- AC1. Fiscal-year reports per book with a year-end summary export (CSV and PDF) for an accountant.

## Import / export

<a id="f-io-01"></a>
### F-IO-01 · Export CSV / JSONL — P0 · M1
- AC1. Export all or a filtered set to CSV (posting-level and simple) and JSONL per data-formats.md, saved via SAF or shared. Show a warning that the export is unencrypted.
- AC2. Round-trip: the JSONL export re-imported into an empty DB (test utility) reproduces identical balances.

<a id="f-io-02"></a>
### F-IO-02 · Recovery CLI — P0 · M1
- AC1. `node recovery-cli.mjs decrypt|export|verify <backup>` works on Linux, macOS and Windows with Node LTS and no network. Its output matches the in-app manifest.
- AC2. The documentation path using stock `age`, `unzip` and `sqlite3` is verified (G-REC-05).

<a id="f-io-05"></a>
### F-IO-05 · Duplicate detection — P1 · M4
- AC1. Imports flag likely duplicates (same account, amount and date ± 3 days, similar payee) for review. They are never dropped silently.

<a id="f-io-03"></a>
### F-IO-03 · CSV import with mapping & review — P1 · M4
- AC1. Column mapping with saved profiles (date format, decimal separator, sign convention) and a review screen of drafts before posting. Errors are reported per row.

<a id="f-io-04"></a>
### F-IO-04 · OFX / QIF import — P2 · M4
- AC1. OFX 1.x/2.x and QIF parsed into drafts through the F-IO-03 review flow.

## Assets & investments

<a id="f-ast-01"></a>
### F-AST-01 · Assets with valuations — P2 · M5
- AC1. Property, vehicle and gold (commodity XAU-g) accounts with a dated valuation history. A revaluation affects net worth and is never income.

<a id="f-ast-02"></a>
### F-AST-02 · Investment holdings — P2 · M5
- AC1. Buy and sell units with prices and fees, average-cost basis, realized gains (income) vs unrealized (revaluation), and dividends as income.

<a id="f-ast-03"></a>
### F-AST-03 · Investment performance (XIRR) — P3 · M5
- AC1. Money-weighted return per holding and portfolio, labelled an estimate.

## Security

<a id="f-sec-03"></a>
### F-SEC-03 · Encryption at rest & key hierarchy — P0 · M1
- AC1. The DEK is generated at first launch, wrapped by the Keystore key and (after kit setup) by the Recovery Key, per security-and-recovery.md § Encryption.
- AC2. Biometric enrolment changes and screen-lock changes do **not** make data unreadable (device test).
- AC3. Simulated Keystore loss leads to Recovery Key unlock and re-wrap, with no data loss (G-REC-06).

<a id="f-sec-05"></a>
### F-SEC-05 · Recovery Kit — P0 · M1
- AC1. Generate the key (format per security-and-recovery.md), show it once, and offer Print/Save PDF (with a privacy warning). The user confirms by re-typing 2 random groups.
- AC2. Show the key (after device auth), rotate it (re-wrap plus immediate new backup), and a yearly kit check that compares locally.
- AC3. Input normalization: case, spaces, missing hyphens, I/L→1, O→0. The checksum catches single-character typos and transpositions.

<a id="f-sec-01"></a>
### F-SEC-01 · App lock — P0 · M1
- AC1. The method matrix in security-and-recovery.md § App lock is implemented per API level and device state (incl. API 28–29). It is off by default and offered after 3 entries.
- AC2. Locks on cold start and after the background timeout (default 1 min). Drafts survive locking (F-CAP-12).

<a id="f-sec-02"></a>
### F-SEC-02 · App PIN fallback — P0 · M1
- AC1. A 6–12 digit PIN verified via the Keystore HMAC, with escalating delays and no wipe. "Forgot PIN" recovers via device credential or the Recovery Key.

<a id="f-sec-04"></a>
### F-SEC-04 · Privacy screen & screenshot control — P0 · M1
- AC1. Content is hidden in Recents by default. `FLAG_SECURE` is always set on lock and kit screens, and app-wide when the user opts in. Copied sensitive values are flagged sensitive.

<a id="f-sec-06"></a>
### F-SEC-06 · Privacy statement screen — P0 · M1
- AC1. About → Privacy states, in all launch languages, the data inventory in plain words, "no internet permission", and how to verify it, with links to the source and formats.

<a id="f-sec-07"></a>
### F-SEC-07 · Optional additional passphrase — P2 · M5
- AC1. The user may add a passphrase (strength meter, scrypt) as a second recovery path. The generated key remains valid.

## Backup & restore

<a id="f-bak-07"></a>
### F-BAK-07 · Pre-migration & pre-restore snapshots — P0 · M1
- AC1. Encrypted local snapshots before every migration and restore, kept per data-model.md and security-and-recovery.md. Restore from a snapshot is available in recovery screens.

<a id="f-bak-01"></a>
### F-BAK-01 · Backup destination & back up now — P0 · M1
- AC1. The setup flow chooses a folder via SAF (suggests Google Drive's provider when present, warns for on-phone folders), requires the Recovery Kit first, then runs and verifies the first backup.
- AC2. Back up now runs the pipeline in security-and-recovery.md § Backup job and produces a file per data-formats.md that `age -d` can decrypt.
- AC3. Each step failure is recorded with step and code, and earlier generations stay intact (G-REC-02).

<a id="f-bak-02"></a>
### F-BAK-02 · Scheduled backups & retention — P0 · M1
- AC1. A daily WorkManager job with no network constraint, plus an opportunistic background trigger. Runs survive reboot (R-06).
- AC2. Retention keeps 7 daily, 4 weekly and 12 monthly backups, never deletes the newest verified file, and never deletes files the app didn't create.

<a id="f-bak-03"></a>
### F-BAK-03 · Restore drill — P0 · M1
- AC1. The drill reads from the destination, decrypts, checks hashes, runs the health check and compares balances, then records `verify` ok or failed with the step. At most daily.

<a id="f-bak-04"></a>
### F-BAK-04 · Backup status — P0 · M1
- AC1. Three separate facts (completed, verified, fresh-device restore) with dates, and staleness states with the exact thresholds and copy in
  security-and-recovery.md § How backup status is shown. Each state is announced in words.

<a id="f-bak-05"></a>
### F-BAK-05 · Restore — P0 · M1
- AC1. Pick file → key (checksum validated) → staging (hashes, health check, staged migration) → comparison (with a newer-data warning) → pre-restore snapshot → atomic swap → undo for 30 days.
- AC2. Works on a fresh install from a Google-Drive-provider folder (G-REC-01). A wrong key, corrupt file or truncated file changes nothing (G-REC-03).
- AC3. A backup with a newer `format_version` is refused with "Update the app".

<a id="f-bak-06"></a>
### F-BAK-06 · System backup convenience & key-less restore — P1 · M1
- AC1. `dataExtractionRules` include only `ledger.db` and the recovery-wrapped key envelope (cloud with `disableIfNoEncryptionCapabilities`). Everything else is excluded.
- AC2. After a system restore without the Keystore key, the app asks for the Recovery Key and then offers a comparison with the newest file backup. It never claims "backed up" from this path.

## Localization & accessibility

<a id="f-l10n-01"></a>
### F-L10N-01 · i18n framework & launch locales — P0 · M1
- AC1. Catalogs for en, bn, hi, es, fr, de, pt with 100% key coverage (CI check, G-L10N-01). ICU plurals are correct per locale (tests for 0/1/2/5/many).
- AC2. The pseudo-locales `en-XA` and `ar-XB` are available in debug builds. Machine-drafted strings are marked for review.

<a id="f-l10n-02"></a>
### F-L10N-02 · Locale-aware amount entry & formatting — P0 · M1
- AC1. The keypad accepts the locale decimal separator and native digits. Display uses locale grouping (incl. lakh/crore) and currency placement, with optional native digits (G-L10N-04 matrix).

<a id="f-l10n-03"></a>
### F-L10N-03 · RTL readiness — P1 · M1
- AC1. All R1 screens render correctly mirrored under `ar-XB`, with no left/right styles (lint).

<a id="f-l10n-05"></a>
### F-L10N-05 · Per-app language — P1 · M1
- AC1. An in-app language choice, integrated with Android 13+ per-app language settings, that persists independently of the system.

<a id="f-l10n-04"></a>
### F-L10N-04 · Additional languages — P2 · M6
- AC1. The process for adding languages is proven with at least one RTL language (Arabic or Urdu) plus further major languages (e.g. id, tr, ru, zh, ja, it), each passing G-L10N.

<a id="f-a11y-01"></a>
### F-A11Y-01 · Screen-reader complete journeys — P0 · M1
- AC1. J1, J2, J3 (R1 part), J8 and J10, plus backup setup, can be completed with TalkBack alone: logical focus order, all controls named, amounts spoken correctly (G-A11Y-01).

<a id="f-a11y-02"></a>
### F-A11Y-02 · Large text — P0 · M1
- AC1. At 200% font scale, R1 screens have no clipped or overlapping text and amounts remain complete (G-A11Y-02).

<a id="f-a11y-03"></a>
### F-A11Y-03 · Contrast, motion & non-colour cues — P0 · M1
- AC1. Contrast thresholds in both themes, reduced motion respected, and no information carried by colour alone (G-A11Y-04…06).

<a id="f-a11y-04"></a>
### F-A11Y-04 · High-contrast theme — P2 · M3
- AC1. An optional theme with ≥ 7:1 text contrast.

## Research backlog

<a id="f-sync-01"></a>
### F-SYNC-01 · Multi-device sync (research only) — P3 · backlog
**Outcome to explore:** use on a phone and a tablet without an app server (e.g. via a shared SAF folder and conflict-free entry logs).
No implementation without a decision entry. It must preserve D-002, the invariants, and the no-silent-merge principle.
