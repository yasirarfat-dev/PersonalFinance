# Research and spikes

> Owns: verified platform facts (with sources), open research questions, and prototype spikes with pass criteria and findings.
> Every platform claim elsewhere in the docs must trace here or be an open R-item. When a spike finishes, record its findings here, add a
> decision to decisions.md if behaviour changes, and update affected docs in the same change.

<a id="platform-facts"></a>
## Platform facts (official documentation, checked 2026-11-18)

V = stated on the page · I = inference (confirm by spike)

| # | Fact | Source | |
|---|---|---|---|
| PF-01 | Auto Backup stores up to **25 MB per app** in a private Drive area, outside the user's Drive quota, latest snapshot only | developer.android.com/identity/data/autobackup | V |
| PF-02 | Auto Backup runs when ≥ 24 h have passed, the device is idle and on Wi-Fi (unless the user allows mobile data). It may never run on some devices, and foreground apps are skipped | same | V |
| PF-03 | There is no documented API to trigger Auto Backup. `BackupAgent` callbacks (`onQuotaExceeded`, `onRestoreFinished`) are the only signals. Over quota means no backup until the data shrinks | same | V (trigger: I) |
| PF-04 | Cloud backup is E2E encrypted with the screen-lock credential on Android 9+. On Android 12+ use `dataExtractionRules` (`<cloud-backup disableIfNoEncryptionCapabilities>`, `<device-transfer>`). `fullBackupContent` is still needed for ≤ 11 (`requireFlags="clientSideEncryption"`) | same | V |
| PF-05 | Restore runs at app install (store, setup wizard, `adb install`), before first launch. Testing uses `adb shell bmgr` (local transport, `backupnow`); D2D testing uses `backup_enable_d2d_test_mode` | developer.android.com/identity/data/testingbackup | V |
| PF-06 | The testing page states "2 GB [D2D] vs **2 MB** for cloud", which conflicts with PF-01 (likely a typo) → R-07 | same | V (conflict) |
| PF-07 | Apps targeting Android 12+: on some OEM devices `allowBackup=false` doesn't stop D2D, so exclude explicitly under `<device-transfer>` | developer.android.com/about/versions/12/behavior-changes-12 | V |
| PF-08 | Keystore key material is non-exportable (TEE/StrongBox). Backup or transfer of keys is not mentioned, so assume not transferred → R-05 | developer.android.com/privacy-and-security/keystore | I |
| PF-09 | Auth-bound keys are irreversibly invalidated when the secure lock screen is disabled or reset. Per-use auth keys are also invalidated on new biometric enrolment unless `setInvalidatedByBiometricEnrollment(false)` → `KeyPermanentlyInvalidatedException` | developer.android.com/reference/android/security/keystore/KeyGenParameterSpec.Builder | V |
| PF-10 | BiometricPrompt: `DEVICE_CREDENTIAL` alone requires API 30+. `BIOMETRIC_STRONG \| DEVICE_CREDENTIAL` is unsupported on API 28–29. With credential allowed there is no negative button | developer.android.com/reference/androidx/biometric/BiometricPrompt.PromptInfo.Builder | V |
| PF-11 | expo-local-authentication: `authenticateAsync({ biometricsSecurityLevel, disableDeviceFallback, … })`, `getEnrolledLevelAsync()` (NONE/SECRET/BIOMETRIC_WEAK/BIOMETRIC_STRONG). No CryptoObject | docs.expo.dev/versions/latest/sdk/local-authentication | V |
| PF-12 | Drive `appDataFolder` is hidden, app-only and user-deletable. The `drive.appdata` scope is **non-sensitive** (basic verification). Android authorization uses `AuthorizationClient` + Credential Manager, with 1 h tokens | developers.google.com/workspace/drive/api/guides/appdata; …/api-specific-auth; developer.android.com/identity/authorization | V |
| PF-13 | SAF: `CREATE_DOCUMENT` won't overwrite (appends "(1)"). On Android 11+ `OPEN_DOCUMENT_TREE` can't select the storage root, the SD root or Download. Persisted URI grants survive restarts but are lost if the document is moved or deleted. Provider-specific (e.g. Drive) offline behaviour is undocumented | developer.android.com/training/data-storage/shared/documents-files | V |
| PF-14 | expo-file-system (SDK 58) has `Directory.pickDirectoryAsync()` (returns a content URI on Android); whether the grant persists is undocumented. SAF URIs can't be opened ReadWrite | docs.expo.dev/versions/latest/sdk/filesystem | V |
| PF-15 | expo-background-task: WorkManager-based, minimum interval 15 min (default 12 h), **requires network connectivity**, behaviour varies by vendor | docs.expo.dev/versions/latest/sdk/background-task | V |
| PF-16 | age v1: an scrypt stanza must be the only stanza. Payload is 64 KiB ChaCha20-Poly1305 chunks. Decryptors should cap the work factor | github.com/C2SP/C2SP/blob/main/age.md | V |
| PF-17 | typage (`age-encryption` on npm) is the TypeScript implementation listed by the age project. Targets: Node, Bun, Deno, browsers. React Native is not mentioned | github.com/FiloSottile/typage | V |
| PF-18 | Expo `android.blockedPermissions` removes permissions added by libraries | docs.expo.dev/guides/permissions | V |
| PF-19 | expo-sqlite `useSQLCipher: true`. `PRAGMA key` right after open. **Without SQLCipher compiled in, `PRAGMA key` silently does nothing.** Check `PRAGMA cipher_version` | docs.expo.dev/versions/latest/sdk/sqlite | V |
| PF-20 | Google Play: new apps and updates must target **API 36** from 2026-08-31 | developer.android.com/google/play/requirements/target-sdk | V |
| PF-21 | Expo SDK 58 native modules use the **v2 API**: `@ExpoModule("Name") class … : Module()` with `@JS` functions (`io.github.expo.modules.v2`), `expoModule { v2 true }` in Gradle; autolinking compiles every `@ExpoModule` on the classpath (`ExpoModulesV2ModuleList`). In-repo `modules/pf-native` is autolinked via the workspace dependency | installed `expo-haptics@58.0.8`, `expo@58.0.26` sources (2026-11-26) | V |
| PF-22 | expo-router 58: `Tabs` from `expo-router` is deprecated in favour of `expo-router/js-tabs`; `BottomTabBarProps` = `{ state, descriptors, emitter, navigateToTab, insets }` | installed `expo-router@58.0.32` type definitions | V |
| PF-23 | Expo SDK 58 config: `android.edgeToEdgeEnabled` no longer exists (edge-to-edge is always on); default permissions include INTERNET, storage, `SYSTEM_ALERT_WINDOW`, `ACCESS_NETWORK_STATE`; `expo-local-authentication` adds `USE_BIOMETRIC`/`USE_FINGERPRINT`, `expo-haptics` adds `VIBRATE` | `expo prebuild` output 2026-11-26 | V |
| PF-25 | Expo SDK 58 module AARs (expo-asset, expo-crypto and 13 others) declare `minCompileSdk` **37**; with compileSdk 36, `checkReleaseAarMetadata` fails. compileSdk is independent of targetSdk (behaviour) and minSdk (installability) | Gradle output 2026-11-26 ([evidence](evidence/F-PLAT-01/2026-11-26/gradle-release-attempt1-compileSdk36.txt)) | V |
| PF-26 | AndroidX Core (apps targeting API 33+) adds a self-defined `<permission name="${applicationId}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION" protectionLevel="signature">` and uses it. It grants no capability and is baselined in `tools/scripts/permissions.allow` | `aapt2 dump xmltree` of the release APK, 2026-11-26 ([evidence](evidence/F-PLAT-01/2026-11-26/release-permissions.txt)) | V |
| PF-27 | React Native's **debug** manifest declares `ACCESS_LOCAL_NETWORK`, which Android 17 (API 37) requires before an app can reach a dev server on the local network, so the debug app shows a "nearby devices" prompt on first run. Release builds never contain it | `node_modules/react-native/ReactAndroid/src/debug/AndroidManifest.xml`; debug APK `aapt2` dump 2026-11-26 | V |
| PF-28 | On this machine (WSL mirrored networking, Windows emulator), the emulator's default dev-server host `10.0.2.2:8081` cannot reach Metro in WSL, but Windows `127.0.0.1:8081` can. Working route: `adb reverse tcp:8081 tcp:8081` plus `debug_http_host=localhost:8081` (dev menu → Change bundle location, or written via `run-as`) | debug run 2026-11-26 ([evidence](evidence/F-PLAT-01/2026-11-26/debug-metro.txt)) | V |
| PF-24 | @testing-library/react-native 14: `render`/`fireEvent`/`act` are async; uses `test-renderer` 1.x; matchers are built in | installed package `docs/guides/migration-v14.md` | V |

