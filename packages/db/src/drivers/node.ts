import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import type { SqlDriver, SqlExecutor, SqlRow, SqlValue } from '@pf/core';

/** `node:sqlite` implementation of the SqlDriver port, used by tests and the recovery CLI. */
export function createNodeSqliteDriver(path = ':memory:'): SqlDriver {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON');

  const executor: SqlExecutor = {
    execute(sql, params = []) {
      const result = db.prepare(sql).run(...toInput(params));
      return Promise.resolve({ changes: Number(result.changes) });
    },
    query<Row extends SqlRow = SqlRow>(sql: string, params: readonly SqlValue[] = []) {
      // node:sqlite returns plain objects keyed by column name; the caller's Row type documents the expected shape.
      return Promise.resolve(db.prepare(sql).all(...toInput(params)) as unknown as readonly Row[]);
    },
  };

  let inTransaction = false;
  return {
    ...executor,
    async transaction(work) {
      if (inTransaction) throw new Error('Nested transactions are not supported; compose work inside one transaction.');
      inTransaction = true;
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = await work(executor);
        db.exec('COMMIT');
        return result;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      } finally {
        inTransaction = false;
      }
    },
    close() {
      db.close();
      return Promise.resolve();
    },
  };
}

function toInput(params: readonly SqlValue[]): SQLInputValue[] {
  return [...params];
}
