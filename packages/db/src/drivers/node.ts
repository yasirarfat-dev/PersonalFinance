import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import type { SqlDriver, SqlExecutor, SqlRow, SqlValue } from '@pf/core';

import { serializeConnection } from './serialize-connection';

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
    executeScript(sql) {
      db.exec(sql);
      return Promise.resolve();
    },
  };

  return serializeConnection(executor, () => {
    db.close();
    return Promise.resolve();
  });
}

function toInput(params: readonly SqlValue[]): SQLInputValue[] {
  return [...params];
}
