# Decisions, assumptions and open questions

> Owns: the ADR log (D-NNN), working assumptions (A-NN) and questions that need the owner (Q-NN). The process is in
> [conventions.md § Decision records](conventions.md#decision-records-adrs). Entries are never deleted, only superseded.
> Format: **Context** → **Decision** → **Alternatives** → **Consequences**. Status is `accepted` unless stated otherwise.

## Decisions

### D-001 · Licence: GPL-3.0-or-later (owner, 2026-11-18)
- **Context:** a finance app asks for trust that should outlive the project, and forks should stay inspectable.
- **Decision:** GPL-3.0-or-later for all code. Docs are under the same licence unless marked otherwise. Contributors sign off under the DCO.
- **Alternatives:** Apache-2.0 / MIT (allow closed rebrands).
- **Consequences:** every dependency must be GPL-compatible (licence audit, G-PRIV-03). F-Droid friendly.

### D-002 · Release builds declare no `INTERNET` permission (owner, 2026-11-18)
- **Context:** "trust is observable". A missing permission is verifiable by anyone, unlike a privacy policy.
- **Decision:** the release manifest has no `INTERNET` (removed by a release-only config plugin, checked by G-PRIV-01). There is no account and no app backend.
- **Alternatives:** an opt-in network permission for FX rates and the Drive API.
- **Consequences:** FX rates are manual, implied or imported files. Backups reach the cloud only through a document provider (SAF). Any future network feature
  needs a new ADR and owner approval (Q-06) and must be opt-in.

### D-003 · Languages: launch with en, bn, hi, es, fr, de, pt; architecture for all major languages (owner, 2026-11-18)
- **Context:** the owner wants all major languages eventually, starting with English, Bengali, Hindi, Spanish and "a few major European languages".
- **Decision:** 7 launch locales (fr, de, pt assumed, A-01). ICU catalogs, locale digits and grouping, RTL readiness from day one.
- **Consequences:** G-L10N gates. A native-review process is needed (Q-03). More languages come via F-L10N-04.

### D-004 · Device-agnostic verification (owner, 2026-11-18)
- **Decision:** use whichever device is connected (the owner's phone or an emulator). Gates are judged against the AVD reference profile, and evidence records the actual device.
- **Consequences:** verification.md § Reference profile. No device model is named in the docs.

### D-005 · Expo dev builds with CNG, React Native New Architecture, TypeScript
- **Context:** we need native modules (SQLCipher, Keystore, WorkManager) while keeping upgrades mechanical. The owner already uses Expo 58 elsewhere.
- **Decision:** the latest stable Expo SDK, dev builds (not Expo Go), `android/` generated and not committed, all native configuration in config plugins.
- **Alternatives:** bare React Native CLI (more manual native upkeep).
- **Consequences:** an Expo SDK upgrade is a planned task with a gate run.

### D-006 · Modular monorepo with a pure domain and hexagonal layering
- **Decision:** pnpm workspace. `money` → `ledger` → `core` are pure TS. `db`/`backup` are adapters. `apps/mobile` is the composition root. Rules are enforced by dependency-cruiser.
- **Alternatives:** a single app package with folders (boundaries erode over the years).
- **Consequences:** the domain is testable in Node and reusable by the recovery CLI and future clients. Some extra build configuration.

### D-007 · Double-entry ledger with a single-entry UX; categories are accounts; trading accounts for currency exchange
- **Context:** transfers, card repayments, refunds and multi-currency entries must never double-count. A rule enforced by structure beats a rule enforced by remembering.
- **Decision:** every entry is ≥ 2 postings summing to zero **per currency** (I2). Cross-currency entries use hidden per-currency trading accounts
  (GnuCash-style) rather than per-posting book values.
- **Alternatives:** a single-entry "transactions with a type" model (double counting prevented only by convention); per-posting `book_value` with
  Σ = 0 in base currency (needs a rate at write time, which R1 doesn't have).
- **Consequences:** spending is structurally the sum of expense postings. FX revaluation is derivable. Users never see the jargon. This refines the planning-time
  idea of storing `book_value`.

### D-008 · Integer minor units, decimal-string rates, half-even per-posting rounding
- **Decision:** financial-rules.md § Money, Rounding (R1–R3).
- **Consequences:** a lint ban on float money operations. Totals always equal the sum of visible parts.

### D-009 · SQLite with SQLCipher via expo-sqlite (op-sqlite as fallback)
- **Decision:** expo-sqlite with `useSQLCipher: true`. Switch to op-sqlite only if R-01 fails its performance or feature criteria (requires a new D-entry).
- **Consequences:** a startup `cipher_version` assertion (because `PRAGMA key` silently no-ops without SQLCipher). `node:sqlite` is used in tests.
- **Validation:** R-01 confirmed SQLCipher, WAL, FTS5 and snapshot export on the Android emulator. [Evidence](evidence/F-PLAT-05/2026-11-27/)

### D-010 · Key hierarchy: a random DEK wrapped by a non-auth-bound Keystore key and by a generated Recovery Key
- **Context:** auth-bound Keystore keys are invalidated by lock-screen or biometric changes, and Keystore keys don't move to new devices.
- **Decision:** security-and-recovery.md § Encryption. The Recovery Key is also stored Keystore-wrapped on the device so scheduled backups need no prompt.
  The backup passphrase is the canonical Recovery Key string, so stock `age` works.
- **Alternatives:**
  - An auth-bound DEK (data loss on settings changes).
  - age X25519 recipients (the device wouldn't need the secret, but stock-tool recovery would need a long `AGE-SECRET-KEY` and a lost key couldn't be shown again).
- **Consequences:** a compromised *unlocked* device could reveal the Recovery Key, which is accepted because it already reveals the data. Rotation is supported.

### D-011 · Default backup: portable age-encrypted files written via SAF to a user-chosen folder
- **Decision and rationale:** security-and-recovery.md § Backup options compared. This works without INTERNET or Play Services, is observable, keeps multiple generations,
  and is readable without the app.
- **Consequences:** pf-native SAF and WorkManager work (R-03, R-06). Setup suggests the Google Drive provider.

### D-012 · Android Auto Backup and device transfer as an unobservable convenience only
- **Decision:** include only `ledger.db` (SQLCipher) and the recovery-wrapped key envelope. Cloud backup requires client-side encryption. It is never presented as "backed up".
- **Consequences:** a key-less restore flow (F-BAK-06). Behaviour above 25 MB is accepted (R-07).

### D-013 · Direct Google Drive API deferred
- **Decision:** not before an opt-in network ADR (Q-06). It would be a `BackupDestination` adapter using AuthorizationClient and `drive.appdata` (a non-sensitive scope).

### D-014 · Three distinct backup facts: completed, verified, fresh-device restore
- **Decision:** security-and-recovery.md § How backup status is shown, with thresholds held in `core`.

### D-015 · Restore replaces (no merge), with staging, comparison, a pre-restore snapshot and 30-day undo
- **Consequences:** merging is backlog research (F-SYNC-01).

### D-016 · R1 shows per-currency totals without conversion
- **Context:** without online rates, R1 can't convert honestly.
- **Consequences:** converted reports and net worth arrive in M3 (F-FX-03, F-NW-01).

### D-017 · Business books are cash-basis owner tracking
- **Decision:** no invoicing, payroll, inventory, tax filing or accrual accounting. Owner contribution and pay flows per financial-rules [Example 4](financial-rules.md#ex4). Export goes to an accountant.

### D-018 · App lock is opt-in after first value, with an app PIN fallback via Keystore HMAC
- **Decision:** security-and-recovery.md § App lock. A failed PIN never wipes data.

### D-019 · No telemetry; local diagnostics only
- **Decision:** no analytics, crash reporting, remote config or ads. A redacted local log is shared only by the user.

### D-020 · The recovery CLI ships with R1
- **Context:** "readable without this app" must be demonstrated, not only documented.
- **Consequences:** F-IO-02 is P0. The `packages/backup` code runs in Node.

### D-021 · Hand-written SQL migrations and repositories; no ORM
- **Decision:** data-model.md § Migrations. Revisit only through a new D-entry if repository boilerplate becomes a measurable problem.

### D-022 · Background scheduling via an in-repo WorkManager module
- **Context:** `expo-background-task` requires network connectivity (research.md R-06), and local or SAF backups must not.
- **Decision:** pf-native exposes WorkManager with our own constraints.

### D-023 · Documentation structure: lowercase files, one home per fact, ownership map in CLAUDE.md
- **Context:** the owner specified lowercase names (`docs/now.md`). Sibling projects use uppercase. The owner's names win.

### D-024 · No OTA code updates
- **Decision:** `expo-updates` is excluded. The code users installed is the code that runs. Updates come only through the store or F-Droid.

### D-025 · Application ID `app.personal.finance` (owner, 2026-11-18)
- **Decision:** the Android `applicationId` and Play package name is `app.personal.finance` (debug: `app.personal.finance.debug`). It is permanent once published.
- **Consequences:** used in F-PLAT-01, manifest.json (`app.id`) and the store listings. The display name is still open (Q-01).

### D-026 · Test runners: Vitest for pure packages and tools, jest-expo for React Native code
- **Context:** pure TS packages benefit from fast native-ESM testing. RN components need the jest-expo preset.
- **Consequences:** two runners behind one `pnpm test`. Revisit if either becomes unnecessary.

### D-027 · Project lint rules as in-repo selectors instead of the react-native-a11y and react plugins (2026-11-26)
- **Context:** tech-stack.md planned `eslint-plugin-react-native-a11y`, but its latest release declares ESLint `≤ 8` only, and
  `eslint-plugin-react` stops at ESLint 9. We use ESLint 10 (latest stable).
- **Decision:** ESLint 10 + typescript-eslint (`strictTypeChecked`, `stylisticTypeChecked`) + `eslint-plugin-react-hooks` + Prettier compat.
  The project rules (no float money ops, no `Date` in the domain, no literal UI text, logical start/end, no raw colours, every pressable has a
  role) are `no-restricted-syntax` selectors in `eslint.config.mjs`, scoped per layer. Each rule is proven by a deliberate violation
  ([evidence](evidence/F-PLAT-01/2026-11-26/eslint-deliberate-violation.txt)).
- **Alternatives:** pin ESLint 8 or 9 for the plugins (older tooling for 10+ years of maintenance); write a custom plugin now (more code than needed).
- **Consequences:** a11y coverage is by selector plus RNTL role queries and the G-A11Y manual gates. Revisit when a maintained RN a11y plugin supports ESLint 10.

### D-028 · TypeScript 6.0.3, not 7.x (answers R-14, 2026-11-26)
- **Context:** npm `latest` is TypeScript 7.0.2 (native compiler). typescript-eslint 8.74.0 declares `typescript >=4.8.4 <6.1.0`, and the Expo SDK 58
  template pins `~6.0.3`.
- **Decision:** pin **6.0.3** everywhere (root and `apps/mobile`). Re-check at each Expo SDK upgrade and when typescript-eslint adds 7.x support.
- **Consequences:** `tsc -b`, type-aware lint and depcruise all run ([research.md R-14](research.md#r-14)).

### D-029 · Icon set: lucide-react-native through a semantic registry (2026-11-26)
- **Context:** design-system.md asks for one tree-shaken vector icon set. Icons are a new runtime dependency category.
- **Decision:** `lucide-react-native` (ISC licence, renders via react-native-svg, no network or telemetry), imported per icon only inside
  `packages/ui/src/components/icon.tsx`. Features use semantic names (`<Icon name="backup" />`), and directional icons mirror in RTL.
- **Alternatives:** `@expo/vector-icons` (font-based, ships whole glyph fonts); custom SVG sprites (maintenance).
- **Consequences:** swapping the set later touches one file.

### D-030 · compileSdk 37, targetSdk 36 (2026-11-26)
- **Context:** F-PLAT-01.AC3 asked for target and compile SDK 36. The first release build failed: Expo SDK 58 modules require compileSdk ≥ 37 (PF-25).
- **Decision:** `compileSdkVersion 37`, `buildToolsVersion 37.0.0` (both installed machine-wide), `targetSdkVersion 36` (the Play requirement, PF-20).
- **Alternatives:** an older Expo SDK (against the version policy); overriding AAR metadata checks (hides real incompatibilities).
- **Consequences:** no runtime behaviour change. Moving targetSdk to 37 is a separate task with its own behaviour-change review.

### D-031 · Five-slot tab bar from R1, with Plan present early (owner, 2026-11-26)
- **Context:** product.md hid Plan until M2 (four slots, "no tab is ever empty"). Seeing the build, the owner asked for five bottom
  buttons with the raised + in the centre and a tab between + and More, because four slots look unbalanced.
- **Decision:** Home · Activity · (+) · Plan · More from R1. Until M2, Plan shows a preview marked "Coming soon".
- **Alternatives:** Accounts as the fifth tab in R1 (it would have to move or change when Plan arrives, breaking muscle memory).
- **Consequences:** the navigation is final from the first release. The Plan screen must not show invented numbers before M2.

### D-032 · Visual identity: X-style monochrome, dark by default (owner, 2026-11-26)
- **Status:** superseded by D-033.
- **Context:** the first provisional palette (warm paper and ledger green) didn't match the owner's taste. The owner then asked for "Twitter dark and light,
  following the same accent and style", and, on seeing a blue accent, for no blue ("blue is like this AI slop colour") and "elegant dark".
- **Decision:** X's monochrome system. **Dark ("Lights out") is the default**: `#000000` background, `#16181C` and `#202327` raised
  surfaces, `#E7E9EA` ink, inverted-ink pill buttons and an inverted + button. Light is the exact inverse (white, `#0F1419` ink).
  There is no brand hue: green, red and yellow only carry meaning. Borderless cards with 16 px corners, pill buttons, heavier headings, and a plain tab bar where
  the selected tab is ink with a heavier stroke and a bold label.
  Where X's greys or reds fall below the contrast gate they are lightened or darkened in the same hue until they pass (contrast.test.ts, G-A11Y-04).
- **Supersedes in design-system.md:** "Character" (notebook look), "Dark surfaces are dark grey (not pure black)", radius 20 → 16, and
  "follows the system theme" (now: dark by default; F-PLAT-10 adds an Appearance setting with dark, light and follow-system options).
- **Alternatives:** X's blue accent `#1D9BF0` (rejected by the owner; it is also only 3:1 on white); the "Dim" blue-grey dark.
- **Consequences:** pure black can smear on some OLED panels when scrolling. This is accepted for the look and is re-checked in the G-PERF-03 scroll tests. We
  imitate the visual language only, never X's name, logo or assets.

### D-033 · iOS-inspired interface, dark by default (2026-11-26)

- **Context** The owner asked for the UI to feel like an enterprise-grade iPhone app.
- **Decision** Use the surface, type, and spacing rules in [design-system.md](design-system.md). Keep the dark default and neutral palette.
  Apply large titles, inset groups, quieter secondary text and a native transaction sheet across the Android shell.
- **Consequences** Future screens inherit the shared components. F-PLAT-07 owns the full component inventory and visual accessibility
  review. F-PLAT-10 owns the appearance setting.
- **Status** Accepted.

### D-034 · Publish PersonalFinance on GitHub (2026-11-27)

- **Context** The owner asked to commit the work and publish it in a public GitHub repository named PersonalFinance.
- **Decision** Publish under the authenticated owner account, using `main` and GitHub Actions. [Repository](https://github.com/yasirarfat-dev/PersonalFinance)
- **Consequences** The existing security policy's private reporting link is enabled. The first push triggers hosted CI. [Reporting policy](../SECURITY.md)
- **Status** Accepted.

### D-035 · Isolate the Android performance build (2026-11-27)

- **Context** The benchmark seeds and resets a disposable 100,000-entry database on the connected Android device.
- **Decision** Use the release toolchain and manifest policy with a separate `app.personal.finance.perf` application ID and a generated entry
  point and fixture. The harness resets only the perf package before each trial.
- **Consequences** The two packages can be installed together. The benchmark entry and database are generated only for perf builds.
- **Status** Accepted.

## Assumptions (confirm or replace)

| ID | Assumption | Impact if wrong |
|---|---|---|
| A-01 | "A few major European languages" = **French, German, Portuguese** (with es already listed) | Catalog set and G-L10N scope |
| A-02 | Working display name "PersonalFinance" (repo name, backup file prefix `PersonalFinance-backup-`) until Q-01 is answered | Strings and file prefix (change before R1; the backup prefix is cosmetic, readers match by manifest) |
| A-03 | `minSdk` = the Expo SDK default (expected API 24). Target SDK 36; compile SDK 37 (D-030) | API-level matrices in security-and-recovery.md |
| A-04 | Machine-drafted translations may ship labelled "beta translation" until native review | G-L10N-03 |
| A-05 | Fiscal year defaults to January; business books in `bn-BD` suggest July | Reports for business books |
| A-06 | The app stays offline-only through R5; online features are reconsidered in M6 | Scope of FX and Drive features |
| A-07 | Heavy-use volume model: 100k entries over 10 years | Perf gates and fixtures |
| A-08 | The home currency defaults from the device region and is confirmable on first save | First-run flow |
| A-09 | Resolved by D-034 | F-PLAT-02, SECURITY.md reporting channel |
| A-10 | Commodity precision capped at 8 decimals (ETH-like 18-decimal tokens are stored at 8) | Crypto users needing more precision |

## Open questions for the owner

| ID | Question | Needed by | Default if unanswered |
|---|---|---|---|
| Q-01 | What is the app's **display name** (store and launcher)? The application ID is already fixed (D-025) | Before R1 store listing | "PersonalFinance" |
| Q-02 | Confirm the European launch languages (A-01) | Before M1 catalog work starts | fr, de, pt |
| Q-03 | Who reviews translations natively (community via Weblate, paid reviewers, personal network)? | Before R1 | Ship unreviewed locales as "beta translation" |
| Q-04 | Adopt the Contributor Covenant code of conduct? Which moderation contact (GitHub-only is fine)? | Before adopting a code of conduct | Queue item RQ-007 open |
| Q-05 | Distribute on both F-Droid and Google Play? | M6 | Both |
| Q-06 | Ever allow opt-in network features (FX rate fetch, Drive API)? | M6 | No |
| Q-07 | Should the Appearance setting (F-PLAT-10) default to "follow system" instead of dark, and should a dim (blue-grey) dark variant be offered? | M1 (F-PLAT-10) | Dark by default, with light and follow-system selectable (D-033) |
