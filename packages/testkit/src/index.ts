/**
 * @pf/testkit: deterministic fixture generator (seeds `small-01`, `rec-01`, `heavy-10y`), golden examples from
 * financial-rules.md (golden/ex1…ex11), fakes for every @pf/core port, and port contract suites.
 * Owner feature: F-PLAT-06 (docs/features.md#f-plat-06). Imported only by tests and tools (dependency-cruiser).
 */
export { createFixedClock, createSequentialIds } from './fakes';
export { runLedgerRepositoryContract } from './ledger-repository-contract';
export { createLedgerFixture, heavy10y } from './ledger-fixture';
