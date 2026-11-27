# Conventions

> Owns: coding, testing, i18n, accessibility-in-code, git, PR and ADR conventions. Architecture rules (layers, ports) are in
> [architecture.md](architecture.md), and the agent workflow is in [CLAUDE.md](../CLAUDE.md).

## Code

- **TypeScript strict** with `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` and `noImplicitOverride`. No `any`. Use `unknown` plus
  narrowing at boundaries. Every `as` cast needs a comment explaining why it is safe.
- **Naming:**
  - Files and folders are `kebab-case`. React components use `PascalCase` exports in `kebab-case.tsx` files.
  - Hooks are `useThing`. Use cases are verbs (`recordTransfer`). Queries are `get…`/`list…`/`explain…`.
  - Types and interfaces are `PascalCase` without an `I` prefix. Constants are `SCREAMING_SNAKE` only for true compile-time constants.
- **Module public API:** each package and each feature exposes `index.ts`, and nothing else is imported from outside (enforced by dependency-cruiser).
- **Errors:** the domain and core return `Result<T, E>` (`ok`/`err` helpers in `packages/ledger`). They throw only for programmer errors.
  Error codes are `SCREAMING_SNAKE` strings and map 1:1 to i18n keys `errors.<CODE>`.
- **Money:**
  - Never use `number` arithmetic on amounts outside `packages/money`. Use the `Money` helpers.
  - Never use `parseFloat`, `toFixed` or `Math.round` on money.
  - Lint bans these in `money`, `ledger`, `core`, `db`, `backup` and `apps/mobile/src/features`. In `money` it also checks
    arithmetic operand types and requires BigInt.
- **Dates:**
  - Calendar dates use the `LocalDate` type (a branded `'YYYY-MM-DD'` string), never `Date`.
  - Instants are Unix ms numbers. `Date` is allowed only in `Clock` adapters and formatting.
- **Pure domain:** no I/O, randomness or clock in `ledger`/`money`. Pass them in through parameters or ports.
- **Comments** explain *why*. A non-obvious rule cites its source, e.g. `// financial-rules.md I2`.
- **No dead code or commented-out code.** Feature flags are the way to ship incomplete work.
- **Styling:** use tokens from `packages/ui` only, with no raw colours, sizes or font sizes. Use logical `start`/`end`, never `left`/`right`.
  Styles are created with `const useStyles = makeStyles((t) => ({ … }))` from `@pf/ui` (cached per theme, never per render).

## Folder layout inside a feature

```
src/features/capture/
  index.ts              public API (screens + hooks other features may use)
  screens/            add-entry-screen.tsx
  components/         amount-keypad.tsx, category-grid.tsx
  hooks/              use-entry-draft.ts
  capture.test.tsx    behaviour tests (RTL), naming per F-ID
```

## Tests

- **Location:** colocated `*.test.ts(x)`. Property tests are `*.prop.test.ts`. Golden fixtures live in `packages/testkit/golden/<example>.json`.
- **Traceability:** a test that proves an acceptance criterion carries the ID in its name:
  `it('F-CAP-03.AC2 transfer with fee posts fee as expense', …)`. `pnpm trace F-CAP-03` lists them
  (tools/scripts), which is how features.md evidence is assembled.
- **Every bug fix starts with a failing test.**
- **Tests must not depend on the network, wall-clock time or locale.** Inject `Clock` and `Locale`.
- **Determinism:** fast-check seeds are printed on failure. A failure seed is added as a regression example.
- **Accessibility in component tests:** query by role and label (`getByRole('button', { name: … })`), never by test ID when a role exists.
- **RN component tests** use @testing-library/react-native 14, where `render` and `fireEvent` are async (`await render(…)`). App screens render
  through `apps/mobile/src/testing/render-with-providers.tsx`, which pins the language to `en`.

<a id="i18n"></a>
## i18n

- **Every user-visible string goes through i18n.** Lint forbids string literals in JSX text and in `accessibilityLabel`.
- **Keys** use `namespace:feature.screen.element[.state]`, for example `capture:add.save`, `backup:status.amber.title`. Keys are stable, and
  a changed meaning means a new key.
