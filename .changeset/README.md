# Changesets

Run `pnpm exec changeset` for a change that belongs in a release changelog. Include `mobile` when it affects the Android app. Run
`pnpm exec changeset version` to prepare a release, then `pnpm install --lockfile-only` to update workspace versions in the lockfile.
Expo reads the app version from `apps/mobile/package.json` and uses it to compute the Android version code.
