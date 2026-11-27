import { DatabaseSync, type SQLInputValue, type StatementSync } from 'node:sqlite';

import type { SqlDriver, SqlExecutor, SqlRow, SqlValue } from '@pf/core';

import { serializeConnection } from './serialize-connection';

/** `node:sqlite` implementation of the SqlDriver port, used by tests and the recovery CLI. */
export function createNodeSqliteDriver(path = ':memory:'): SqlDriver {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON');

  // Repeated ledger writes use a small, stable set of SQL statements. Bound the cache for ad-hoc queries.
  const statements = new Map<string, StatementSync>();
  function prepare(sql: string): StatementSync {
    const cached = statements.get(sql);
    if (cached !== undefined) return cached;
    const statement = db.prepare(sql);
    if (statements.size === 64) statements.clear();
    statements.set(sql, statement);
    return statement;
  }

  const executor: SqlExecutor = {
    execute(sql, params = []) {
      const result = prepare(sql).run(...toInput(params));
      return Promise.resolve({ changes: Number(result.changes) });
    },
    query<Row extends SqlRow = SqlRow>(sql: string, params: readonly SqlValue[] = []) {
      // node:sqlite returns plain objects keyed by column name; the caller's Row type documents the expected shape.
      return Promise.resolve(prepare(sql).all(...toInput(params)) as unknown as readonly Row[]);
    },
    executeScript(sql) {
      db.exec(sql);
      return Promise.resolve();
    },
  };

  return serializeConnection(executor, () => {
    statements.clear();
    db.close();
    return Promise.resolve();
  });
}

function toInput(params: readonly SqlValue[]): SQLInputValue[] {
  return [...params];
}
