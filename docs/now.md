# Now: current checkpoint

> The interruption-safe handoff. Keep it under ~60 lines. See the [resume procedure](../CLAUDE.md#continue)
> and the [implementation log](implementation_log/).

**Updated** 2026-11-27 · **Milestone** M0 Foundation · **Phase** M0-T6 ready

## Active task

**M0-T6 · [F-PLAT-06](features.md#f-plat-06) testkit fixtures, golden cases and performance harness.**

## State of the code

- [F-PLAT-05](evidence/F-PLAT-05/2026-11-27/) implements SQLCipher storage, migration `0001`, a checksummed migration runner and atomic
  ledger writes. R-01 confirmed SQLCipher via expo-sqlite on the API 37 emulator. The repository contract also runs on `node:sqlite`.
- The storage startup takes a database key and snapshot callback. Normal app startup will get the Keystore-backed key in F-SEC-03.
  F-BAK-07 supplies encrypted snapshots and recovery UI. Capture is still a preview.
- F-PLAT-04 provides the ledger domain. F-PLAT-06 can reuse its [golden fixtures](../packages/testkit/golden/) and the shared storage contract.
- Apply the [owner's UI and experience rules](memory/ui-and-experience.md) to future screens. RQ-015 still applies to session checkpoints.

## Last verified result

- `CI=1 EXPO_NO_TELEMETRY=1 tools/scripts/ci.sh check` → exit 0. 81 Vitest tests, 93 UI tests, 3 mobile tests, and the docs check passed.
  [Output](evidence/F-PLAT-05/2026-11-27/ci-check.txt).
- SQLCipher storage startup and the shared repository contract passed on `emulator-5554` (API 37). A Node writer process killed mid-write
  left no partial state. [Evidence](evidence/F-PLAT-05/2026-11-27/).
- The regenerated x86_64 release APK passed permissions and the [Maestro emulator smoke](evidence/F-PLAT-05/2026-11-27/release-smoke.txt).
- The first hosted Android CI run and both release permission checks passed. [Evidence](evidence/F-PLAT-02/2026-11-27/).

## Open verification

- The latest x86_64 APK (41.45 MB) and previous arm64-v8a split APK (40.44 MB) exceed the 35 MB G-PERF-06 target.
- The 100k-entry R-01 timings are a debug SQL baseline. Release-equivalent timings on the reference profile are still open.
- R-04 remains open for the reference API 29 profile, date and plural formatting, and FTS5 tokenization. R-11 has an initial safe-integer result.

## Exact next action

Re-run the last verified command. Read F-PLAT-06 AC1–AC3 and the verification fixture and performance sections. Implement the
seeded `heavy-10y` fixture through the ledger and storage APIs, cover the remaining financial examples in CI, then run the `perf`
build and harness on the Android emulator to record the first comparable 100k-entry baseline.
