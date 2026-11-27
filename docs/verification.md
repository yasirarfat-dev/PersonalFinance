# Verification

> Owns: the test strategy, fixtures, the reference device profile, **release gates with measurable thresholds**, and what counts as
> evidence. Feature ACs are in [features.md](features.md). Which gates each milestone needs is in [roadmap.md](roadmap.md).

## Test strategy

| Layer | Tool | Scope | Runs |
|---|---|---|---|
| Property | Vitest + fast-check | Ledger invariants, money conversion/rounding, migrations on random data | Every push |
| Unit | Vitest | money, ledger, core use cases (with port fakes), backup format, i18n formatters | Every push |
| Golden | Vitest | Every worked example in financial-rules.md, plus format fixtures for every released `format_version` and `schema_version` | Every push |
| Contract | Vitest (Node adapters) + on-device runner | Each port's contract suite against every adapter | Push (Node) / M0+ device runs per milestone |
| Component | jest-expo + Testing Library | `packages/ui` and feature components: behaviour, a11y roles and labels, states | Every push |
| E2E | Maestro (`apps/mobile/e2e/`) | Journeys J1, J2, J3, J8, J10, backup setup, restore, negative restore cases | Before each milestone exit and release; nightly when CI devices exist |
| Performance | perf variant + `tools/scripts/perf.sh` | G-PERF metrics on the 100k fixture | Milestone exits, releases, SDK upgrades |
| Manual | Checklists in this file | TalkBack, 200% font, pseudo-locales, fresh-device restore on real storage providers | Milestone exits and releases |

**Rules:**
- A bug fix starts with a failing test.
- ACs are traced in test names.
- No test touches the network or depends on wall-clock time or locale.

## Fixtures (`packages/testkit`)

| Fixture | Seed | Shape | Used by |
|---|---|---|---|
| `golden/ex1…ex11` | — | Exactly the worked examples | G-FIN-02 |
| `small` | `small-01` | 300 entries, 6 accounts, 1 currency | Component tests, Maestro smoke |
| `rec-01` | `rec-01` | 5,000 entries, 3 currencies (2 books from M4) | G-REC |
| `heavy-10y` | `heavy-10y` | **100,000 entries over 10 years**, 12 accounts, 45 categories, 3 currencies, refunds, splits, transfers, card cycles | G-PERF, G-FIN-03 |
| `formats/v<N>` | — | A real backup from each released format/schema version | G-MIG-02 |

Run `node packages/testkit/scripts/build-heavy-fixture.mjs /path/to/new.db` to build the synthetic `heavy-10y` SQLite fixture on Node.
The generator uses deterministic IDs, amounts and dates, and the normal ledger writer populates revisions, search and caches.

<a id="reference-profile"></a>
## Reference device profile (D-004)

