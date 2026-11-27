# Physical Android release smoke

Samsung Galaxy A07 (SM-A075F), Android 17 (API 37), arm64-v8a. The release APK from the
[F-PLAT-02 split build](../../../F-PLAT-02/2026-11-26/) installed for Android's primary user using
`adb install --user 0 -r`. APK SHA-256: `fe09c38edfbc02f3d2b7ec4399771612fc0ada27ff4796e2d03fcde90ab7ce70`.

The release launched cold and Maestro ran
`maestro --device <adb serial> test -e APP_ID=app.personal.finance apps/mobile/e2e/flows/smoke-tab-shell.yaml`.
The flow passed in 29 seconds. It launched Home, selected Activity, Plan and More, then opened and closed the native
transaction sheet. Visual inspection of Home and capture confirmed readable titles and sheet content above Samsung's
navigation bar. The release was left open on Home.

[Maestro output](maestro.txt) · [JUnit report](junit.xml) · [Implementation log](../../../../implementation_log/2026-11-26.md#codex-continuation-for-m0-t3-and-physical-device-checks)
