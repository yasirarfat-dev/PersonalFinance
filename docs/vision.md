# Vision

> Owns: why this product exists, who it is for, the principles every decision is tested against, and how we
> know it is working. Journeys and screens live in [product.md](product.md); rules for money live in
> [financial-rules.md](financial-rules.md).

## Mission

**A private financial memory you can trust for decades.**

People keep money records for years: through jobs, unemployment, marriages, businesses and new phones.
Most finance apps ask for an account, a server and your trust. This app works without any of those. It answers everyday questions
in plain language, keeps every number explainable, and makes sure your records outlive your phone and
this project.

## The five questions

Every screen helps answer one of these. If a feature answers none of them, it needs a strong reason to exist.

| # | Question | Answered by (first release in brackets) |
|---|---|---|
| 1 | **What do I have?** | Balances per account and currency; later net worth (R1, NW in M3) |
| 2 | **Where did it go?** | Spending by category and period, with every total traceable to entries (R1) |
| 3 | **What do I owe?** | Card balances and loans in R1; debts, IOUs and receivables in M3 |
| 4 | **What can I safely spend before my next income?** | Safe-to-spend and runway, clearly labelled as estimates (M2) |
| 5 | **If I lose my phone today, can I get my records back?** | Backup status that separates "backed up" from "proven restorable" (R1) |

## Who it serves (the same person at different stages of life)

| Stage | Core need | Simplest starting point | Complexity they grow into |
|---|---|---|---|
| **No current income** | How long will my money last? | Record cash and wallet spending | Runway, essential vs flexible spending |
| **Irregular income** (gig, daily wage, seasonal) | Stretch money to the next payment | Quick capture, one wallet | Safe-to-spend until the next expected income |
| **Salaried household** | Reserve rent and bills before payday | Accounts + monthly view | Recurring bills, budgets, reserves, shared expenses |
| **Freelancer** | Owed money, often in another currency | Income + receivables | Multi-currency accounts, exchange rates, converted reports |
| **Owner of several small businesses** | Keep each venture separate, still see "me" | One personal book | Separate business books, owner transfers, consolidated view |

Persona journeys are in [product.md § Journeys](product.md#journeys).

## Principles

1. **Value before setup.** The first cash expense is saved within seconds of first launch. Setup is offered
   *after* the user has received value, never as a gate.
2. **Forgiving by default.** Every entry can be corrected, undone and traced through its history. Gaps in
   record-keeping are normal and get repaired without shame (catch-up flow).
3. **Every important number is explainable.** Any balance, total or forecast opens into the entries,
   rates and assumptions behind it. Recorded facts and estimates are visibly different.
4. **Trust is observable, not claimed.** The release app has no internet permission, which anyone can verify.
   The backup format is documented and readable with standard tools. The code is GPL-licensed.
5. **Recovery is a feature.** The app helps users prove they can restore, not just that a file was written.
6. **Progressive disclosure, one coherent app.** Beginners and experts use the same screens. Advanced
   capability appears when the user creates it (a second currency, a second book), not as a "pro mode".
7. **Built for the real world.** It runs well on low-end Android, works offline, and supports screen readers and large text,
   local digits, number grouping and languages, plus cash and mobile wallets. Its wording stays calm and never judges.
8. **Correctness over cleverness.** A personal finance app that is wrong once loses trust permanently. The ledger
   rules ([financial-rules.md](financial-rules.md)) are enforced in code and proven by tests.

## Non-negotiables

These change only through an explicit owner decision recorded in [decisions.md](decisions.md):

- Works fully offline, with **no user account** and **no app-operated backend** (D-002).
- **No analytics, ads, tracking or third-party crash reporting** (D-019).
- **No remote code updates (OTA)**: the code the user installed is the code that runs (D-024).
- **Open formats and open source.** Backups and exports are documented ([data-formats.md](data-formats.md)) and
  readable without this app. The code is GPL-3.0-or-later (D-001).
- **The user controls every copy of their data.** Nothing leaves the device except through a destination the
  user chose ([security-and-recovery.md § Data inventory](security-and-recovery.md#data-inventory)).
- **No backdoor and no key escrow.** If the device and the Recovery Key are both lost, the project cannot
  recover the data, and we say so plainly.

## What it will never be

- A bank aggregator. There is no bank login or screen scraping, and nothing that reads SMS without the user's action.
- Accounting software. Business books do cash-basis owner tracking only; scope is in [product.md § Scope](product.md#scope-boundaries).
- An investment adviser, a credit product or a lender.
- A social or gamified app: no streaks that punish, no leaderboards, no shame.

## How we know it is working

There is no telemetry, so success is measured through moderated usability sessions, voluntary feedback, issue
reports and release-gate evidence ([verification.md](verification.md)).

| Outcome | Measure | Target |
|---|---|---|
| Value before setup | Median time from first launch to first saved cash expense (moderated test, new users) | ≤ 10 s |
| Recovery is real | New-device restore completed unaided with the Recovery Kit (moderated test) | ≥ 9 of 10 participants |
| Correctness | Ledger invariant violations in release-gate suites and field reports | 0 |
| Accessibility | Core journeys completed with TalkBack and at 200% font | 100% of R1 journeys |
| Longevity | A backup from every released format version decrypts and reads with the documented stock tools | 100% (G-MIG-02, G-REC-05) |
| Inclusiveness | Launch locales with native-speaker review recorded | 7 of 7 before marked "stable" |
