# AGENTS.md: entry point for Codex and other coding agents

**Read [CLAUDE.md](CLAUDE.md) first.** It is the canonical, agent-neutral workflow for this repo (reading order, the "continue" procedure,
handoff checklist, house rules). Everything there applies to you. This file adds only what an agent needs to *work in the code*: the map,
the commands, and the version-specific facts that differ from older training data.

## Start every session

1. `CLAUDE.md` → `docs/now.md` (the exact next action) → the active feature's ACs in `docs/features.md`.
2. Reconcile with the working tree (`git status --short`, newest `docs/implementation_log/*.md`), as in CLAUDE.md § continue.
3. Re-run the "last verified result" command from now.md before trusting it.

## Commands (run from the repo root; Node 26 via fnm, pnpm 10)

| Command | What it does |
|---|---|
| `pnpm install` | Install the workspace (hoisted `node_modules`, see `.npmrc`) |
| `pnpm check` | **The gate (G-QA-01):** typecheck → lint (0 warnings) → prettier → depcruise → all tests → i18n coverage → licence audit |
| `tools/scripts/ci.sh` | GitHub Actions steps reproduced locally. See [tech-stack.md](docs/tech-stack.md#toolchain-on-the-development-machine) |
| `pnpm typecheck` | `tsc -b` over every project reference |
| `pnpm lint` / `pnpm lint:fix` | ESLint flat config with the project rules (money, dates, i18n, RTL, tokens, a11y) |
| `pnpm depcruise` | Architecture boundaries (`.dependency-cruiser.cjs`) |
| `pnpm test:unit` | Vitest: pure packages, adapters, tools (Node) |
| `pnpm test:rn` | jest-expo: `@pf/ui` and `apps/mobile` |
| `pnpm i18n:check` · `pnpm docs:check` · `pnpm trace F-XXX-NN` | Catalog coverage · doc ID integrity · tests that cite a feature's ACs |
| `pnpm mobile start` | Metro for the debug build (dev loop below) |
| `pnpm mobile prebuild` | Regenerate `apps/mobile/android` (CNG; never edit or commit `android/`) |
| `cd apps/mobile/android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64` | Release APK (**one heavy build at a time**) |
| `tools/scripts/release-permissions.sh` | G-PRIV-01: release APK has no INTERNET; permissions match `permissions.allow` |

## Daily dev loop (debug build + Metro, PF-28)

Build the debug APK once per native change, then iterate on JS with fast refresh:
```sh
pnpm mobile prebuild                                         # only after native config/dependency changes
cd apps/mobile/android && ./gradlew assembleDebug -PreactNativeArchitectures=x86_64   # arm64-v8a for a phone
adb install -r app/build/outputs/apk/debug/app-debug.apk     # installs app.personal.finance.debug
adb reverse tcp:8081 tcp:8081 && pnpm mobile start           # then open the app; JS edits hot-reload
```
On the Windows emulator the app's default host `10.0.2.2:8081` can't reach Metro in WSL. Set the bundle location to `localhost:8081` once
(dev menu → Change bundle location). On Android 17 the debug app asks for "nearby devices" (local network, PF-27); allow it. Release builds
have neither. The emulator AVDs live on Windows (`Medium_Phone_API_37.0`, `Pixel10`); start one with
`powershell.exe -NoProfile -Command "Start-Process emulator -ArgumentList '-avd','Medium_Phone_API_37.0'"`.

## Repository map

```
apps/mobile/            Expo SDK 58 app (composition root). app/ = thin expo-router routes; src/features/<f>/{screens,components,hooks,index.ts};
                        src/composition (bootstrap, providers, error boundary); src/platform (Expo/native adapters for core ports)
packages/money          @pf/money    amounts, currencies, rounding (the ONLY place for money arithmetic)
packages/ledger         @pf/ledger   pure double-entry domain, Result, LocalDate, ids
packages/core           @pf/core     use cases + ports (SqlDriver, KeyVault, Clock, …) + ChangeBus
packages/db             @pf/db       SQLite adapter; `@pf/db/node` driver for tests and the CLI
packages/backup         @pf/backup   backup container format
packages/i18n           @pf/i18n     ICU catalogs (locales/<lang>/<namespace>.json), createI18n, resolveLanguage
packages/ui             @pf/ui       tokens + accessible RN components (no business logic)
packages/testkit        @pf/testkit  fakes, fixtures, contract suites (tests/tools only)
modules/pf-native       Expo module (Kotlin): WorkManager, SAF, Keystore, privacy screen (F-PLAT-09)
tools/recovery-cli      pf-recover CLI (F-IO-02) · tools/scripts: check scripts
```

Layer rules (enforced, see architecture.md): `money ← ledger ← core ← {db, backup}`; `ui` may use `money` + `i18n` only; features import other
features via `index.ts` only; routes import only feature `index.ts` / `src/composition/index.ts`; only `src/composition` wires adapters.

## How to add things (follow the existing pattern)

- **A screen:** `src/features/<f>/screens/<name>-screen.tsx` → export from the feature `index.ts` → a one-line route in `app/`
  (`export { XScreen as default } from '../src/features/<f>';`).
- **Text:** add keys to `packages/i18n/locales/en/<ns>.json` (ICU, full sentences), use `useTranslation('<ns>')`. Keys are typed
  (`apps/mobile/src/i18next.d.ts`). A new namespace also goes into `packages/i18n/src/resources.ts`.
- **Styles:** `const useStyles = makeStyles((t) => ({ … }))` from `@pf/ui`. Tokens only (`t.colors.*`, `t.space.*`); logical start/end only.
  Follow the [design system](docs/design-system.md) (D-033) for iOS-inspired large titles, inset groups and layered monochrome surfaces.
- **A UI component:** `packages/ui/src/components/<name>.tsx`, exported from `packages/ui/src/index.ts`, with an RNTL test querying by role.
  Icons: add a semantic name to the registry in `components/icon.tsx`; never import lucide directly in features.
- **A port/adapter:** interface in `packages/core/src/ports/`, adapter in `packages/db|backup` or `apps/mobile/src/platform`, wired in
  `src/composition/bootstrap.ts`, contract suite in `packages/testkit`.
- **A dependency:** check the policy in docs/tech-stack.md, `pnpm expo install` for Expo-managed packages, then pin the exact version.

## Version facts that differ from older training data (verified 2026-11-26)

- **Expo SDK 58 / RN 0.88 / React 19.3.** Edge-to-edge is mandatory (`android.edgeToEdgeEnabled` no longer exists).
- **Expo Modules v2 (Kotlin):** `@ExpoModule("Name") class X : Module()` with `@JS fun …` / `@JS suspend fun …`
  (`io.github.expo.modules.v2.*`), `expoModule { v2 true }` in `build.gradle`. Classes are discovered on the classpath at compile time.
  JS side: `requireOptionalNativeModule<T>('Name')` from `expo`. See `modules/pf-native`.
- **expo-router 58:** use `Tabs` from `expo-router/js-tabs` (the `expo-router` export is deprecated). A custom `tabBar` receives
  `{ state, descriptors, emitter, navigateToTab, insets }` (no `navigation`).
- **@testing-library/react-native 14:** `render`, `fireEvent`, `act`, `renderHook` are **async** (`await render(…)`). Matchers are built in;
  no `extend-expect` import. Uses `test-renderer`, not `react-test-renderer`.
- **TypeScript 6.0.3** (R-14 / D-028): typescript-eslint 8.x supports `<6.1`; TS 7 is not usable yet.
- **ESLint 10** flat config via `defineConfig` from `eslint/config` (`tseslint.config` is deprecated).
- **Jest:** lucide's `.mjs` entry and ESM-only `intl-messageformat`/`@formatjs/*` are handled in the jest configs; reuse them.

## Hard rules (summary; the full list is in CLAUDE.md § House rules)

- Money is integer minor units through `@pf/money`; read `docs/financial-rules.md` before touching money logic.
- Never add INTERNET or any permission, analytics, crash reporting, OTA (`expo-updates`), Play Services or Firebase.
- Schema change ⇒ migration + fixtures. Backup format change ⇒ bump `format_version`, keep old readers.
- No feature is `verified` without evidence in `docs/evidence/<F-ID>/<date>/` and a log entry.
- Commit only when the owner asks; Conventional Commits with feature IDs; never force-push.
- WSL machine: Gradle capped (Xmx3g, 6 workers), one heavy build/test suite at a time; adb talks to the Windows adb server.