## Open research items

Status: `open` → `in-progress` → `answered` (findings + date) | `superseded`.

<a id="r-01"></a>
### R-01 · SQLCipher via expo-sqlite on device — answered 2026-11-27 (M0-T5)
- **Finding:** retain expo-sqlite. SQLCipher 4.17.0 produced an encrypted header, rejected the wrong key, enabled WAL and ran FTS5 on
  the Android API 37 emulator. `sqlcipher_export` returned an intact plaintext snapshot with its own default `user_version` of zero.
  The [probe timings and fixture](evidence/F-PLAT-05/2026-11-27/) establish an emulator baseline for the storage layer. Release performance
  on the reference profile and concurrent backup snapshot behavior remain separate gates.
- **Question:** does expo-sqlite with `useSQLCipher` give a working encrypted DB with FTS5, WAL and acceptable speed? Can it export a plaintext snapshot (`sqlcipher_export`)?
- **Method:** dev build; open with a key; check `cipher_version`, the file header, `PRAGMA compile_options` (FTS5); load `heavy-10y`; time inserts, the
  Activity page query, the 12-month report and the snapshot export.
- **Pass:** encryption is active; FTS5 is available (or a documented fallback); G-PERF-02 and G-PERF-04 are plausible on the reference profile; the snapshot works.
- **Fallback:** op-sqlite with SQLCipher (new D-entry).

