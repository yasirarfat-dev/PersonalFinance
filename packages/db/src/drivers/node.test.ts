import { describe, expect, it } from 'vitest';

import { createNodeSqliteDriver } from './node';

describe('node:sqlite SqlDriver', () => {
  it('commits a transaction and rolls back a failed one', async () => {
    const driver = createNodeSqliteDriver();
    await driver.execute('CREATE TABLE t (id INTEGER PRIMARY KEY, amount INTEGER NOT NULL) STRICT');

    await driver.transaction(async (tx) => {
      await tx.execute('INSERT INTO t (amount) VALUES (?)', [12050]);
    });
    await expect(
      driver.transaction(async (tx) => {
        await tx.execute('INSERT INTO t (amount) VALUES (?)', [1]);
        throw new Error('fail mid-write');
      }),
    ).rejects.toThrow('fail mid-write');

    const rows = await driver.query<{ amount: number }>('SELECT amount FROM t');
    expect(rows).toEqual([{ amount: 12050 }]);
    await driver.close();
  });

  it('F-PLAT-05.AC3 rolls back queued transaction calls before admitting an unrelated write', async () => {
    const db = createNodeSqliteDriver();
    try {
      await db.executeScript('CREATE TABLE t (id INTEGER PRIMARY KEY) STRICT');
      const failure = db.transaction(async (tx) => {
        await Promise.all([
          tx.execute('INSERT INTO t VALUES (1)'),
          tx.execute('INSERT INTO t VALUES (1)'),
          tx.execute('INSERT INTO t VALUES (2)'),
        ]);
      });
      const unrelated = db.execute('INSERT INTO t VALUES (3)');
      await expect(failure).rejects.toThrow(/unique/i);
      await unrelated;
      expect(await db.query('SELECT id FROM t')).toEqual([{ id: 3 }]);
    } finally {
      await db.close();
    }
  });
});
