# Now: current checkpoint

> The interruption-safe handoff. Keep it under ~60 lines. See the [resume procedure](../CLAUDE.md#continue)
> and the [implementation log](implementation_log/).

**Updated** 2026-11-27 · **Milestone** M0 Foundation · **Phase** M0-T7 ready

## Active task

**M0-T7 · [R-02](research.md#r-02) age encryption on Hermes versus native.**

## State of the code

- [F-PLAT-06](evidence/F-PLAT-06/2026-11-27/) adds the seeded `heavy-10y` fixture, eleven golden examples and an isolated offline
  perf APK. The measured Node fixture build persisted 100,000 entries in 47.2 seconds. The emulator completed ten cold-process runs.
- `node packages/testkit/scripts/build-heavy-fixture.mjs /path/to/new.db` builds the deterministic fixture for subsequent spikes.
  The storage repository populates revisions, search, and caches. [Fixture and perf commands](verification.md#fixtures-packagestestkit)
- [F-PLAT-05](evidence/F-PLAT-05/2026-11-27/) implements SQLCipher, schema migration and atomic writes. F-SEC-03 supplies the
  production Keystore-backed key, and F-BAK-07 supplies encrypted migration snapshots and recovery UI.
- Apply the [owner's UI and experience rules](memory/ui-and-experience.md) to future screens. RQ-015 still applies to session checkpoints.

## Last verified result

- `CI=1 EXPO_NO_TELEMETRY=1 tools/scripts/ci.sh check` → exit 0. 86 Vitest tests, 93 UI tests, 3 mobile tests and the docs check passed.
  [Output](evidence/F-PLAT-06/2026-11-27/ci-check.txt).
- `tools/scripts/perf.sh emulator-5554` recorded p90 expense commit 114.64 ms, 12-month category rows 30.66 ms and FTS 230.47 ms
  on the 100k fixture. [Raw samples](evidence/F-PLAT-06/2026-11-27/emulator-perf.txt)
- The standard arm64 release passed the permission check, installed as an in-place update on the connected phone and launched.
  [Phone verification](evidence/F-PLAT-06/2026-11-27/phone-release.txt)

## Open verification

- The arm64 APK (40.44 MB) and prior x86_64 APK (41.45 MB) exceed the 35 MB G-PERF-06 target.
- The emulator storage baseline is provisional. Data-backed UI, scrolling, recovery and performance on the reference profile remain open.
- R-04 still needs the API 29 locale matrix, date and plural formatting, and FTS5 tokenization. R-11 has an initial safe-integer result.

## Exact next action

Re-run the last verified command. Read [R-02](research.md#r-02), [the backup format](data-formats.md) and the key and backup sections
of [security-and-recovery.md](security-and-recovery.md). Use the Android emulator to measure a streaming age prototype and its memory use,
then verify CLI interoperability in both directions and record the implementation decision and evidence.
