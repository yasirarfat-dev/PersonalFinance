# F-PLAT-05 · SQLCipher and repository verification

Android emulator `emulator-5554` · `Medium_Phone_API_37.0` · API 37 · x86_64 · Hermes debug build
`app.personal.finance.debug` · expo-sqlite 58.0.18 · SQLCipher 4.17.0 community · SQLite 3.53.3.

## R-01 SQLCipher spike

The [probe](r01-probe.ts) uses a disposable key and app-private database. Its SQL seeds 100,000 synthetic entries from 2017 through
2026 with 12 balance-account IDs, category IDs, BDT/USD/JPY, refund links, transfers and split postings. This is sized like `heavy-10y`.
The realistic reusable fixture generator belongs to F-PLAT-06. The load produced 205,263 postings with zero unbalanced entries.
WAL had a non-empty sidecar. The database header differed from `SQLite format 3`, the wrong key failed, and FTS5 matched 2,157 rows
including the saves. [Raw probe log](r01-logcat.txt)

| Operation | Median | p90 |
|---|---:|---:|
| Transactional expense insert with postings, revision, FTS and a monthly cache update | 21.3 ms | 27.0 ms |
| Activity keyset page of 50 | 6.9 ms | 9.0 ms |
| 12-month category report from the cache | 26.3 ms | 42.6 ms |
| 12-month category report from postings | 64.1 ms | 72.4 ms |
| Ranked FTS query, first 50 matches | 12.2 ms | 13.6 ms |

Thirty samples per operation. The bulk fixture load took 3.70 s. `sqlcipher_export` took 526 ms and produced a 24,653,824-byte
plaintext snapshot with 100,030 entries, 205,323 postings, all 2,157 FTS matches and `integrity_check=ok`. It reset `user_version`
from the source sentinel value of `7` to `0`. Both files were deleted afterward. These measurements are debug SQL timings on the
emulator. G-PERF-02 and G-PERF-04 require the release-equivalent build and reference profile. R-09 will measure snapshot consistency
while writes are in flight.

## Acceptance criteria

| AC | Evidence |
|---|---|
| AC1 | Node schema checks and the emulator storage startup created migration `0001`, including STRICT tables, indexes, checks and FTS5. |
| AC2 | The emulator startup rejected a plaintext database and wrong key. The production adapter checked `cipher_version` and the file header before exposing the driver. |
| AC3 | The shared contract deliberately failed a cache write after the entry, postings, search and revision writes. A separate Node test killed the writer after its first monthly-cache update and verified the recovered database. |
| AC4 | Node verified a snapshot failure preserves the old schema, all pending steps roll back together, checksums detect changes, and concurrent upgrades take one snapshot. Node and Android confirmed a newer schema remains readable with writes disabled. |
| AC5 | The same repository contract passed on Node and on the emulator, including concurrent edits and refunds, revision history, paired book links, full-text search and cache reconciliation. |

The app's storage startup takes a database key and snapshot callback. F-SEC-03 supplies the Keystore-backed key to normal app startup.
F-BAK-07 supplies the encrypted snapshot implementation and recovery screen. Current checks use isolated fixtures. No fixture DB
remained in the debug app after the run.

The freshly built x86_64 release APK installed on the same emulator and passed the tab and capture-preview smoke. The APK had no
INTERNET permission and was 41,445,560 bytes, above G-PERF-06's 35 MB target. [Release permission check](release-permissions.txt)
[Release shell smoke](release-smoke.txt)

## Reproduce

Run `pnpm exec vitest run packages/db/src packages/testkit/src` for the Node checks. For Android, use the development build and Metro
procedure in [AGENTS.md](../../../../AGENTS.md). In a temporary local `__DEV__` startup branch, call
`runLedgerStorageCheck()` from `apps/mobile/src/composition/testing/ledger-storage-check.ts` and log its returned results. The probe
above can run the same way by temporarily copying it under `src/composition` and calling `runProbe()`. Restart the debug app with
`adb -s emulator-5554 shell am start -W -n app.personal.finance.debug/app.personal.finance.MainActivity` after force-stopping it.
Collect `ReactNativeJS` Logcat output and remove the temporary startup change. [Emulator contract output](emulator-contract.txt)
