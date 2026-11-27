#!/usr/bin/env bash
# G-PRIV-01 / F-PLAT-02.AC2: compare the release manifest with the exact permission allowlist.
# Usage: tools/scripts/release-permissions.sh [path/to/app-release.apk]
set -euo pipefail
export LC_ALL=C
here="$(cd "$(dirname "$0")" && pwd)"
apk="${1:-$here/../../apps/mobile/android/app/build/outputs/apk/release/app-release.apk}"
aapt2="$(find "${ANDROID_HOME:?ANDROID_HOME not set}/build-tools" -maxdepth 2 -type f -name aapt2 | sort -V | tail -1)"
if [[ ! -x "$aapt2" ]]; then
  echo "FAIL: no executable aapt2 found in Android build-tools." >&2
  exit 1
fi

actual="$("$aapt2" dump permissions "$apk" | sed -En "s/^uses-permission(-sdk-[[:alnum:]]+)?: name='([^']*)'.*/\2/p" | sort -u)"
allowed="$(grep -v '^\s*#' "$here/permissions.allow" | sed '/^\s*$/d' | sort -u)"

echo "Release permissions in $(basename "$apk"):"
printf '  %s\n' "${actual//$'\n'/$'\n  '}"
if grep -qx 'android.permission.INTERNET' <<< "$actual"; then
  echo "FAIL: release APK declares android.permission.INTERNET (D-002)." >&2
  exit 1
fi
if ! diff -u --label permissions.allow --label release <(printf '%s\n' "$allowed") <(printf '%s\n' "$actual"); then
  echo "FAIL: the release permissions differ from tools/scripts/permissions.allow." >&2
  exit 1
fi
echo "PASS: no INTERNET; permissions match the allowlist."
