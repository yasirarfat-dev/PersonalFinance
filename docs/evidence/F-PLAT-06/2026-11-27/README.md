# F-PLAT-06 · Fixtures, golden examples and emulator performance

## Acceptance evidence

| AC | Result |
|---|---|
| AC1 | The seeded Node generator persisted 100,000 entries and 200,480 postings over 120 months, with 12 balance accounts, 45 categories and three currencies. The run that fed the perf build took 47.2 seconds. The full snapshot audit found zero imbalances and zero cache differences. [Snapshot audit](node-fixture-audit.txt) |
| AC2 | All eleven worked examples are in `packages/testkit/golden/` and the quality gate runs their tests. Examples 10 and 11 exercise exact forecast arithmetic and the displayed daily and weekly values. [Trace](trace.txt) |
| AC3 | The offline perf APK built, passed its permission audit and seeded SQLCipher on the Android emulator. All ten cold-process runs reported their samples through Logcat. [Device output and raw samples](emulator-perf.txt) |

## Emulator results

`Medium_Phone_API_37.0` (`emulator-5554`), API 37, x86_64, six virtual CPUs, roughly 4 GB guest RAM, 1080×2400,
Expo SDK 58, Hermes release bundle and SQLCipher. The APK installed as `app.personal.finance.perf`.
The first launch imported the fixture, sealed it with SQLCipher, and checked dimensions, foreign keys, FTS and integrity.
The ten measured launches kept the database and started a new app process each time. OS caches were left in their normal state.
Each launch ran one storage startup sample and three samples of each workload, appending three synthetic expense writes.

| Storage workload | Samples | p50 | p90 | Max |
|---|---:|---:|---:|---:|
| SQLCipher open, migration check and first balance read | 10 | 304.72 ms | 449.03 ms | 451.09 ms |
| Build and commit an expense | 30 | 84.14 ms | 114.64 ms | 146.90 ms |
| Keyset page of 50 Activity records | 30 | 5.88 ms | 11.45 ms | 13.79 ms |
| Cached 12-month category rows | 30 | 24.12 ms | 30.66 ms | 41.73 ms |
| Ranked FTS query for `market`, first 50 results | 30 | 147.53 ms | 230.47 ms | 263.73 ms |

The 41,445,560-byte x86_64 release APK measured alongside the perf run was the [F-PLAT-05 shell build](../../F-PLAT-05/2026-11-27/).
The 35 MB target remains open. The baseline is provisional because the emulator differs from the
[reference profile](../../../verification.md#reference-profile). Data-backed UI, scroll frame/PSS and recovery timings remain open.

## Reproduce

`tools/scripts/perf.sh emulator-5554` builds and installs the perf APK. The second argument can point to an already built perf APK.
`PF_RELEASE_APK` optionally adds the size of a separate release APK for the same ABI.
`node packages/testkit/scripts/build-heavy-fixture.mjs /path/to/new.db` builds the host fixture separately.
The audited and bundled fixture files had the same SHA-256, `d9c5d41fd9b24c2151d91becdaf3af13a1284fa30e975cda769e7b84547c16df`.

## Phone installation

The standard arm64 release APK passed the permission audit and bundle checks, then installed as an in-place update on the
Samsung Galaxy A07 (API 37). Android reported the main activity in the foreground after launch. The APK measured 40,443,441 bytes.
[Install output](phone-release.txt)