- **Messages are complete sentences** in ICU MessageFormat with named placeholders and plural/select rules:
  `"{count, plural, one {# transaction} other {# transactions}}"`. Never concatenate or reorder fragments in code.
- **Amounts, dates and numbers are formatted by the i18n/money formatters** and inserted as placeholders. Never insert a raw number.
- English (`en`) is the source. Other catalogs mark machine-drafted strings with `"_review": "machine"` metadata until a native speaker
  reviews them (G-L10N-03).
- Allow **≥ 40% text expansion**, and test with the `en-XA` pseudo-locale.

## Accessibility in code

- **Every interactive element:**
  - has `accessibilityRole`, a translated `accessibilityLabel` (and `accessibilityHint` when the result isn't obvious), and state
    (`accessibilityState`) where relevant;
  - has a hit area of at least 48×48 dp, using `hitSlop` only when the visual size can't grow.
- **Amounts:**
  - Render with the `<Amount>` component, which supplies the spoken form ("minus 1,250 taka 50 poisha").
  - Never render a bare `-` for negatives in accessible text.
- **Estimates:** use the `<Estimate>` wrapper (≈ plus the spoken word "estimate").
- **Dynamic type:** no fixed heights on text containers, and `allowFontScaling` stays on. Use `numberOfLines` only together with an accessible full value.
- **Custom gestures** must have an accessible alternative action (`accessibilityActions`).
- **Announcements:** use `AccessibilityInfo.announceForAccessibility` for results such as Saved, Undo and backup completion, sparingly.
- **Motion:** honour `useReducedMotion()` and keep animations ≤ 200 ms using transform/opacity.

## Git

- **Trunk-based.** `main` is always releasable. Short-lived branches are named `<type>/<F-ID>-<slug>` (e.g. `feat/F-CAP-03-transfer-fee`).
- **Conventional Commits** with scope = package or feature: `feat(capture): F-CAP-03 add fee to transfers`, `fix(db): …`, `docs: …`,
  `chore(deps): …`. The body says *why*, and references feature, gate or decision IDs.
- **DCO:** contributors sign off (`git commit -s`). Agents commit **only when the owner asks** (see CLAUDE.md), with the attribution trailer
  the session provides.
- **Never** force-push `main`, rewrite published history, or delete remote branches you didn't create.
- `docs/` changes ship in the same PR as the code they describe.

## Pull request checklist

These are copied into `.github/pull_request_template.md` by F-PLAT-02:

- [ ] Feature/gate IDs referenced; `docs/features.md` states updated (impl ≠ verify; evidence linked for verified)
- [ ] Tests added or updated; ACs traced in test names
- [ ] `pnpm check` green (typecheck, lint, depcruise, tests, i18n coverage, licence audit)
- [ ] User-visible strings in catalogs; pseudo-locale checked for new screens
- [ ] Accessibility: roles, labels, 48 dp, 200% font checked on new screens
- [ ] Schema change → migration plus fixture for G-MIG; backup format change → `format_version` bump plus reader for old versions
- [ ] No new permission (or decision entry plus G-PRIV allowlist update)
- [ ] New dependency → licence and maintenance noted (tech-stack.md policy)
- [ ] `docs/now.md` and the implementation log updated

## Decision records (ADRs)

- Consequential choices go in [decisions.md](decisions.md) as `D-NNN`: Context, Decision, Alternatives, Consequences, Status
  (`accepted` | `superseded by D-xxx`). Never delete an entry; supersede it.
- **When is a decision required?** When the change:
  - affects data formats, the schema meaning, permissions, privacy or security, or a non-negotiable in vision.md;
  - adds a runtime dependency category; or
  - reverses an earlier decision.
- Assumptions (`A-NN`) and open owner questions (`Q-NN`) live in the same file. When an owner answers, the Q becomes a D and the A is
  confirmed or replaced.

## Documentation

- **One fact, one home.** Link instead of copying, and use the ownership map in CLAUDE.md.
- IDs are stable and never reused: `F-AREA-NN`, `D-NNN`, `A-NN`, `Q-NN`, `R-NN`, `G-AREA-NN`, `RQ-NNN`, `M0-T1`.
- Dates are absolute (`2026-11-18`), never "yesterday".
