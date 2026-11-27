/**
 * @pf/db: SQLite adapter implementing @pf/core ports: migrations, repositories and query implementations (hand-written SQL, D-021).
 * Drivers are separate entry points so this index stays free of platform imports:
 *   - `@pf/db/node`: `node:sqlite` (tests, recovery CLI)
 *   - `@pf/db/expo`: expo-sqlite + SQLCipher (device)
 * Owner feature: F-PLAT-05 (docs/features.md#f-plat-05). Schema: docs/data-model.md.
 */
export { MIGRATIONS } from './migrations/migration';
export type { Migration } from './migrations/migration';
export { migrateDatabase } from './migrations/runner';
export type { MigrationOptions, MigrationResult } from './migrations/runner';
export { createLedgerRepository } from './repositories/ledger-repository';