Devices are dynamic: use whichever is connected (the owner's phone or an emulator). Thresholds are judged against a **reference low-end
profile** defined as an AVD: **API 29 (Android 10), 2 GB RAM, 2 vCPU, 720×1520 display, x86_64 image**. Every evidence record names the device and
Android version actually used.
- When a physical low-end device is available, its result takes precedence over the emulator for G-PERF.
- An emulator-only result is marked *provisional*, and R1 needs at least one physical-device run.
- Compatibility smoke runs on the minimum supported API (A-03) and the newest (API 36/37).

## Release gates

A gate passes only with evidence (see § Evidence). IDs are permanent.

### G-FIN: financial correctness
| ID | Check | Threshold |
|---|---|---|
| G-FIN-01 | Property suite: random entry builders × invariants I1–I8 | 10,000 entries × 100 seeds, **0 violations** |
| G-FIN-02 | Golden worked examples (financial-rules.md) | All pass, exact minor units |
| G-FIN-03 | Cached vs recomputed balances and monthly totals on `heavy-10y`, also after 1,000 random edits/deletes/undos | **0 differences** |
| G-FIN-04 | Rounding table: 0-, 2-, 3- and 8-decimal commodities, half-even ties both directions, R2 sum rule | All pass |
| G-FIN-05 | Health check on restored data equals the source manifest (balances, counts) | Exact match |

<a id="g-perf"></a>
### G-PERF: performance (reference profile, `heavy-10y`, release-equivalent perf build)
| ID | Metric | Threshold |
|---|---|---|
| G-PERF-01 | Cold start to interactive Home (process start → Home data rendered) | p50 ≤ **2.5 s**, p90 ≤ 3.5 s (10 runs) |
| G-PERF-02 | Save an expense (tap Save → committed + UI confirmation) | p90 ≤ **150 ms** |
| G-PERF-03 | Activity scrolling, 10 fast flings through 2 years | FlashList blank area ≤ **1%** of scrolled distance; no frame > 100 ms |
| G-PERF-04 | 12-month category report; full-text search over all entries | ≤ **1 s**; ≤ **500 ms** |
| G-PERF-05 | Full backup (snapshot → age → write → read-back) to a local SAF folder; restore to the swap point | ≤ **60 s**; ≤ **90 s** |
| G-PERF-06 | Release APK size per ABI; memory while scrolling | ≤ **35 MB**; PSS ≤ **250 MB** |

Run `tools/scripts/perf.sh <adb-serial>` to generate the fixture, assemble and install the offline perf APK, provision the encrypted
database, and record ten separate process starts. Pass an existing perf APK as the second argument to repeat the device workload.
Set `PF_RELEASE_APK` to a separately built release APK of the same ABI to include the release size. Re-run `pnpm mobile prebuild` to
regenerate the normal Android project after a perf build.

The foundation harness records SQLCipher startup and balance reads, atomic expense writes, indexed pages, a 12-month cached category
report and ranked FTS. Interactive Home, save confirmation, scrolling and recovery measurements require the features that own those flows.

### G-A11Y: accessibility
| ID | Check | Threshold |
|---|---|---|
| G-A11Y-01 | TalkBack-only completion of J1, J2, J3 (R1 part), J8, J10 and backup setup; Switch Access smoke run of J1 and J8 | 100%, no unnamed control, logical order |
| G-A11Y-02 | 200% font scale (plus Display size largest) on all R1 screens | No clipped or overlapping text; amounts complete |
| G-A11Y-03 | Accessibility Scanner on all R1 screens | 0 touch-target or label errors |
| G-A11Y-04 | Contrast (token test plus spot checks), light and dark | Text ≥ 4.5:1 (large ≥ 3:1), non-text ≥ 3:1 |
| G-A11Y-05 | No colour-only meaning; amounts and estimates spoken correctly in all 7 locales | Checklist 100% |
| G-A11Y-06 | Reduced motion respected | No non-essential animation with the setting on |

### G-L10N: localization
| ID | Check | Threshold |
|---|---|---|
| G-L10N-01 | Catalog key coverage for en, bn, hi, es, fr, de, pt (CI script) | **100%** |
| G-L10N-02 | `en-XA` (+40%) and `ar-XB` (RTL) runs over R1 screens | No truncation, clipping or mirroring defects |
| G-L10N-03 | Native-speaker review recorded per locale | Recorded for each locale marked *stable*. Unreviewed locales ship labelled *beta translation* (Q-03) |
| G-L10N-04 | Number entry and formatting matrix: each locale × {grouping, decimal, native digits, 0/2/3-dp currency} | All pass |

### G-PRIV: privacy and security
| ID | Check | Threshold |
|---|---|---|
| G-PRIV-01 | `aapt2 dump permissions` on the release APK | **No `INTERNET`**; permissions exactly match `permissions.allow` |
| G-PRIV-02 | SQLCipher active: `PRAGMA cipher_version` non-empty; `ledger.db` header ≠ `SQLite format 3` | Both true on device |
| G-PRIV-03 | Dependency audit: no analytics, ads, crash-reporting, Play Services or Firebase in the release dependency graph; licences in the allowlist | 0 findings |
| G-PRIV-04 | Manifest review: only the launcher exported (plus widget/tile from M2), `dataExtractionRules` as designed, no cleartext config | Matches security-and-recovery.md |
| G-PRIV-05 | Logs and diagnostics contain no fixture amounts, notes or names (grep the redaction test over a `heavy-10y` session log) | 0 matches |

### G-REC: recovery
| ID | Check | Threshold |
|---|---|---|
| G-REC-01 | Fresh-device restore procedure ([security-and-recovery.md](security-and-recovery.md#fresh-device-restore-test-procedure-gate-g-rec-01)) via a Google-Drive-provider folder and a local folder | Balances and counts equal the manifest; 10 sampled entries equal |
| G-REC-02 | Interrupted backup (kill at each pipeline step; remove the folder mid-write; storage full) | The previous generation restores fine; `.partial` ignored; failure recorded with step |
| G-REC-03 | Wrong key, corrupted byte, truncated file | Rejected with a clear message; device data byte-identical before and after |
| G-REC-04 | Restore an older backup over newer data | Newer-data warning shown, snapshot taken, undo restores the newer data exactly |
| G-REC-05 | Stock tools path (`age -d`, `unzip`, `sqlite3`) and the recovery CLI on Linux | Counts and balances equal the manifest |
| G-REC-06 | Keystore loss simulation (delete key alias) and an Auto Backup restore (`bmgr`) without the Keystore key | Recovery Key unlock works; no data loss |

### G-MIG: upgrades and formats
| ID | Check | Threshold |
|---|---|---|
| G-MIG-01 | Upgrade from every released schema version with fixtures (incl. `heavy-10y` at that version) | Zero data diff (export compare); health check ok |
| G-MIG-02 | Restore every historical `formats/v<N>` backup | All restore and pass the health check |
| G-MIG-03 | Downgrade protection (newer DB opened by an older app) | Opens read-only with an update message; DB unchanged |

### G-QA: hygiene
| ID | Check | Threshold |
|---|---|---|
| G-QA-01 | `pnpm check` (typecheck, lint with 0 warnings, depcruise, all tests, i18n coverage, licence audit) on a clean clone | Green |
| G-QA-02 | Docs consistency: every `F-`, `D-`, `R-`, `G-` ID referenced is defined; no `verified` without evidence (`tools/scripts/docs-check`) | 0 findings |

### G-FIELD: real use before R1 ships
| ID | Check | Threshold |
|---|---|---|
| G-FIELD-01 | The owner uses a release candidate as their real ledger for **30 days**: daily entries, automatic backups, at least one fresh-device restore | 0 invariant violations, 0 lost entries, backups green ≥ 90% of days |

## Evidence

- **Location:** `docs/evidence/<F-ID or G-ID>/<YYYY-MM-DD>/` holding command output (`*.txt`), Maestro reports, screenshots and perf JSON.
  Large binaries (videos, APKs) are not committed; record their sha256 and where they are kept.
- **Every evidence folder has `README.md`:** what was run (exact commands), commit SHA, app version, device model and Android version, result, and who or which agent ran it.
- **The implementation log** entry for that day links the folder. features.md links the log entry and folder in the Evidence column.
- **Evidence expires** when code it covers changes materially. The next agent touching that area re-runs the check or marks it `regressed`/`unverified`.