<a id="r-02"></a>
### R-02 · age encryption on Hermes vs native — open (M0-T7)
- **Question:** can typage run on Hermes (crypto.getRandomValues, scrypt, ChaCha20-Poly1305 via noble), and is it fast enough? Or should pf-native implement age in Kotlin?
- **Method:** encrypt and decrypt a 50 MB stream on the reference profile; measure time and peak memory; check interoperability with the `age` CLI both ways.
- **Pass:** a 100k-ledger backup is within G-PERF-05; memory is O(chunk); CLI round-trips succeed.

<a id="r-03"></a>
### R-03 · SAF folder persistence and provider behaviour — open (M0-T8)
- **Question:**
  - Does a persisted tree grant allow create, write, rename and delete from a background worker after a reboot?
  - How does the Google Drive provider behave offline, or with large files?
  - Is rename supported (`FLAG_SUPPORTS_RENAME`)?
- **Method:** pf-native prototype against the Drive provider and local storage (and an SD card if available); airplane-mode test; kill during write.
- **Pass:** background backup succeeds after reboot; offline writes either queue in the provider or fail with a clean code; a partial write is detectable.

<a id="r-04"></a>
### R-04 · Hermes Intl coverage for the launch locales — open (M0-T10)
- **Question:** does Hermes `Intl.NumberFormat`, `DateTimeFormat` and `PluralRules` produce correct output for en, bn-BD, hi-IN, es, fr, de and pt (lakh grouping,
  native digits via `numberingSystem`, currency placement)? Does FTS5 `unicode61` tokenize Bengali and Devanagari usefully?
- **Pass:** all G-L10N-04 matrix cases match CLDR expectations. Otherwise use bundled CLDR-derived data in `packages/money`/`i18n`.
- **Number-formatting result:** the seven launch locales matched the expected grouping, currency placement, digits and decimal
  parsing on the Samsung Galaxy A07 (API 37). The reference API 29 profile, date and plural formatting, and FTS5 remain open.
  [F-PLAT-03 Hermes evidence](evidence/F-PLAT-03/2026-11-26/).

<a id="r-05"></a>
### R-05 · Keystore keys across backup and transfer — open (M0-T9)
- **Question:** confirm that Keystore keys are absent after an Auto Backup restore (`bmgr`) and after D2D, and confirm that a non-auth-bound key survives lock-screen and
  biometric changes.
- **Pass:** the behaviour matches security-and-recovery.md assumptions; the key-less restore flow is reachable and detectable via a specific error code.

<a id="r-06"></a>
### R-06 · WorkManager without a network constraint from an Expo module — open (M0-T8)
- **Question:** can pf-native schedule unique periodic work that runs a headless JS task (or a native pipeline) with no network constraint, surviving reboot
  and Doze, on stock Android and one aggressive OEM if available?
- **Pass:** the job runs within 24–36 h windows during a 3-day soak; failures are retried with backoff and recorded.

<a id="r-07"></a>
### R-07 · Auto Backup quota discrepancy and over-quota behaviour — open (M0-T9)
- **Question:** is the cloud limit 25 MB (PF-01) or 2 MB (PF-06)? What happens to our include rules when `ledger.db` exceeds it? Can a full-backup
  BackupAgent observe `onQuotaExceeded`?
- **Pass:** a documented behaviour. The UI never relies on it either way (D-012).

<a id="r-08"></a>
### R-08 · Device-auth matrix across API levels — open (M0-T9)
- **Question:** validate the security-and-recovery.md § App lock matrix on API 26/28/29/30/34/36 emulators plus the connected phone. Can expo-local-authentication
  cover it, or does pf-native need its own BiometricPrompt wrapper for API 28–29 and the credential intent?
