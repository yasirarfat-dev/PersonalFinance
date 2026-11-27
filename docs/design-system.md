# Design system (foundations)

> Owns: visual and interaction foundations — tokens, type, colour, spacing, amount display, the keypad, the component inventory,
> motion, dark mode, RTL, and the low-end rendering budget. Screen structure and copy tone are in [product.md](product.md), and
> accessibility rules for code in [conventions.md](conventions.md#accessibility-in-code). The concrete token values are set and reviewed in
> F-PLAT-07 (M1). This file fixes the *rules* those values must satisfy.

## Character

Apply the [owner's UI and app experience rules](memory/ui-and-experience.md) to every feature and flow.

The iOS-inspired interface (D-033) uses large system titles, rounded inset groups, hairline dividers and high-contrast pill buttons.
**Dark is the default.** A near-black canvas frames graphite surfaces and soft white ink. Light mode uses a pale canvas with white surfaces.
Green signals healthy status, amber asks for attention and red marks destructive actions or failures. Amounts get priority through type and alignment.

## Tokens (implemented in `packages/ui/src/tokens`)

The neutral palette and semantic colours are checked by the contrast unit test (`packages/ui/src/tokens/contrast.test.ts`).
F-PLAT-07 adds the 12 category hues (the one place colour is plentiful,
always with icon and name). The debug-only gallery is at More → Developer → Design system.

| Group | Rule |
|---|---|
| **Colour roles** | `bg`, `surface`, `surface-raised`, `surface-muted`, `text`, `text-muted`, `primary` (ink accent), `primary-fill`/`on-primary` (pill buttons), `accent`/`on-accent` (the raised +), `positive`, `negative-strong` (destructive/failed only), `warning`, `info`, `border`, `border-strong`, `focus`, plus `*-soft` tints. Each role has light and dark values. |
| **Contrast** | Text on its surface ≥ 4.5:1 (body) / 3:1 (≥ 24 sp or bold ≥ 18.5 sp); meaningful non-text ≥ 3:1; focus ring ≥ 3:1 against both adjacent colours. Checked by a token unit test, not by eye. |
| **Spending colour** | Spending amounts use `text` (neutral). Spending is normal, not an error. Income may use `positive` **together with** a "+" sign. `negative-strong` is never used for ordinary spending. |
| **Category colours** | 12 categorical hues validated for distinguishability in light and dark and for common colour-vision deficiencies. Categories always also have an icon and a name. |
| **Type scale** | System font (Roboto / Noto with Bengali and Devanagari fallbacks shipped by Android). 7 steps from `caption` to `display`. Use `display` for full-screen titles and `headline` for compact headers. Line height ≥ 1.4 for scripts with tall stacks (bn, hi). **Tabular numerals** (`fontVariant: ['tabular-nums']`) for all amounts. |
| **Spacing** | Use the 4 dp base scale and a 20 dp screen gutter. |
| **Targets** | Minimum 48×48 dp. Keypad keys ≥ 64 dp tall on phones. |
| **Radius and elevation** | Radii 8 / 12 / 20 / 28 and full pills. Grouped rows use inset separators. Layer surfaces by tone to avoid shadow cost. |
| **Motion** | Durations 100–200 ms for custom motion, standard easing, transform/opacity only. Use native sheet transitions for modal tasks and immediate press feedback. **Reduced motion** uses crossfades or skips custom animation. |

Compact tab labels scale up to 150% to keep the five controls aligned. Screen labels and content use the system font scale.

## Amount display rules

- Use the `<Amount value currency kind?>` component everywhere.
- **Sign and words:**
  - Expenses are shown without a sign in spending contexts, and with "−" in account-ledger contexts.
  - Income shows "+".
  - Liabilities read "You owe ৳7,300" rather than a negative number.
  - The screen-reader form is always explicit ("minus 1,250 taka").
- **Currency placement and grouping** follow the locale (lakh grouping, such as `১,২৫,০০০.০০৳` in bn-BD). Digits are native or Latin per user setting.
- **Large values never truncate silently:** the font steps down once, then the value wraps. Charts may abbreviate (`1.2L`, `3.4M`), but their accessible
  value is the full figure.
- **Estimates** use the `≈` prefix plus `text-muted` styling plus the spoken word "estimate". Converted amounts show a rate badge.
- **Alignment:** amounts are end-aligned in lists. Columns use tabular figures, so decimals line up.

## Amount keypad (the most-used component)

- A custom in-app keypad (not the system keyboard), which gives instant open, locale decimal separator, native digits and no IME learning.
- Layout: 3×4 digits with the decimal key per locale (`.` or `,`, hidden for 0-decimal currencies). Backspace (long-press clears). It has optional `+ − =`
  for quick arithmetic (`120+45`), with the result previewed.
- The maximum number of decimals is enforced per currency (financial-rules R3).
- **Accessibility:** each key has a label. The running value is announced politely, and a "Delete" action is available.
- Haptics are subtle on key press, respect system settings, and are never required to understand anything.

## Component inventory (built in F-PLAT-07, extended per feature)

`Screen`, `Header` (incl. book switcher slot), `TabBar`, `FAB/+`, `Button` (primary/secondary/tertiary/destructive), `IconButton`,
`Chip` (account/date/category selectors), `ListRow` (transaction row, account row), `SectionHeader` (day group with day total),
`Amount`, `Estimate`, `AmountKeypad`, `CategoryGrid`, `Sheet` (bottom sheet, with an accessible close), `Dialog`, `Banner`/`StatusCard`
(backup status), `EmptyState`, `TextField`, `Select`, `DateField`, `Toggle`, `ProgressBar` (budget/goal, with a numeric label),
`Toast` (with Undo), `ExplainSheet` (facts vs assumptions list), `Chart` primitives (M3).

Each component ships with: a stories/sample screen, a light, dark and 200%-font snapshot, an accessibility test, and an RTL check.

## Dark mode and themes

Dark is the default (D-033). F-PLAT-10 adds Appearance → dark · light · follow system (Q-07).
An optional high-contrast theme is planned at P2 (F-A11Y-04).

## RTL

All layout uses logical properties. Directional icons (back, chevrons, progress) are mirrored, while numbers and charts' time axes follow
locale conventions. Verified with the `ar-XB` pseudo-locale (G-L10N-02).

## Low-end rendering budget

- Target 60 fps on mid-range devices, and no jank in scrolling or typing on the reference low-end profile ([verification.md](verification.md#reference-profile)).
- Avoid blur, large shadows, nested transparent layers and per-row images. Icons come from one vector icon set (tree-shaken) or SVG sprites.
- Lists keep rows ≤ 3 levels deep, use fixed heights where possible, and do no work in render.
