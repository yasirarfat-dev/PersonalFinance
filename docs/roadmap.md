# Roadmap

> Owns: dependency-ordered milestones, the M0 task list, the scope and gates of the first trustworthy release (R1), and the path to the
> full product. Feature details are in [features.md](features.md), and gate definitions in [verification.md](verification.md). A milestone only
> depends on earlier milestones.

## Overview

```
M0 Foundation ──▶ M1 Trustworthy ledger ══▶ R1 (v1.0.0)
                        │
                        ├──▶ M2 Plan the month ══▶ R2 (v1.1)
                        │         │
                        │         └──▶ M3 Whole picture ══▶ R3 (v1.2)
                        │                   │
                        │                   └──▶ M4 Books & import ══▶ R4 (v1.3)
                        │                             │
                        │                             └──▶ M5 Assets & investments ══▶ R5 (v1.4)
                        └──────────────────────────────────────▶ M6 Distribution & reach (starts after R1; F-Droid/Play can ship R1)
```

Each release passes **G-QA-01, G-QA-02, G-FIN, G-PRIV, G-REC, G-MIG** at minimum, plus **G-PERF/G-A11Y/G-L10N** on the screens it touches.

## M0 · Foundation (no user-facing features)

**Goal:** prove the risky platform assumptions and build the correct core before any screen depends on it.

| Task | Feature / research | Depends on | Done when |
|---|---|---|---|
| **M0-T1** | F-PLAT-01 workspace & app scaffold (incl. R-12 release-only INTERNET removal, R-14 TypeScript version) | — | F-PLAT-01 AC1–AC7 verified |
| M0-T2 | F-PLAT-02 CI & quality automation | T1 | AC1–AC4; a deliberate failure in each step is caught |
| M0-T3 | F-PLAT-03 money package | T1 | AC1–AC5, including the number matrix on Hermes. Broader locale and platform coverage stays in R-04 |
| M0-T4 | F-PLAT-04 ledger domain core | T3 | AC1–AC4; G-FIN-01, G-FIN-02 (ledger-level examples) green |
| M0-T5 | R-01 SQLCipher via expo-sqlite spike → F-PLAT-05 DB, repositories, migrations | T1, T4 | R-01 answered; F-PLAT-05 AC1–AC5 |
| M0-T6 | F-PLAT-06 testkit (fixtures, golden, perf harness) | T4, T5 | AC1–AC3; first `heavy-10y` timings recorded (baseline, not a gate) |
| M0-T7 | R-02 age on Hermes vs native (throughput, memory) | T1 | Decision recorded (D-entry); prototype encrypts `heavy-10y` within G-PERF-05 |
| M0-T8 | R-03 + R-06 SAF persisted folder + WorkManager without network → F-PLAT-09 AC1, AC2 | T1 | Background write to a Drive-provider folder survives reboot |
| M0-T9 | R-05, R-07, R-08, R-16 Keystore, Auto Backup, biometric and privacy-API behaviour → F-PLAT-09 AC3, AC4 | T8 | Findings in research.md; matrix confirmed on ≥ 2 API levels |
| M0-T10 | R-04 Hermes Intl across the 7 locales; R-09 snapshot method; R-11 int64 round-trip; R-14 TypeScript version | T3, T5 | Findings in research.md; fallbacks decided |

**Exit:** all M0 tasks verified, R-01…R-09, R-11, R-12, R-14 and R-16 answered, and G-QA-01 green. The perf baseline is recorded.

## M1 · Trustworthy ledger → **R1 (v1.0.0), the first release someone can trust with real money records**

**R1 promise:** capture everything quickly, see what you have and where it went, correct anything, and never lose your records.

**Scope (all P0 plus the cheap P1s that make daily use pleasant):**
- **Capture:** F-CAP-01, F-CAP-02, F-CAP-03, F-CAP-04, F-CAP-05, F-CAP-06, F-CAP-12; P1: F-CAP-07, F-CAP-11, F-CAP-13
- **Accounts and categories:** F-ACC-01, F-ACC-02, F-ACC-04, F-CAT-01, F-FX-01
- **See:** F-RPT-01, F-RPT-02, F-RPT-03, F-RPT-04
- **Protect:** F-SEC-01…06, F-BAK-01…05, F-BAK-07; P1: F-BAK-06
- **Open formats:** F-IO-01, F-IO-02
- **Foundations:** F-PLAT-07, F-PLAT-08, F-PLAT-10; P1: F-PLAT-12
- **Reach:** F-L10N-01, F-L10N-02; P1: F-L10N-03, F-L10N-05; F-A11Y-01…03

