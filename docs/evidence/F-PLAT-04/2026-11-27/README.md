# Ledger domain verification

The ledger runs as a pure package. The app-shell release was verified separately on the Android emulator. [Implementation log](../../../implementation_log/2026-11-27.md) · [Emulator evidence](../../F-PLAT-01/2026-11-27/)

| Acceptance criterion | Evidence |
|---|---|
| AC1 | Builders cover expenses, income, transfers with optional fees and trading accounts, splits, refunds, adjustments, opening balances and book links. Book links return two entries for an atomic write. Invalid input cases are traced. |
| AC2 | 100 fixed seeds generate 10,000 cases each across all builder shapes. Independent BigInt sums check each currency, with targeted checks for invalid inputs, exact intermediate overflow, refund caps, soft deletion and reconciled edits. |
| AC3 | Golden fixtures for Examples 1–6 and 9 check balances and category, period and per-currency totals. The exchange example also checks conversion and revaluation with the existing money helpers. |
| AC4 | The quality gate runs dependency-cruiser. The ledger imports only the money package in production. |

[Full quality gate](ci-check.txt) · [Acceptance test trace](trace.txt)
