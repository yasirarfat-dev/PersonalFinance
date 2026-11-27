#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."

apk_dir=apps/mobile/android/app/build/outputs/apk/release

case "${1:-}" in
  install)
    pnpm install --frozen-lockfile
    ;;
  check)
    pnpm check
    pnpm docs:check
    ;;
  android-sdk)
    "${ANDROID_HOME:?ANDROID_HOME not set}/cmdline-tools/latest/bin/sdkmanager" --install \
      'platforms;android-36' 'platforms;android-37.0' 'build-tools;37.0.0' \
      'ndk;27.1.12297006' 'cmake;3.22.1'
    ;;
  build-release)
    CI=1 pnpm mobile prebuild
    cd apps/mobile/android
    ./gradlew assembleRelease -PpfReleaseAbiSplits=true -PreactNativeArchitectures=arm64-v8a,x86_64 \
      --max-workers=6 -Dorg.gradle.jvmargs=-Xmx3g
    ;;
  permissions)
    for abi in arm64-v8a x86_64; do
      tools/scripts/release-permissions.sh "$apk_dir/app-$abi-release.apk"
    done
    ;;
  apk-size)
    report="$apk_dir/apk-sizes.tsv"
    for abi in arm64-v8a x86_64; do
      apk="$apk_dir/app-$abi-release.apk"
      actual_abis=$(unzip -Z -1 "$apk" | awk -F/ '$1 == "lib" && $3 ~ /\.so$/ {print $2}' | sort -u)
      if [[ "$actual_abis" != "$abi" ]]; then
        printf 'Expected only %s native libraries in %s, found %s\n' "$abi" "$apk" "$actual_abis" >&2
        exit 1
      fi
    done
    printf 'ABI\tBytes\t35 MB size target\n' > "$report"
    for abi in arm64-v8a x86_64; do
      bytes=$(wc -c < "$apk_dir/app-$abi-release.apk")
      status=pass
      if ((bytes > 35000000)); then status=over; fi
      printf '%s\t%s\t%s\n' "$abi" "$bytes" "$status" >> "$report"
    done
    cat "$report"
    ;;
  *)
    printf 'Usage: %s {install|check|android-sdk|build-release|permissions|apk-size}\n' "$0" >&2
    exit 2
    ;;
esac
