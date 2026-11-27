# CLAUDE.md: entry point for every session

**PersonalFinance** (`app.personal.finance`) is an Android-first, open-source (GPL-3.0-or-later), offline-first React Native app: a
private financial memory people can trust for decades. It has no account, no backend and no INTERNET permission in release builds. Recovery is
done through encrypted backup files the user controls.

**Status** M0 Foundation. The current task is in [`docs/now.md`](docs/now.md).

## Document ownership map (one fact, one home)

| Question | File |
|---|---|
| Why does this exist, who for, which principles are non-negotiable? | [docs/vision.md](docs/vision.md) |
| Journeys, screens, navigation, tone, accessibility commitments, scope? | [docs/product.md](docs/product.md) |
| What counts as spending? Rounding, FX, invariants, worked examples? | [docs/financial-rules.md](docs/financial-rules.md) |
| Which features, priorities, ACs, impl/verify state, evidence? | [docs/features.md](docs/features.md) |
| What order, what is in R1, which gates per milestone? | [docs/roadmap.md](docs/roadmap.md) |
| Modules, layers, ports, flows, build variants? | [docs/architecture.md](docs/architecture.md) |
| Which libraries and versions, and why? | [docs/tech-stack.md](docs/tech-stack.md) |
| Tables, indexes, caches, migrations? | [docs/data-model.md](docs/data-model.md) |
| Keys, app lock, backup/restore, status UX, failure cases? | [docs/security-and-recovery.md](docs/security-and-recovery.md) |
| Backup/export byte formats, reading data without the app? | [docs/data-formats.md](docs/data-formats.md) |
| Tokens, amount display, keypad, components? | [docs/design-system.md](docs/design-system.md) |
| Owner rules for the interface and app experience? | [docs/memory/ui-and-experience.md](docs/memory/ui-and-experience.md) |
| Code, test, i18n, git, PR and ADR conventions? | [docs/conventions.md](docs/conventions.md) |
| Test strategy, release gates and thresholds, evidence rules? | [docs/verification.md](docs/verification.md) |
| Decisions (D), assumptions (A), owner questions (Q)? | [docs/decisions.md](docs/decisions.md) |
| Platform facts with sources, open spikes (R)? | [docs/research.md](docs/research.md) |
| **What am I doing right now?** | [docs/now.md](docs/now.md) |
| Requests not yet triaged? | [docs/queue.md](docs/queue.md) |
| What happened on a given day, with checks and results? | [docs/implementation_log/](docs/implementation_log/) |

## Reading order

1. This file → 2. `docs/now.md` → 3. the **active feature** in `docs/features.md` (its ACs and dependencies) → 4. only the doc sections
   that feature and now.md link to → 5. `docs/financial-rules.md` **before touching any money logic** → 6. `docs/security-and-recovery.md`
   before touching keys, lock, backup or restore.

<a id="continue"></a>
## When the owner says "continue" (or the session resumes)

1. **Read** this file and `docs/now.md`.
2. **Reconcile the checkpoint with the working tree.** The previous session may have died mid-task.
   - Run `git status --short`, `git diff --stat`, `git log --oneline -5`, and read the newest `docs/implementation_log/*.md` entry.
   - If the tree matches now.md, carry on.
   - If there are **changes now.md doesn't describe**, they come from an interrupted session. Read them. Keep them if they are coherent with the active task
     and pass checks; otherwise move them aside with `git stash push -m "interrupted <date>"` (**never discard unread work**). Log what you
     found and decided, then correct now.md.
   - **Re-run the "last verified result" command** before trusting it. If it now fails, the task is not done: mark any affected feature
     `regressed`/`unverified`.
3. **Triage `docs/queue.md`:** handle `new` items that affect the active task. Otherwise leave them for their milestone.
4. **Do the exact next action** in now.md. Work only on authorized tasks (now.md, or the next task in roadmap.md order whose dependencies
   are verified). Anything else goes to the queue.
5. **Checkpoint:** update now.md whenever something meaningful changes (a file set is complete, tests go green, a blocker is found, a decision is made).

If now.md is missing or unreadable, rebuild it from roadmap.md (the first task not `verified` in features.md whose dependencies are verified)
and the latest log entry, and say that you did.

## Handoff checklist (before stopping, or when context runs low)

- [ ] `docs/now.md`: active task, files, last verified result (exact command and outcome), unfinished work, blockers, **exact next action**
- [ ] `docs/features.md`: impl and verify states updated. `verified` **only** with an evidence link (`docs/evidence/<ID>/<date>/` plus a log entry)
- [ ] `docs/implementation_log/<today>.md`: what changed, commands run, results (pass/fail with output), remaining risks
- [ ] New owner requests captured in `docs/queue.md`, decisions in `docs/decisions.md`, new platform facts in `docs/research.md`
- [ ] Docs that describe changed behaviour are updated in the same change (one home per fact; link, don't copy)

## House rules

- **Never mark a feature `verified` without linked evidence**, and never call something done without running its verification.
- **Money:** integer minor units, no floats, half-even rounding, invariants I1–I8 ([financial-rules.md](docs/financial-rules.md)). If code and
  that file disagree, stop and resolve it through a decision entry.
- **Privacy:** never add `INTERNET` or any new permission, analytics, crash reporting, OTA updates, Play Services or Firebase to release builds without a
  decision entry approved by the owner (D-002, D-019, D-024).
- **Formats:** never change the schema without a migration plus fixtures. Never change the backup format without bumping `format_version` and keeping old readers.
- **Dependencies:** use the latest stable version via `pnpm expo install` for Expo packages, pin exact versions, and follow the tech-stack.md checklist.
- **Machine:** WSL with machine-wide toolchains. Gradle is capped (Xmx3g, 6 workers): run **one heavy build or test suite at a time**. adb uses the Windows
  adb server, so use whatever device `adb devices` shows. Don't install per-project toolchains or use `npx` for global CLIs.
- **Git:** commit **only when the owner asks**. Use conventional commits with feature IDs. Never force-push, rewrite published history or delete remote branches.
- **Questions:** if a choice is the owner's to make (product scope, privacy, naming, money semantics), record a Q in decisions.md and continue with
  the documented default. Block only when no safe default exists.