- **Pass:** each row works or has a defined fallback.

<a id="r-09"></a>
### R-09 · Snapshot method for backups — open (M0-T10)
- **Question:** `sqlcipher_export` to an attached plaintext DB vs `VACUUM INTO` vs the online backup API: consistency while the app writes, time and memory on `heavy-10y`.
- **Pass:** a consistent snapshot within the G-PERF-05 budget share (≤ 15 s).

<a id="r-10"></a>
### R-10 · Home-screen widget and Quick Settings tile under Expo CNG — open (M2)
- **Question:** the config-plugin approach for an App Widget and a TileService in pf-native, how the lock gate interacts with launching, and showing no amounts by default.

<a id="r-11"></a>
### R-11 · 64-bit integers through expo-sqlite — in progress (M0-T10)
- **Initial result:** Expo bound and returned both safe-integer boundaries exactly on the API 37 emulator during the
  [R-01 probe](evidence/F-PLAT-05/2026-11-27/). The adapter rejects unsafe integer parameters. The reference profile and out-of-range
  reads remain open.
- **Question:** are INTEGER columns returned as JS numbers without precision loss up to `MAX_SAFE_INTEGER`? Is BigInt binding supported? Behaviour beyond the safe range?
- **Pass:** a round-trip of boundary values is exact; out-of-range writes are rejected by `packages/money` before reaching SQL (I6).

<a id="r-12"></a>
### R-12 · Release-only removal of the INTERNET permission — answered 2026-11-26 (M0-T1)
- **Finding:** `apps/mobile/plugins/with-release-no-internet.js` writes `src/release/AndroidManifest.xml` with `tools:node="remove"`. The release APK has
  0 × INTERNET, while debug keeps it and loads from Metro ([evidence](evidence/F-PLAT-01/2026-11-26/README.md)).
- **Original question:**
- **Question:** `android.blockedPermissions` applies to all variants, which would break Metro in debug. Implement a config plugin that writes `tools:node="remove"`
  into `src/release/AndroidManifest.xml` only.
- **Pass:** F-PLAT-01 AC4 holds: the release APK has no INTERNET and debug connects to Metro.

<a id="r-13"></a>
### R-13 · Local notifications without FCM or Play Services — open (M2)
- **Question:** is notifee free of Firebase dependencies on Android, or should pf-native post notifications itself? Exact vs inexact alarms; `POST_NOTIFICATIONS` flow.
- **Pass:** reminders fire offline with no Play Services on a de-Googled emulator image, and G-PRIV-03 stays clean.

<a id="r-14"></a>
### R-14 · TypeScript version — answered 2026-11-26 (M0-T1)
- **Finding:** typescript-eslint 8.74.0 peer range is `typescript >=4.8.4 <6.1.0`; the Expo SDK 58 blank template pins `typescript ~6.0.3`.
  TypeScript 7 is therefore not usable with type-aware lint yet. **Pinned 6.0.3 (D-028).** `tsc -b`, lint with type information and depcruise all
  run ([evidence](evidence/F-PLAT-01/2026-11-26/pnpm-check.txt)).
- **Original question:**
- **Question:** npm's latest is TypeScript **7.0.2** (the native compiler). Do typescript-eslint, dependency-cruiser, Expo/Metro (Babel type-stripping) and editor
  tooling support it? If not, pin the newest 5.x/6.x line that Expo SDK 58 recommends.
- **Pass:** `tsc -b`, lint with type information and depcruise all run. Record the chosen version in tech-stack.md.

<a id="r-16"></a>
### R-16 · Android API claims not yet checked against official docs — open (M0-T9)
- **Claims used in security-and-recovery.md and product.md that rely on the author's knowledge, not on a page checked this session:**
  - `Activity.setRecentsScreenshotEnabled` (API 33)
  - `ClipDescription.EXTRA_IS_SENSITIVE` (API 33)
  - per-app language via `LocaleManager` (API 33)
  - nonlinear font scaling up to 200% (API 34)
  - `KeyguardManager.createConfirmDeviceCredentialIntent` behaviour on API 28–29 (deprecated in API 29)
  - `Document.FLAG_SUPPORTS_RENAME` across common providers
  - notification `VISIBILITY_PRIVATE` lock-screen behaviour
- **Method:** check each against developer.android.com, then exercise it on the connected device or emulator.
- **Pass:** each claim is confirmed, or the dependent doc is corrected in the same change.

<a id="r-15"></a>
### R-15 · Charting approach for low-end devices — open (M3)
- **Question:** custom react-native-svg charts vs a library (e.g. victory-native) — bundle size, render time for 24-month series, and accessible data tables.
