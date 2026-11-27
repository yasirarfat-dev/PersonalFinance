import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { URL } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

import { createNodeSqliteDriver } from '../drivers/node';

import { MIGRATIONS, type Migration } from './migration';
import { migrateDatabase } from './runner';

const sha256 = (sql: string) => Promise.resolve(createHash('sha256').update(sql).digest('hex'));
const newOptions = () => ({ sha256, now: () => 1, snapshot: vi.fn(() => Promise.resolve()) });
const second = { version: 2, name: 'extra', sql: 'CREATE TABLE extra (value TEXT) STRICT;' } satisfies Migration;

const tables = [
  'accounts',
  'backup_events',
  'balance_cache',
  'books',
  'commodities',
  'entries',
  'entry_revisions',
  'entry_tags',
  'monthly_totals',
  'payees',
  'postings',
  'rates',
  'schema_migrations',
  'settings',
  'tags',
];

describe('F-PLAT-05.AC1 migration 0001', () => {
  it('bundles the exact migration files for the Expo and Node runtimes', () => {
    const directory = new URL('../../migrations/', import.meta.url);
    const paths = readdirSync(directory)
      .filter((name) => /^\d{4}_\w+\.sql$/.test(name))
      .sort();
    expect(MIGRATIONS.map(({ version, name }) => `${String(version).padStart(4, '0')}_${name}.sql`)).toEqual(paths);
    for (const [index, filename] of paths.entries()) {
      expect(MIGRATIONS[index]?.sql).toBe(readFileSync(new URL(filename, directory), 'utf8'));
    }
  });

  it('creates the core strict tables, foreign keys, indexes and FTS5', async () => {
    const db = createNodeSqliteDriver();
    try {
      const options = newOptions();
      await expect(migrateDatabase(db, options)).resolves.toEqual({ status: 'ready', version: 1 });
      const schema = await db.query<{ name: string }>(
        "SELECT name FROM pragma_table_list WHERE type = 'table' AND strict = 1 ORDER BY name",
      );
      expect(schema.map(({ name }) => name)).toEqual([...tables].sort());
      expect(
        await db.query(
          "SELECT name FROM sqlite_schema WHERE name IN ('ix_entries_book_date', 'ix_postings_account_date', 'entries_fts')",
        ),
      ).toHaveLength(3);
      await expect(
        db.execute(
          "INSERT INTO entries(id,book_id,date,kind,source,revision,created_offset_min,created_at,updated_at) VALUES ('e','b','2026-01-01','expense','manual',1,0,0,0)",
        ),
      ).rejects.toThrow(/foreign key/i);
      expect(options.snapshot).not.toHaveBeenCalled();
    } finally {
      await db.close();
    }
  });
});

describe('F-PLAT-05.AC4 migration history and safety', () => {
  it('takes a snapshot before modifying existing data and serializes simultaneous upgrades', async () => {
    const db = createNodeSqliteDriver();
    try {
      const options = newOptions();
      await migrateDatabase(db, options);
      await db.execute("INSERT INTO settings VALUES ('hello', '1', 1, 1)");
      await Promise.all([
        migrateDatabase(db, options, [...MIGRATIONS, second]),
        migrateDatabase(db, options, [...MIGRATIONS, second]),
      ]);
      expect(options.snapshot).toHaveBeenCalledExactlyOnceWith(1, 2);
      expect(await db.query('SELECT value FROM settings')).toEqual([{ value: '1' }]);
      expect(await db.query('PRAGMA user_version')).toEqual([{ user_version: 2 }]);
    } finally {
      await db.close();
    }
  });

  it('keeps the old schema on snapshot failure and rolls back every pending step on SQL failure', async () => {
    const db = createNodeSqliteDriver();
    try {
      const options = newOptions();
      await db.executeScript('PRAGMA synchronous = NORMAL');
      await migrateDatabase(db, options);
      options.snapshot.mockRejectedValueOnce(new Error('snapshot unavailable'));
      await expect(migrateDatabase(db, options, [...MIGRATIONS, second])).rejects.toThrow('snapshot unavailable');
      const broken = { version: 3, name: 'broken', sql: 'CREATE TABLE bad (id TEXT) STRICT; MISSING STATEMENT' };
      await expect(migrateDatabase(db, options, [...MIGRATIONS, second, broken])).rejects.toThrow(/syntax error/);
      expect(await db.query("SELECT name FROM sqlite_schema WHERE name IN ('extra', 'bad')")).toEqual([]);
      expect(await db.query('SELECT version FROM schema_migrations')).toEqual([{ version: 1 }]);
      expect(await db.query('PRAGMA user_version')).toEqual([{ user_version: 1 }]);
      expect(await db.query('PRAGMA synchronous')).toEqual([{ synchronous: 1 }]);
    } finally {
      await db.close();
    }
  });

  it('rejects a rewritten migration checksum and blocks writes against a newer database', async () => {
    const db = createNodeSqliteDriver();
    try {
      const options = newOptions();
      await migrateDatabase(db, options, [...MIGRATIONS, second]);
      await expect(migrateDatabase(db, options, [...MIGRATIONS, { ...second, sql: 'SELECT 1;' }])).rejects.toThrow(
        /migration history/,
      );
      await expect(migrateDatabase(db, options)).resolves.toEqual({ status: 'newer_schema', version: 2 });
      await expect(db.execute("INSERT INTO extra VALUES ('new data')")).rejects.toThrow(/readonly/i);
      expect(await db.query('SELECT value FROM extra')).toEqual([]);
    } finally {
      await db.close();
    }
  });
});
