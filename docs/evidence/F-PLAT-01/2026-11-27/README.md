# Release shell smoke on the Android emulator

The API 37 x86_64 emulator, `emulator-5554`, ran the existing release APK. The flow opened Home, Activity, Plan, More and
the transaction preview, then dismissed the preview. Maestro passed in 36 seconds.

```sh
maestro --device emulator-5554 test -e APP_ID=app.personal.finance apps/mobile/e2e/flows/smoke-tab-shell.yaml
```

[JUnit report](junit.xml) · [Maestro output](maestro.txt) · [Home screenshot](home.png)
