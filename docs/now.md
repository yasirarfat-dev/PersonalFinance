# Now: current checkpoint

> The interruption-safe handoff. Keep it under ~60 lines. See the [resume procedure](../CLAUDE.md#continue)
> and the [implementation log](implementation_log/).

**Updated** 2026-11-27 · **Milestone** M0 Foundation · **Phase** M0-T5 ready

## Active task

**M0-T5 · [R-01](research.md#r-01) SQLCipher on device**, then [F-PLAT-05](features.md#f-plat-05) encrypted storage.
Start with the spike on the Android emulator. Its result determines the storage adapter for the migration and repository work.

## State of the code

- [F-PLAT-04](evidence/F-PLAT-04/2026-11-27/) provides pure ledger builders, validation, edit revisions and calculators in
  `packages/ledger/src`. Repositories will write entry, posting, revision and cache changes in one transaction.
- [F-PLAT-03](evidence/F-PLAT-03/2026-11-26/) provides exact amount arithmetic and tested locale formatting.
- The Expo shell has Home · Activity · (+) · Plan · More. The transaction sheet is a preview. Apply the
  [owner's UI and experience rules](memory/ui-and-experience.md) to future screens.
- [Public GitHub repository](https://github.com/yasirarfat-dev/PersonalFinance) is the `origin` remote. RQ-015 still applies
  to session checkpoints before compaction.

## Last verified result

- `CI=1 EXPO_NO_TELEMETRY=1 tools/scripts/ci.sh check` → exit 0. All 73 Vitest tests, 93 UI tests, 3 mobile tests and docs checks passed.
  [Output](evidence/F-PLAT-04/2026-11-27/ci-check.txt).
- The existing x86_64 release shell passed its [Maestro smoke flow](evidence/F-PLAT-01/2026-11-27/) on `emulator-5554` (API 37).
- Both existing split APKs match the permission allowlist with zero INTERNET. [F-PLAT-02 evidence](evidence/F-PLAT-02/2026-11-26/).

## Open verification

- F-PLAT-02 awaits hosted CI verification. Both split APKs exceed the 35 MB G-PERF-06 target (arm64-v8a 40.44 MB, x86_64 41.44 MB).
- R-04 remains open for the reference API 29 profile, date and plural formatting, and FTS5 tokenization.
- Core ports receive contract tests in their owning features. Appearance and full accessibility checks are later work.

## Exact next action

Re-run the last verified command. Read the R-01 protocol, F-PLAT-05 AC1–AC5 and the encrypted storage sections of
[data model](data-model.md) and [security and recovery](security-and-recovery.md). On the Android emulator, use a disposable
SQLCipher probe DB to check `PRAGMA cipher_version`, the file header, WAL, FTS5 and `sqlcipher_export`. Record results and
measure representative insert and report queries before choosing the adapter and starting migration `0001`.
