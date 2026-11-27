/**
 * A forward-only migration (data-model.md § Migrations, D-021). The runner (F-PLAT-05.AC4) applies pending migrations in one
 * transaction, verifies checksums of applied ones, takes a pre-migration snapshot (F-BAK-07) and refuses to open a newer schema (G-MIG-03).
 */
export interface Migration {
  /** Monotonic schema version, starting at 1 for `0001`. Never reused or edited after release; add a new one instead. */
  readonly version: number;
  readonly name: string;
  readonly sql: string;
}

/** Registered migrations in order. `0001` (the M0/M1 tables from data-model.md) is added by F-PLAT-05. */
export const MIGRATIONS: readonly Migration[] = [];
