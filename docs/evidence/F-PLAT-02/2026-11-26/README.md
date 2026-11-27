# F-PLAT-02 verification on 2026-11-26

See the [implementation log](../../../implementation_log/2026-11-26.md#codex-continuation-for-m0-t2-and-the-ios-inspired-shell).

Node 26.13.0, pnpm 10.33.2, OpenJDK 17 and Android SDK 37.0. Build and install were exercised from a clean copy
of the Git-visible sources with no pre-existing `node_modules`, Android project or Expo route types. The GitHub workflow
has no hosted run because the repository has no remote.

| Acceptance criterion | Evidence |
|---|---|
| AC1 · Reproducible CI steps | [Frozen install](frozen-install.txt), [clean quality gate](ci-check-clean.txt), [final quality gate](ci-check.txt), [SDK setup](android-sdk.txt), [clean release build](gradle-release.txt), [final repackaging](gradle-release-final.txt), [APK size report](apk-sizes.tsv) |
| AC2 · Exact release permissions | [Both release APKs](release-permissions.txt) and [the rejected extra permission](rejects-extra-permission.txt) |
| AC3 · Licence allowlist | [Dependency audit](ci-check.txt) and [the rejected licence expression](rejects-disallowed-licence.txt) |
| AC4 · Repository configuration | [Workflow, shell, Renovate and Changesets validation](config-validation.txt), [GitHub templates](../../../../.github/), [Changesets](../../../../.changeset/) and [Renovate config](../../../../renovate.json) |

The gate also rejected a [stale lockfile](rejects-stale-lockfile.txt), [untranslated JSX](rejects-untranslated-lint.txt),
[a Node import in the money package](rejects-domain-boundary.txt) and [an APK with no libraries for the named ABI](rejects-invalid-abi.txt).

The app shell smoke flow passed with Maestro 2.12.1 on the Windows `Medium_Phone_API_37.0` emulator
(`emulator-5554`, Android API 37, x86_64). See [debug](maestro-debug.xml) and [release](maestro-release.xml).
The release screenshots show [Home](screens/01-home.png), [Activity](screens/02-activity.png), [Plan](screens/03-plan.png),
[More](screens/04-more.png) and [the transaction sheet](screens/05-capture.png).
The 200% system text-size spot check covered [Home](screens/home-font-200.png) and [More](screens/more-font-200.png).

The locally test-signed APKs are under `apps/mobile/android/app/build/outputs/apk/release/`. See [SHA-256 digests](apk-sha256.txt).
The arm64-v8a and x86_64 APKs are 40.44 MB and 41.44 MB. Both exceed the 35 MB size target in G-PERF-06.
