# F-PLAT-03 money package verification

| AC | What was verified |
|---|---|
| AC1 | The 178 bundled code/precision pairs exactly match [SIX ISO 4217 List One](https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml) dated 2026-09-17, source XML SHA-256 `33139b438657d1cee116ba737807ea71d19d6de4b90f799a09c56f0cc6a1b0ff`. Thirteen `N.A.` entries have no precision. Tests cover custom codes and 0–8 decimals. |
| AC2 | All rows of [Example 7](../../../financial-rules.md#ex7) and [Example 8](../../../financial-rules.md#ex8) match the golden fixtures. Tests also cover negative ties and exact intermediates wider than I6. |
| AC3 | Tests cover signed, localized and canonical input, excess decimal places, malformed input and I6 boundaries. |
| AC4 | 10,000 seeded round trips at supported precision and 2,000 seeded posting-order checks pass. Planted division, addition and `Math.round` on amounts were [rejected by lint](lint-negative.txt). |
| AC5 | Node's Intl and Hermes on the Samsung Galaxy A07 with Android 17 (API 37) passed the seven-locale number matrix. It covered grouping, currency placement, localized parsing and digits, and 0-, 2- and 3-decimal amounts. The phone also passed safe-integer formatting, a negative sub-unit amount and a half-even conversion tie. |

`CI=1 EXPO_NO_TELEMETRY=1 tools/scripts/ci.sh check` passed. See the [gate output](ci-check.txt) and
[`pnpm trace F-PLAT-03` output](trace.txt).

The [Hermes probe results](phone-hermes.ndjson) contain 46 passing comparisons. The
[probe source](phone-probe-source.txt) was temporarily imported into the debug composition root. The debug APK was built
with `./gradlew assembleDebug -PreactNativeArchitectures=arm64-v8a --max-workers=6 -Dorg.gradle.jvmargs=-Xmx3g` and
loaded from local Metro over `adb reverse tcp:8081 tcp:8081`. The temporary source and debug install were removed after
the run. The [physical release smoke](../../F-PLAT-01/2026-11-26/phone-release/) ran separately.

Broader [R-04](../../../research.md#r-04) coverage remains open for the reference API 29 profile, date and plural
formatting, and FTS5 tokenization.

[Implementation log](../../../implementation_log/2026-11-26.md#codex-continuation-for-m0-t3-and-physical-device-checks)
