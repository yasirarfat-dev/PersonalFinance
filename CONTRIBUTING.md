# Contributing

Thank you for helping build a finance app people can trust. This file covers *how to contribute*. The rules themselves live in the linked
documents, so please read those rather than relying on copies here.

## Before you start

1. Read [CLAUDE.md](CLAUDE.md) for the documentation map, and [docs/vision.md](docs/vision.md) for the non-negotiables (offline, no account,
   no internet permission, no telemetry, open formats).
2. Find or propose the work:
   - **Bugs:** open an issue with steps, expected and actual behaviour, app version, and Android version. Never attach real financial data; use
     the redacted diagnostics export.
   - **Features and changes:** open an issue. Maintainers capture it in [docs/queue.md](docs/queue.md) and link it to a feature ID in
     [docs/features.md](docs/features.md) or a decision in [docs/decisions.md](docs/decisions.md).
   - Changes to money semantics, data formats, permissions or privacy need a decision entry first ([conventions.md § Decision records](docs/conventions.md#decision-records-adrs)).

## Development

- **Toolchain and versions:** [docs/tech-stack.md](docs/tech-stack.md). **Code, test, i18n and accessibility rules:** [docs/conventions.md](docs/conventions.md).
- **Run all checks before pushing:** `pnpm check`. A change to money logic must keep the property and golden suites green
  ([docs/verification.md](docs/verification.md)).
- **Branch:** `<type>/<F-ID>-<slug>`. **Commits:** Conventional Commits with feature IDs, signed off with `git commit -s`
  ([Developer Certificate of Origin](https://developercertificate.org/)).
- **Pull requests:** fill in the template checklist. Update `docs/features.md` states. A feature becomes `verified` only with linked evidence.

## Translations

User-visible text lives in `packages/i18n/locales/<language>/`. Native speakers reviewing a language are especially welcome.
See [conventions.md § i18n](docs/conventions.md#i18n).

## Licence

By contributing, you agree that your contributions are licensed under [GPL-3.0-or-later](LICENSE).
