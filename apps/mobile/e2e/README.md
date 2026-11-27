# E2E flows (Maestro)

Journeys J1, J2, J3, J8 and J10 plus backup and restore flows live in `flows/` (docs/verification.md § Test strategy).
Maestro is a machine-wide CLI (`~/.maestro`, never npx; see docs/tech-stack.md). Flows run against whichever device `adb devices` shows,
and the APP_ID env var selects debug (`app.personal.finance.debug`) or release (`app.personal.finance`).
Selectors use visible English text and accessibility labels, the same names TalkBack reads.

The smoke flow keeps installed app data and saves a screenshot for each tab and the transaction sheet. For debug, start Metro and
configure the emulator's bundle host first. See [AGENTS.md](../../../AGENTS.md#daily-dev-loop-debug-build--metro-pf-28).
