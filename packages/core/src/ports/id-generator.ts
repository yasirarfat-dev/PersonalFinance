import type { Uuid } from '@pf/ledger';

/** UUIDv7 generator (data-model.md § Identifiers). Seeded in tests for determinism. */
export interface IdGenerator {
  next(): Uuid;
}
