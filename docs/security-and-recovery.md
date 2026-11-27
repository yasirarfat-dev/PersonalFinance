# Security and recovery

> Owns: what data exists and where it can go, the threat model and trust boundaries, app lock, encryption and key management,
> the backup strategy (with the comparison of options), backup and restore behaviour, how status is shown to the user, failure walkthroughs and the
> fresh-device restore test. Byte-level formats are in [data-formats.md](data-formats.md). Platform facts and their sources are in
> [research.md](research.md#platform-facts). Gates are in [verification.md](verification.md) (G-PRIV, G-REC).

## Principles

1. **Nothing leaves the device unless the user chose a destination.** The release app has no `INTERNET` permission (D-002).
2. **Every copy outside app-private storage is encrypted** except a plain CSV/JSON export, which the user explicitly chooses and is warned about.
3. **Recovery depends on things the user holds:** a backup file in a place they chose, and the Recovery Key printed in their Recovery Kit.
4. **No backdoor and no escrow.** If both are lost, nobody can recover the data. The app says this during setup, in plain words.
5. **The app reports only what it has observed.** "Backed up" means a file was written and read back. "Verified" means it was restored in a test.

<a id="data-inventory"></a>
## Data inventory: what stays, what can leave, when, and who controls it

| Data | Lives in | Can leave the device? | When | Controlled by |
|---|---|---|---|---|
| Ledger (`ledger.db`, SQLCipher) | App-private storage (also protected by Android file-based encryption) | Only inside encrypted backups; and via Android Auto Backup / device transfer (still SQLCipher-encrypted, D-012) | Scheduled or on-demand backups; system backup if enabled | User (backup folder, schedule); Android backup setting (system) |
| Key envelope (`keys.json`: DEK wrapped by Keystore and by the Recovery Key) | App-private storage | Recovery-wrapped copy via Auto Backup / device transfer only (useless without the Recovery Key) | System backup | System setting |
| Recovery Key | Wrapped by a Keystore key on the device; **printed or saved by the user** in the Recovery Kit | Never sent by the app. The user may print it or save it as a PDF | When the user chooses Print/Save Kit | User |
| Encrypted backup files (`*.zip.age`) | The user-chosen folder via the Storage Access Framework (phone, SD card, USB, or a provider such as Google Drive) | Yes, the provider may upload or sync it. That's the point | Each backup | User picks the folder; the provider's own policies apply |
| Plain exports (CSV, JSONL) | Where the user saves or shares them | **Yes, unencrypted** | Only when the user exports, after a warning | User |
| Recovery Kit PDF | Where the user saves or prints it | Yes, if the user sends it to a network printer or cloud | User action | User (warned: "Save to this phone or print at home") |
| Device-local settings (backup folder grant, lock settings, PIN verifier) | Encrypted device-local store | No (excluded from all backups) | — | — |
| Diagnostics log (redacted) | App-private storage | Only if the user shares it | User action | User |
| Notifications (M2 reminders) | System notification shade | Lock-screen content is hidden by default (`VISIBILITY_PRIVATE`), with no amounts | When due | User (system and app settings) |
| Clipboard | System clipboard | Copied amounts or keys are flagged sensitive (`EXTRA_IS_SENSITIVE`, Android 13+) | User copies | User |

The app has **no analytics, crash reporting, ads, remote config, OTA updates or network calls**. This is verifiable through the manifest
(G-PRIV-01), the source code and the dependency audit (G-PRIV-03). The **About → Privacy** screen states all of the above in plain language.

## Threat model and trust boundaries

| # | Threat | Mitigation | Residual risk (stated honestly) |
|---|---|---|---|
| T1 | Someone uses the **unlocked phone** briefly | App lock (biometric / device credential / app PIN), lock on background timeout, content hidden in Recents | A determined person who knows the PIN |
| T2 | **Lost or stolen locked phone**, offline extraction | Android FBE + SQLCipher with the DEK wrapped by a non-exportable Keystore key | Device-level exploits beyond our control |
| T3 | **Cloud account compromise** (e.g. Google account) | Backups are age-encrypted with the Recovery Key. Auto Backup copies are SQLCipher-encrypted and the Keystore key never leaves the device | A weak *printed-kit* storage practice (a photo of the kit in the same cloud) |
| T4 | **Other apps** on the device | Android sandbox; no exported components except the launcher (and widget/tile in M2); FileProvider for shares only | — |
| T5 | **Rooted or compromised OS**, malware with accessibility abuse | Out of scope. Documented | It can read anything on screen |
| T6 | **Coercion** (forced unlock) | Out of scope for R1. A decoy profile is not planned | — |
| T7 | **Supply chain** (malicious dependency) | Minimal dependencies, pinned lockfile, licence and advisory audit, no network permission (an exfiltrating dependency still can't send data), reproducible builds (M6) | A malicious dependency could corrupt data, which is caught by the health check and backups |
| T8 | **This project turns hostile or disappears** | GPL source, documented formats, a recovery CLI, no OTA, no INTERNET permission | — |
| T9 | **Data loss through our own bugs** (migrations, restore) | Invariants, the health check, pre-migration and pre-restore snapshots, verified backups, G-MIG | — |

What **app lock does not do**: it doesn't encrypt data with the PIN or biometric. The DEK is not authentication-bound, by design
(see Keys). App lock is an access gate for T1. T2 is handled by FBE + SQLCipher + Keystore.

## App lock (F-SEC-01, F-SEC-02)

- **Off at first run**, so value comes before setup. It is offered after the first 3 entries or from Security settings.
- **Method selection by device capability.** BiometricPrompt facts are in [R-08](research.md#r-08):

| Device state | Unlock method |
|---|---|
| API ≥ 30 with a class 3 (strong) biometric enrolled | BiometricPrompt `BIOMETRIC_STRONG \| DEVICE_CREDENTIAL` (the system offers PIN/pattern fallback) |
| API ≥ 30, no strong biometric, but a screen lock is set | BiometricPrompt `DEVICE_CREDENTIAL` |
| API 28–29 (the strong + credential combination throws) | `BIOMETRIC_STRONG` with the negative button **"Use PIN"** → app PIN, *or* device credential via `KeyguardManager.createConfirmDeviceCredentialIntent` |
| API < 28 | Fingerprint via the biometric compat library if strong, else device credential intent |
| **No usable biometric and no screen lock** | **App PIN** (6–12 digits) |
| Weak (class 2) biometrics only | Not accepted alone. Use device credential or the app PIN |

- **App PIN:**
  - Verified with an HMAC-SHA256 computed by a **non-exportable Keystore key** over salt‖PIN. Offline guessing is impossible
    without the device's secure hardware.
  - Escalating delays after 5 failures (30 s, 1 min, 5 min, 15 min, then 1 h each).
  - **No data wipe on failures**, because wiping a finance history is worse than the threat it addresses.
- **Lock triggers:** cold start, and returning after the background timeout (default **1 minute**; options: immediately, 1, 5, 15 min).
- **Forgotten PIN or lost biometric:** device credential if available. Otherwise "Forgot PIN?" requires the **Recovery Key**, then a new
  PIN is set. The data is never wiped.
- **Privacy screen:** `FLAG_SECURE` on lock and recovery screens (always) and optionally app-wide (setting "Block screenshots", default off).
  The Recents thumbnail is hidden via `setRecentsScreenshotEnabled(false)` on Android 13+, or `FLAG_SECURE` on older versions when "Hide in recents" is
  on (default on).

## Encryption and key management (D-010)

```
Recovery Key (user holds; 128-bit random + 32-bit checksum, shown once, printed in Recovery Kit)
   │  HKDF-SHA256(salt_r, info="pf/dek-wrap/v1")            ┌── Android Keystore AES-256-GCM key "pf.dek.wrap.v1"
   ▼                                                         │   (StrongBox if available; NOT user-auth-bound)
  KEK_r ── AES-256-GCM wrap ──┐                              │
                              ▼                              ▼
                     DEK (256-bit random) ─── wrapped twice in keys.json ───▶ SQLCipher key for ledger.db
Recovery Key itself is also stored on-device wrapped by Keystore key "pf.rk.wrap.v1" so scheduled backups can encrypt
without prompting, and so an unlocked device can show/rotate it.
Backups: age v1, scrypt recipient, passphrase = canonical Recovery Key string (so stock `age -d` can decrypt).
```

- **The DEK is not authentication-bound.** Auth-bound Keystore keys are invalidated irreversibly when the screen lock is removed or
  biometrics change ([R-05](research.md#r-05)). Binding the database key to them would turn a routine settings change into data loss.
- **The DEK is wrapped twice.** The Keystore copy gives fast unlock on this device. The Recovery Key copy works on any device and survives Keystore loss.
  Keystore keys are not part of backup or device transfer (R-05 confirms on device), so the recovery-wrapped copy is what makes Auto
  Backup / D2D copies usable.
- **Recovery Key format:** 32 Crockford-base32 characters in 8 groups of 4, e.g. `K7QM-2HX9-…`. That's 128 bits of entropy plus a 32-bit checksum,
  so typos are caught before any decryption attempt. The **canonical form** (uppercase, with hyphens) is the age passphrase. The app normalizes
  input (case, spaces, missing hyphens, I/L→1, O→0). The kit tells CLI users to type it exactly as printed.
- **No user-chosen passphrases in R1.** A generated key avoids weak passwords. A user passphrase as an *additional* option is P2
  (F-SEC-07), with a strength meter and scrypt.
- **Rotation (F-SEC-05):** generate a new key, show it and confirm it, re-wrap the DEK, then immediately make a new backup with the new key. Old
  backup files stay encrypted with the old key, so the app explains this and offers to delete old generations once the new backup is verified.
- **DEK rotation** (re-key SQLCipher via `PRAGMA rekey`) is available in Diagnostics, for the case of a suspected compromise (P2).
- Random numbers come from the platform CSPRNG only. Key material is zeroed after use where the runtime allows, and never logged.

## Backup options compared

Facts are sourced in [research.md § Platform facts](research.md#platform-facts) (official docs, checked 2026-11-18).

| Criterion | Android Auto Backup (cloud) | Device-to-device transfer | Google Drive API `appDataFolder` | **Portable encrypted file via SAF** (recommended) |
|---|---|---|---|---|
| Needs the app's `INTERNET` permission | No | No | **Yes** | **No** (the provider app uploads) |
| Needs Google Play Services / OAuth | System-level | System-level | **Yes** (AuthorizationClient, `drive.appdata`, non-sensitive scope) | **No** (F-Droid-compatible) |
| App can trigger a backup | **No** (≈ daily, idle + Wi-Fi) | No (only during setup) | Yes | **Yes** |
| App can observe success | Barely (BackupAgent callbacks only) | No | Yes | **Yes** (write + read-back hash) |
| Size limit | **25 MB per app** (the docs also say 2 MB in one place; R-07) | 2 GB | User's Drive quota | Destination's free space |
| Survives phone loss | Yes (same Google account) | No (needs the old phone) | Yes | Yes, if the folder is off-device (Drive, SD, USB) |
| User can see and keep copies | No (hidden, latest only) | No | No (hidden; user can only delete) | **Yes**: dated files, multiple generations |
| Readable without this app | No | No | Hard | **Yes**: stock `age` + `unzip` + `sqlite3` |
| Restore timing | Only at install | Only at setup | Any time | **Any time** |
| Encryption | E2E with the screen lock (Android 9+), plus our SQLCipher | Transport plus our SQLCipher | Ours | **Ours (age)** |

**Recommendation (D-011):**
- **Default and the backup of record:** portable age-encrypted files written through SAF to a folder the user picks. During setup the app suggests
  Google Drive if its provider is present ("Recommended so your backups survive losing this phone"). Phone storage triggers a warning ("This
  won't help if the phone is lost").
- **Convenience layer (D-012):**
  - Android Auto Backup and device transfer are allowed only for `ledger.db` and the recovery-wrapped key envelope, with
    `disableIfNoEncryptionCapabilities="true"` for cloud.
  - Snapshots, staging, caches, attachments and device-local state are excluded.
  - It is **never shown as "backed up"**: the app can't observe it.
- **Deferred (D-013):** the direct Drive API is opt-in only after a network ADR. It would be another `BackupDestination` adapter.

## Backup job (F-BAK-01, F-BAK-02)

**Triggers:**
- the daily WorkManager job;
- the app going to the background with changes (debounced 2 min);
- **Back up now**;
- before restore (local pre-restore snapshot);
- before migrations (local pre-migration snapshot).

**Pipeline:** each step is recorded, and a failure at any step leaves earlier generations untouched.

```
1 PREPARE   check destination grant & free space; create staging dir in app cache
2 SNAPSHOT  sqlcipher_export the live DB into a plaintext SQLite file inside staging (consistent read txn; R-09)
3 MANIFEST  counts, date range, per-account balances by currency, schema/format versions, sha256 of each member
4 PACK      stream zip (manifest.json, ledger.sqlite, export/*.jsonl, export/csv/*.csv, README.txt)
5 ENCRYPT   stream age (scrypt recipient = Recovery Key) → staging/backup.zip.age
6 WRITE     create "<name>.partial" in destination; stream copy; flush/close
7 FINALIZE  rename to final name if provider supports rename (FLAG_SUPPORTS_RENAME), else delete .partial and write final directly
8 READBACK  re-open the destination document, stream sha256 → must equal step-5 hash          ⇒ "Backup completed"
9 PRUNE     retention: keep newest 7 daily, 4 weekly, 12 monthly; never delete the newest *verified* file; never delete files we didn't create (name pattern + manifest)
10 RECORD   backup_events row; device-local status; wipe staging
11 DRILL    (separately, at most daily, prefer charging) restore drill on the newest file      ⇒ "Backup verified"
```

- **File name:** `PersonalFinance-backup-YYYY-MM-DDTHHmmssZ.zip.age` (UTC, sortable, and it says what's inside).
- **Interruption** (process killed, folder gone, storage full, provider offline): the `.partial` file is ignored by restore and cleaned up next
  run. age authenticates every chunk and detects truncation, so a partial or corrupt file is always rejected. The previous generation remains.
- **Retry:** WorkManager exponential backoff. The UI escalates by thresholds (below), not on every transient failure.

## Restore drill: "verified" means it was restored (F-BAK-03)

1. Read the newest backup **from the destination** (the same path a real restore uses).
2. Decrypt using the device's copy of the Recovery Key, unzip into scratch storage, and check every member's SHA-256 against the manifest.
3. Open `ledger.sqlite`: `PRAGMA integrity_check`, the full health check (data-model.md), and recomputed per-account balances must equal the manifest.
4. Record a `verify` event and wipe the scratch files. Any failure records `verify failed at step N`, and the status shows it.

The drill proves the file is restorable **with this device's key copy**. It doesn't prove the user still has their printed Recovery Kit. So
once a year (and after key rotation) the app offers a **Recovery Kit check**: type the key, and it is compared locally with nothing decrypted.

<a id="status"></a>
## How backup status is shown (F-BAK-04, D-014)

Three separate facts, each with a date, on **More → Backup & recovery**:

| Fact | Meaning | Example |
|---|---|---|
| **Last backup completed** | A file was written to the destination and read back with a matching hash | "Today 09:30 · Google Drive › PersonalFinance Backups · 3.2 MB" |
| **Last backup verified** | A restore drill of that file passed | "Today 09:41 · 4,812 transactions checked" |
| **Last fresh-device restore** | This ledger was restored on a new installation, proving the whole path including the Recovery Key | "Never. Recommended once a year." / "12 Mar 2026 on this phone" |

**Staleness:**

| State | Condition | Home | Copy (calm, one action) |
|---|---|---|---|
| Green | Completed ≤ 7 days ago **and** < 50 changes since **and** verified ≤ 14 days ago | Small green dot in the header | — |
| Amber | Completed 7–30 days ago, or ≥ 50 changes since, or not verified in 14 days, or the last attempt failed | Card on Home | "Your last backup was 9 days ago. [Back up now]" |
| Red | Never backed up after 3 days of use, or completed > 30 days ago, or 3 consecutive failures, or the destination permission was lost | Card on Home (dismissable for 24 h) | "Your records haven't been backed up for 32 days. If this phone is lost, they can't be recovered. [Choose backup folder]" |
| Not set up | No destination yet | Gentle setup card after the 3rd entry | "Protect your records: choose where backups go." |

Thresholds are constants in `core` (one home). Screen readers announce the state in words, never by colour alone.

## Restore (F-BAK-05, D-015)

1. **Choose a file**: from the backup folder list (dated, with verified marks) or any `.age` file via the picker.
2. **Unlock**: enter the Recovery Key. The checksum is validated first: "That key has a typo in group 3".
3. **Stage**: decrypt and unzip into staging, verify hashes, run the health check, and migrate a staged copy if the backup's schema is older. If its
   `format_version` is newer than the app knows, stop and say "Update the app to restore this backup".
4. **Compare**: show the backup against current data side by side: transaction counts, date range, newest entry, account balances, and the backup
   time. If the current data is **newer or larger**, warn: "This phone has 37 newer transactions that are not in this backup."
5. **Protect**: take an encrypted local **pre-restore snapshot** of the current ledger (kept 30 days).
6. **Swap**: close the DB, atomically rename staged → live, re-wrap the DEK for this device's Keystore, rebuild caches, and record a `restore` event.
   On a new install with no prior data, also record `fresh_restore`.
7. **Undo**: More → Backup & recovery → "Undo last restore" for 30 days (restores the snapshot).

R1 restores replace data (no merge). Merging two diverged ledgers is backlog research (F-SYNC-01), because a wrong merge silently corrupts trust.

<a id="failure-walkthroughs"></a>
## Failure walkthroughs

**Phone lost or broken, replacement phone.**
1. Install the app, then tap "Restoring from another phone?"
2. Choose the folder (e.g. Google Drive › PersonalFinance Backups). The provider downloads the file. With no connectivity, the picker shows
   it as unavailable and the app says "Connect to the internet in your Drive app, then try again". The app itself needs no network.
3. Enter the Recovery Key → compare → restore. The app asks for a backup folder for this phone, and the status shows *Last fresh-device restore: today*.
4. Data recorded after the last completed backup is lost. The status UI exists to keep that window small.

**Android restored the app automatically (Auto Backup or device transfer).** On first launch, `ledger.db` exists but the Keystore key is
missing (keys don't transfer). The app shows "We found records from your previous phone. Enter your Recovery Key to open them." After unlocking,
it offers to compare with the newest file backup in case the system copy is older (Auto Backup runs roughly daily and may have stopped at 25 MB).

**Backup interrupted** (killed, folder removed, storage full, offline provider): the previous generations are untouched, `.partial` files are
ignored and cleaned up, the event is recorded with its step and code, and the status escalates by thresholds.

**Backup folder permission lost** (folder moved or deleted, provider uninstalled): the job records `SAF_PERMISSION_LOST`, the status turns red, and the
action is "Choose backup folder".

**Recovery Key forgotten, device still works.** Unlock the app (biometric, credential or PIN) → Security → **Show Recovery Key** (device
authentication required) or **Rotate**. Future backups use the new key. Older files still need the old key, and the app explains this and offers a fresh
backup immediately.

**Recovery Key forgotten and the device is gone.** The backups cannot be decrypted, by anyone. The app says this plainly in setup
("Keep your Recovery Kit somewhere safe, apart from your phone") and in the yearly kit check. There is no support backdoor.

**Keystore key lost on the same device** (OEM bug, factory-reset Keystore): `KEY_INVALIDATED` on open → "Enter your Recovery Key to unlock
your records" → the DEK is re-wrapped with a new Keystore key. No data is lost.

**Corrupt, truncated or wrong-key file:** age authentication fails → "This file can't be opened with that key, or it is damaged. Try an
older backup." Nothing on the device changes (G-REC-03).

**Restoring an older backup over newer data:** the comparison warns about the newer entries, the pre-restore snapshot is taken, and undo is available for 30 days (G-REC-04).

**Migration fails after an app update:** the transaction rolls back and the app offers to export, or restore the pre-migration snapshot (data-model.md § Migrations).

## Fresh-device restore test procedure (gate G-REC-01)

Run before every release that changes the backup, restore, crypto, schema or SDK. Evidence goes in `docs/evidence/G-REC-01/<date>/`.

1. **Source:** release build on device A (the connected phone or an emulator) with the standard fixture (`testkit` seed `rec-01`, 5,000 entries,
   3 currencies, 2 books once M4 lands). Record the expected manifest summary.
2. Set up backup to a **Google-Drive-provider folder** (and separately a local folder). Run **Back up now** and wait for *completed* and then *verified*.
3. **Target:** device B is a clean emulator (wiped AVD) or a factory-reset or second device, with no Auto Backup restore. Install the same release build.
4. On B: "Restoring from another phone?" → pick the folder → newest file → type the Recovery Key from the printed kit.
5. Check that the comparison shows the expected counts and date range, then restore.
6. Assert on B: the health check passes, the per-account balances equal the source manifest, and 10 random entries match field by field (the Maestro flow
   reads them via deep links). *Last fresh-device restore* is set.
7. **Negative cases on B:** a wrong key (rejected, nothing changes), a truncated copy of the file (rejected), and a `.partial` file (not listed).
8. **CLI check (G-REC-05):** on the dev machine, `age -d` with the same key, `unzip`, and `sqlite3 ledger.sqlite 'select count(*) from entries'` match the manifest.
9. Record the device models, Android versions, app version, file name, sha256, timings and the Maestro report.
