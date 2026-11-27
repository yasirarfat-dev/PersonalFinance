#!/usr/bin/env bash
# F-PLAT-06.AC3. Build and measure the isolated offline perf APK on a named Android device.
# Usage: tools/scripts/perf.sh <adb-serial> [existing-perf.apk]
# Optional: PF_RELEASE_APK points to a separate, matching-ABI release APK for G-PERF-06.
set -euo pipefail
export LC_ALL=C
export CI=1 EXPO_NO_TELEMETRY=1
cd "$(dirname "$0")/../.."

serial="${1:?Usage: tools/scripts/perf.sh <adb-serial> [existing-perf.apk]}"
device=(adb -s "$serial")
app=app.personal.finance.perf
fixture_asset=apps/mobile/android/perf-fixture.db
work=$(mktemp -d)
staged_fixture=false
cleanup() {
  if [[ "$staged_fixture" == true ]]; then rm -f "$fixture_asset"; fi
  rm -rf "$work"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

abi=$("${device[@]}" shell getprop ro.product.cpu.abi | tr -d '\r')
case "$abi" in
  x86_64|arm64-v8a) ;;
  *) echo "Unsupported Android ABI: $abi" >&2; exit 1 ;;
esac
if [[ "$("${device[@]}" get-state)" != device ]]; then
  echo "Connect and unlock $serial before running the harness." >&2
  exit 1
fi
echo "Device $serial, API $("${device[@]}" shell getprop ro.build.version.sdk | tr -d '\r'), $abi"
"${device[@]}" shell wm size
"${device[@]}" shell 'head -1 /proc/meminfo; getconf _NPROCESSORS_ONLN'

apk="${2:-}"
if [[ -z "$apk" ]]; then
  node packages/testkit/scripts/build-heavy-fixture.mjs "$work/heavy-10y.db"
  PF_PERF=1 pnpm --filter mobile exec expo prebuild -p android --no-install
  mv "$work/heavy-10y.db" "$fixture_asset"
  staged_fixture=true
  (
    cd apps/mobile/android
    PF_PERF=1 ./gradlew assembleRelease "-PreactNativeArchitectures=$abi" --max-workers=6 -Dorg.gradle.jvmargs=-Xmx3g
  )
  apk=apps/mobile/android/app/build/outputs/apk/release/app-release.apk
fi
tools/scripts/release-permissions.sh "$apk" --perf

"${device[@]}" install -r "$apk"
# The perf package owns only this disposable fixture. A normal app install is independent.
"${device[@]}" shell pm clear "$app" | tr -d '\r' | grep -qx Success

launch() {
  local phase=$1 deadline=$((SECONDS + 180)) start log pid
  "${device[@]}" shell am force-stop "$app"
  start=$("${device[@]}" shell am start -W -n "$app/.MainActivity" | tr -d '\r')
  if ! grep -qx 'Status: ok' <<< "$start"; then
    printf '%s\n' "$start" >&2
    return 1
  fi
  while (( SECONDS < deadline )); do
    pid=$("${device[@]}" shell pidof "$app" | tr -d '\r') || true
    if [[ -n "$pid" ]]; then
      log=$("${device[@]}" logcat -d --pid="$pid" -v brief -s ReactNativeJS:I)
      if [[ $log == *'PF_PERF failed'* ]]; then
        printf '%s\n' "$log" >&2
        return 1
      fi
      if [[ $log == *'PF_PERF done'* ]]; then
        printf '%s\n' "$log" | sed -nE 's/^.*PF_PERF ([a-z_]+) ([0-9.]+).*$/\1\t\2/p' > "$work/$phase.tsv"
        return
      fi
    fi
    sleep 1
  done
  echo "Timed out waiting for performance markers during $phase" >&2
  printf '%s\n' "${log:-}" >&2
  return 1
}

launch setup
if ! awk '$1 == "fixture_ready" && $2 == 100000 {found = 1} END {exit !found}' "$work/setup.tsv"; then
  echo 'Expected an integrity-checked 100,000-entry fixture marker.' >&2
  exit 1
fi
echo 'Fixture ready: 100,000 entries in an encrypted SQLite database'
for run in {1..10}; do
  launch "run-$run"
  echo "Completed cold process run $run/10"
done

summarize() {
  local gate=$1 label=$2 metric=$3 expected=$4 file="$work/stats.tsv"
  awk -v metric="$metric" '$1 == metric {print $2}' "$work"/run-*.tsv | sort -g > "$file"
  awk -v gate="$gate" -v label="$label" -v expected="$expected" '
    { sample[NR] = $1 }
    END {
      if (NR != expected) {
        printf "%s %s: expected %d samples, got %d\n", gate, label, expected, NR > "/dev/stderr"
        exit 1
      }
      printf "%s\t%s\t%d\t%.2f\t%.2f\t%.2f\n", gate, label, NR, sample[int((50 * NR + 99) / 100)],
        sample[int((90 * NR + 99) / 100)], sample[NR]
    }' "$file"
}

printf '\nGate\tStorage workload\tSamples\tp50 ms\tp90 ms\tMax ms\n'
summarize G-PERF-01 'SQLCipher open, migration check and Home balance read' storage_ready_ms 10
summarize G-PERF-02 'Expense build and atomic commit' save_ms 30
summarize G-PERF-03 'Indexed Activity page, 50 recent entries' activity_page_ms 30
summarize G-PERF-04 'Cached 12-month category report' report_ms 30
summarize G-PERF-04 'Ranked full-text search, first 50 results' search_ms 30
printf '\nG-PERF-01 interactive Home and G-PERF-02 UI confirmation await data-backed screens.\n'
printf 'G-PERF-03 scroll frames and G-PERF-06 scrolling PSS await data-backed Activity.\n'
printf 'G-PERF-05 backup and restore await the recovery flow.\n'
if [[ -n "${PF_RELEASE_APK:-}" ]]; then
  actual_abis=$(unzip -Z -1 "$PF_RELEASE_APK" | awk -F/ '$1 == "lib" && $3 ~ /\.so$/ {print $2}' | sort -u)
  if [[ "$actual_abis" != "$abi" ]]; then
    echo "Expected a release APK for $abi only, found: $actual_abis" >&2
    exit 1
  fi
  tools/scripts/release-permissions.sh "$PF_RELEASE_APK"
  printf 'G-PERF-06 release APK (%s): %s bytes (target <= 35000000)\n' "$abi" "$(wc -c < "$PF_RELEASE_APK")"
else
  printf 'G-PERF-06 release APK size requires PF_RELEASE_APK.\n'
fi
printf '\nRun\tMarker\tValue\n'
for run in {1..10}; do
  awk -v run="$run" '$1 != "done" {print run "\t" $0}' "$work/run-$run.tsv"
done