**Suggested order inside M1** (each step is usable on its own):
1. F-PLAT-07 → F-PLAT-10 → F-L10N-01/02 (shell, tokens, language)
2. F-ACC-01, F-CAT-01, F-FX-01 → F-CAP-02 → F-CAP-01 → F-CAP-12 (first real entries)
3. F-RPT-01 → F-CAP-06 → F-CAP-03 → F-CAP-04 → F-CAP-05 → F-ACC-02/04 (full capture and correction)
4. F-RPT-04 → F-RPT-02 → F-RPT-03 (answers on Home)
5. F-SEC-03 → F-SEC-05 → F-BAK-07 → F-BAK-01 → F-BAK-02 → F-BAK-03 → F-BAK-04 → F-BAK-05 → F-IO-02 (recovery)
6. F-SEC-01/02/04/06, F-IO-01, F-PLAT-08, F-BAK-06, then the P1 extras
7. Release hardening: all gates, then G-FIELD-01

**R1 release gates:** G-QA-01, G-QA-02, G-FIN-01…05, G-PERF-01…06, G-A11Y-01…06, G-L10N-01…04, G-PRIV-01…05, G-REC-01…06,
G-MIG-03 (G-MIG-01/02 apply from the second schema/format version onwards), and **G-FIELD-01** (30 days of real use by the owner).

**Explicitly not in R1:**
- Budgets, recurring items, forecasts (M2).
- Converted totals across currencies (M3; R1 shows per-currency totals, D-016).
- Multiple books (M4), imports (M4), attachments (M5).

## M2 · Plan the month → R2

F-REC-01, F-REC-02, F-REC-03, F-BUD-01, F-BUD-02, F-FC-01, F-FC-02, F-ACC-03, F-ACC-05, F-CAT-02, F-CAP-08, F-RPT-06.
The **Plan tab gets its real content** (the tab itself exists from R1, D-031).
- **Prerequisite research:** R-10 (widget/tile under Expo CNG), R-13 (local notifications without FCM).
- **Gates:** the standard set, plus G-A11Y and G-L10N on the Plan screens, and G-PERF-04 for forecast queries.

## M3 · The whole picture → R3

F-DEBT-01, F-DEBT-02, F-DEBT-03, F-GOAL-01, F-FX-02, F-FX-03, F-NW-01, F-RPT-05, F-BUD-03, F-FC-03, F-REC-04, F-A11Y-04.
- **Prerequisite research:** R-15 (charting approach on low-end devices).
- **Gates:** the standard set, plus golden fixtures for revaluation and converted reports (Examples 5, 7, 8 extended).

## M4 · Books and import → R4

F-BOOK-01, F-BOOK-02, F-BOOK-03, F-BOOK-04, F-IO-05, F-IO-03, F-IO-04, F-CAP-14, F-CAP-09.
- **Gates:** the standard set, plus golden Example 4 consolidated, and import fixtures (bank CSV samples, OFX, QIF, SMS text samples) with 0 silent drops.

## M5 · Assets and investments → R5

F-AST-01, F-AST-02, F-AST-03, F-CAP-10, F-RPT-07, F-SEC-07.
- **Gates:** the standard set, plus attachment-size tests for G-PERF-05/06 and backup size warnings.

## M6 · Distribution and reach (runs alongside, starting after R1)

F-PLAT-11 (F-Droid + Play, reproducible builds, Data safety form) and F-L10N-04 (more languages incl. one RTL).
- **Decision point:** opt-in network features (FX rate fetch, Drive API destination). This needs an ADR plus owner approval (Q-06) and would ship as a
  separate opt-in, never weakening D-002 for users who don't opt in.

## Backlog (research)

F-SYNC-01 (multi-device without a server), iOS client (the architecture keeps it possible), desktop recovery viewer (from `tools/recovery-cli`).
