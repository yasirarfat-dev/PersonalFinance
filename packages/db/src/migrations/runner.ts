import type { SqlDriver, SqlExecutor } from '@pf/core';

import { MIGRATIONS, type Migration } from './migration';

export interface MigrationOptions {
  readonly sha256: (sql: string) => Promise<string>;
  readonly now: () => number;
  /** Capture the old committed database from a separate connection, while this runner holds the writer lock. */
  readonly snapshot: (fromVersion: number, toVersion: number) => Promise<void>;
}

export interface MigrationResult {
  readonly status: 'ready' | 'newer_schema';
  readonly version: number;
}

interface MigrationRecord {
  readonly [column: string]: string | number;
  readonly version: number;
  readonly name: string;
  readonly checksum: string;
}

/** F-PLAT-05.AC4. An uninitialized database has no data to snapshot. */
export async function migrateDatabase(
  db: SqlDriver,
  options: MigrationOptions,
  migrations: readonly Migration[] = MIGRATIONS,
): Promise<MigrationResult> {
  for (const [index, migration] of migrations.entries()) {
    if (migration.version !== index + 1) throw new Error('SQLite migrations must be consecutive and ordered');
  }
  const latest = migrations.length;
  const openedVersion = await versionOf(db);
  if (openedVersion > latest) {
    await db.executeScript('PRAGMA query_only = ON');
    return { status: 'newer_schema', version: openedVersion };
  }

  const records = await Promise.all(
    migrations.map(async ({ sql, name, version }) => {
      const checksum = await options.sha256(sql);
      if (!/^[a-f0-9]{64}$/.test(checksum)) throw new Error('Expected a lowercase SHA-256 digest for a migration');
      return { name, version, sql, checksum };
    }),
  );

  return db.transaction(
    async (tx) => {
      const version = await versionOf(tx);
      if (version > latest) {
        await tx.executeScript('PRAGMA query_only = ON');
        return { status: 'newer_schema', version };
      }
      if (version > 0) {
        const applied = await tx.query<MigrationRecord>(
          'SELECT version, name, checksum FROM schema_migrations ORDER BY version',
        );
        if (
          applied.length !== version ||
          applied.some(
            (record, i) =>
              record.version !== records[i]?.version ||
              record.name !== records[i].name ||
              record.checksum !== records[i].checksum,
          )
        ) {
          throw new Error('SQLite migration history does not match the bundled migrations');
        }
      }
      if (version === latest) return { status: 'ready', version };

      const existing = await tx.query("SELECT 1 FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' LIMIT 1");
      if (version > 0 || existing.length > 0) await options.snapshot(version, latest);
      await tx.executeScript(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY, name TEXT NOT NULL, checksum TEXT NOT NULL, applied_at INTEGER NOT NULL
    ) STRICT`);

      for (const { version: applying, sql, name, checksum } of records.slice(version)) {
        await tx.executeScript(sql);
        await tx.execute('INSERT INTO schema_migrations VALUES (?, ?, ?, ?)', [
          applying,
          name,
          checksum,
          options.now(),
        ]);
      }
      const integrity = await tx.query<{ integrity_check: string }>('PRAGMA integrity_check');
      const violations = await tx.query('PRAGMA foreign_key_check');
      if (integrity.length !== 1 || integrity[0]?.integrity_check !== 'ok' || violations.length > 0) {
        throw new Error('SQLite integrity checks failed after migration');
      }
      await tx.executeScript(`PRAGMA user_version = ${String(latest)}`);
      return { status: 'ready', version: latest };
    },
    { fullSync: true },
  );
}

async function versionOf(db: SqlExecutor): Promise<number> {
  const result = (await db.query<{ user_version: number }>('PRAGMA user_version'))[0]?.user_version;
  if (result === undefined || !Number.isInteger(result) || result < 0) throw new Error('Invalid SQLite schema version');
  return result;
}
