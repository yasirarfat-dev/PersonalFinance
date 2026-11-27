# Queue: incoming requests

> Owns: requests made in conversation (or issues) **before they are lost**, and each one's disposition. Capture first, triage
> second. Decisions go to [decisions.md](decisions.md), features to [features.md](features.md), sequencing to [roadmap.md](roadmap.md).

## How to use

1. **Capture immediately** when the owner asks for something that isn't the current task: a new `RQ-NNN` row with the date and the request,
   verbatim if short, faithfully summarized if long (quote the key phrases).
2. **Triage** (at the next checkpoint or during "continue" step 3). Set the status and link the outcome:
   - `new`: captured, not yet assessed
   - `accepted → F-…/M…`: became or changed a feature or milestone
   - `decided → D-…`: answered by a decision
   - `question → Q-…`: needs the owner
   - `done`: fully handled (link evidence or the log)
   - `declined`: with the reason (e.g. conflicts with a non-negotiable in vision.md), and the owner informed
3. Never silently drop or reinterpret a request. If it conflicts with an earlier decision, say so and record a Q.

## Requests

| ID | Date | Request | Status | Outcome |
|---|---|---|---|---|
| RQ-001 | 2026-11-18 | Plan an Android-first, open-source, offline-first React Native personal finance app; inspect the repo; create product, features, architecture, security-and-recovery, roadmap, CLAUDE.md, now, queue and implementation-log docs; **stop after documentation**; leave now.md on the first actionable task | done | This doc set; [log 2026-11-18](implementation_log/2026-11-18.md) |
| RQ-002 | 2026-11-18 | Pasted brief "Act as founding product designer and principal engineer…": the five questions; life-stage personas; first-5-min/normal-week/3-month-return journeys; explainable numbers with worked examples (wallet transfer + fee, partial refund, card repayment, personal→business); worldwide realities (bKash, cash, a11y, low-end); observable trust; recovery as a feature; measurable gates; resumable agent workflow | done | vision.md, product.md, financial-rules.md, security-and-recovery.md, verification.md, CLAUDE.md |
| RQ-003 | 2026-11-18 | "Create product vision, architecture, stacks, etc. — all necessary documentation files… enterprise grade, best software engineering practices and conventions, modular, extendible, continuously evolving, good initial setups" | accepted → F-PLAT-01, F-PLAT-02 | vision.md, architecture.md, tech-stack.md, conventions.md, data-model.md, design-system.md; the setup itself is M0-T1/T2 |
| RQ-004 | 2026-11-18 | Licence: GPL-3.0-or-later | decided → D-001 | LICENSE |
| RQ-005 | 2026-11-18 | No INTERNET permission in v1 | decided → D-002 | G-PRIV-01 |
| RQ-006 | 2026-11-18 | "All major languages supported, initially English, Bengali, Hindi and Spanish and a few other major European languages" | decided → D-003; question → Q-02 | F-L10N-01, F-L10N-04 |
| RQ-007 | 2026-11-18 | (Derived) Code of conduct for the public repo | question → Q-04 | — |
| RQ-008 | 2026-11-18 | Test device: "my phone connected sometimes, sometimes the emulator — doesn't have to be documented, we dynamically adapt" | decided → D-004 | verification.md § Reference profile |
| RQ-009 | 2026-11-18 | "Play Store package name is app.personal.finance" | decided → D-025 | architecture.md § Build variants, F-PLAT-01.AC3 |
| RQ-010 | 2026-11-18 | "All the features anybody will need, full-fledged, the most robust app; SQLite DB; all the latest packages" | accepted → features.md (full register M1–M5 + backlog), D-009, tech-stack.md § Version policy | R1 stays the smallest trustworthy release; the rest is sequenced in roadmap.md |
| RQ-011 | 2026-11-26 | "Get the app scaffolding ready and then we'll hand over the project to codex… install or enqueue all the necessary packages… enterprise grade… UI super attractive, intuitive and tasteful and most importantly functional… modular domain-driven, extensible, future-proof, secure" | accepted → M0-T1 (F-PLAT-01) | Workspace, packages, app shell, tooling, `AGENTS.md` for Codex; packages installed or queued in [tech-stack.md](tech-stack.md#installed); [log 2026-11-26](implementation_log/2026-11-26.md) |
| RQ-012 | 2026-11-26 | "There should be 5 bottom navigation buttons, otherwise it'll look odd… the hoisted + button should be in the middle center… something on right of it between + and more" | decided → D-031 | Plan tab shown from R1; `apps/mobile/src/features/plan` |
| RQ-013 | 2026-11-26 | Remove the emulator PIN so the app can be verified | done | Cleared on `Medium_Phone_API_37.0`. [Log](implementation_log/2026-11-26.md) |
| RQ-014 | 2026-11-26 | Continue from Claude Code's handoff and make the app UI look like an “iOS enterprise grade application” | decided → D-033 | Apply to the shell now and use the shared design system for future screens |
| RQ-015 | 2026-11-26 | Compact and continue when the context window reaches 100k–150k tokens | accepted | Keep [now.md](now.md) current before compacting or resuming |
| RQ-016 | 2026-11-26 | Continue with the connected phone available for testing | done | [Release shell smoke](evidence/F-PLAT-01/2026-11-26/phone-release/) and [Hermes money matrix](evidence/F-PLAT-03/2026-11-26/) |
| RQ-017 | 2026-11-27 | Save standing rules in `docs/memory` for a smooth, tasteful iOS-inspired UI, Twitter-style light and dark, and a useful, convenient, robust enterprise-quality experience | done | [UI and app experience rules](memory/ui-and-experience.md) |
| RQ-018 | 2026-11-27 | Use the emulator for this continuation | done | [API 37 release smoke](evidence/F-PLAT-01/2026-11-27/) |
| RQ-019 | 2026-11-27 | Commit the work, create a public GitHub repo named PersonalFinance and push to it | decided → D-034 | [Public repository](https://github.com/yasirarfat-dev/PersonalFinance) |
| RQ-020 | 2026-11-27 | Install the latest app on the connected phone at the end | done | [Standard arm64 release installed and launched](evidence/F-PLAT-06/2026-11-27/phone-release.txt) |
