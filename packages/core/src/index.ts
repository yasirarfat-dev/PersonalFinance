/**
 * @pf/core: the application layer. Use cases (commands and queries), ports, unit of work, change bus,
 * health-check and backup/restore orchestration. Imports @pf/ledger and @pf/money only; never db, backup, React or Expo.
 *
 * Commands are verbs (`recordExpense`, `recordTransfer`, …), each one SQLite transaction.
 * Queries are `get…`/`list…`/`explain…` with declared dependencies for ChangeBus invalidation.
 * Port shapes here are first drafts: the owning feature/spike finalises each (see the file header).
 */
export { createChangeBus } from './change-bus';
export type { ChangeBus, ChangeListener, ChangeSet } from './change-bus';
export type * from './ports';
export { calculateSafeToSpend, estimateRunway } from './forecast';
