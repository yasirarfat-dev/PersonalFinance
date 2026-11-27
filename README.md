# PersonalFinance

**A private financial memory you can trust for decades.** An open-source, offline-first personal finance app for Android.

> **Status: pre-alpha, M0 Foundation.** The workspace and app shell are scaffolded; the ledger, storage and backups are being built. See
> [the roadmap](docs/roadmap.md) and [docs/now.md](docs/now.md).

It answers five everyday questions in plain language:

1. What do I have?
2. Where did it go?
3. What do I owe?
4. What can I safely spend before my next income?
5. If I lose my phone today, can I get my records back?

## What makes it different

- **No account, no server, and no internet permission.** You can check that last one yourself in Android's app info screen.
- **Fast and forgiving.** Record a cash expense in seconds. Fix anything later, with full history.
- **Every number explains itself.** Tap any balance or total to see the transactions and assumptions behind it.
- **Real life, worldwide.** Cash, bank accounts, mobile wallets such as bKash, cards, loans, several currencies, separate business books.
  Launching in English, Bengali, Hindi, Spanish, French, German and Portuguese. Built for screen readers, large text and low-end phones.
- **Recovery you can prove.** Encrypted backups go to a folder you choose (for example Google Drive). The app tells you when a backup was last
  *completed* and when it was last *verified by a test restore*. The backup format is open and readable with standard tools
  ([how](docs/data-formats.md#read-your-data-without-this-app)).

## Documentation

Start with [CLAUDE.md](CLAUDE.md), the entry point and map of every document. Key reading:
[vision](docs/vision.md) · [product](docs/product.md) · [financial rules](docs/financial-rules.md) · [features](docs/features.md) ·
[architecture](docs/architecture.md) · [security & recovery](docs/security-and-recovery.md) · [roadmap](docs/roadmap.md).

## Developing

Requirements: Node 26 (`.nvmrc`), pnpm 10, JDK 17 and the Android SDK (platform 36) for native builds.

```sh
pnpm install
pnpm check                      # typecheck, lint, format, boundaries, tests, i18n coverage
pnpm mobile prebuild            # generate apps/mobile/android (never committed)
pnpm mobile android             # build and run the debug app on a connected device or emulator
```

Agents (Claude Code, Codex): start at [CLAUDE.md](CLAUDE.md) and [AGENTS.md](AGENTS.md).

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md). To report vulnerabilities, see [SECURITY.md](SECURITY.md).

## Licence

[GPL-3.0-or-later](LICENSE).
