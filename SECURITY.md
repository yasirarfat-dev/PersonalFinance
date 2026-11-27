# Security policy

## Reporting a vulnerability

Please report vulnerabilities **privately** using GitHub's *Report a vulnerability* button (Security → Advisories) on this repository.
Do not open a public issue for security problems, and never include real financial data or Recovery Keys in a report.

We aim to acknowledge reports within 7 days and to agree on a disclosure timeline with you.

## Supported versions

Before the first release (R1), only the `main` branch is supported. After R1, the latest released version is supported. Fixes are released as
new versions; this project never ships remote code updates.

## Scope

In scope:
- The app's handling of data at rest (SQLCipher, key management, app lock).
- The backup and restore pipeline and the backup file format.
- Exported files.
- The recovery CLI.
- Any way data could leave the device without the user's action.

The threat model, including what is deliberately out of scope (for example a rooted or compromised operating system), is in
[docs/security-and-recovery.md](docs/security-and-recovery.md#threat-model-and-trust-boundaries).

## Our commitments

- **No backdoor and no key escrow.** The project cannot decrypt user backups or recover a lost Recovery Key.
- **Release builds have no internet permission** and contain no analytics or crash-reporting SDKs.
- Formats and cryptography are documented in [docs/data-formats.md](docs/data-formats.md) so that anyone can audit them.
