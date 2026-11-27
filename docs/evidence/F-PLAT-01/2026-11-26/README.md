# F-PLAT-01 evidence, 2026-11-26

- **Who:** Claude Code (Opus 5.5) for the owner. **Commit:** none (the working tree is uncommitted; the owner decides on the first commit).
- **App version:** 0.1.0 (versionCode 1). Expo SDK 58.0.26, React Native 0.88.1, TypeScript 6.0.3, Node 26.13.0, pnpm 10.33.2.
- **Machine:** WSL2 Ubuntu 24.04, JDK 17, Android SDK platform 37 / build-tools 37.0.0, Gradle capped (Xmx3g, 6 workers).
- **Device:** emulator-5554, the Windows AVD `Medium_Phone_API_37.0` (sdk_gphone64_x86_64, API 37, x86_64). No physical phone was attached.

| AC | Command | Result | File |
|---|---|---|---|
| AC1, AC2 | `pnpm check` | pass, exit 0 | [pnpm-check.txt](pnpm-check.txt) |
| AC3 | `expo prebuild -p android --clean`; `aapt2 dump badging` | package `app.personal.finance`, debug suffix `.debug`, targetSdk 36, compileSdk 37 (D-030), New Arch + Hermes | [release-permissions.txt](release-permissions.txt) |
| AC4 (release) | `./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64`, then `tools/scripts/release-permissions.sh` | **0 × INTERNET**; permissions = USE_BIOMETRIC, USE_FINGERPRINT, VIBRATE, the self-defined DYNAMIC_RECEIVER permission (PF-26); PASS | [release-permissions.txt](release-permissions.txt) |
| AC4 (build history) | first attempt with compileSdk 36 | failed AAR metadata (Expo 58 needs 37), which led to D-030 | [gradle-release-attempt1-compileSdk36.txt](gradle-release-attempt1-compileSdk36.txt) |
| AC4 (debug → Metro) | `assembleDebug` → `adb reverse tcp:8081 tcp:8081` → `expo start` → launch `app.personal.finance.debug` | debug keeps INTERNET (and ACCESS_LOCAL_NETWORK, PF-27); bundle served by Metro (4156 modules) and rendered; route via `localhost:8081` (PF-28) | [debug-metro.txt](debug-metro.txt), [debug-home-dark.png](debug-home-dark.png) |
| AC5 | `adb install -r app-release.apk` → `am start -W` → tap Home, Activity, Plan, More, + | **pass**: the 5-slot tab shell renders and every tab and the capture modal open; no red box, no exception (first attempt blocked by an AVD PIN, cleared at the owner's request) | [release-launch.txt](release-launch.txt), `release-{home,activity,plan,more,capture}.png` |
| AC6 | 4 planted import violations, then `pnpm depcruise` | 5 errors, exit 5 (rules fire); plants removed | [depcruise-deliberate-violation.txt](depcruise-deliberate-violation.txt) |
| AC6 (lint) | planted file, then `eslint` | 8/8 project rules fire; plant removed | [eslint-deliberate-violation.txt](eslint-deliberate-violation.txt) |
| AC7 | `.gitignore`, `.nvmrc` (26), `packageManager pnpm@10.33.2` | present | repo root |

Final release APK (not committed, clean prebuild, UI per D-031/D-032): `apps/mobile/android/app/build/outputs/apk/release/app-release.apk`,
72,050,182 bytes (arm64-v8a + x86_64 together), sha256 `bb10e37fb3d293c0c861b34daec28ec651bee16c35592e09b21a0f43608fca59`. Per-ABI size for G-PERF-06 has not been measured (needs ABI splits, F-PLAT-02).

**Verdict:** F-PLAT-01 AC1–AC7 are proven → `verified` (an emulator run; a physical-device run follows with the G-PERF work).
