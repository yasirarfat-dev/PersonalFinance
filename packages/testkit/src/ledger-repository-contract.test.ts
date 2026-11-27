import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { migrateDatabase } from '@pf/db';
import { createNodeSqliteDriver } from '@pf/db/node';

import { runLedgerRepositoryContract } from './ledger-repository-contract';

describe('F-PLAT-05.AC3 and F-PLAT-05.AC5 shared ledger repository contract', () => {
  it('passes against node:sqlite', async () => {
    const db = createNodeSqliteDriver();
    try {
      await migrateDatabase(db, {
        sha256: (sql) => Promise.resolve(createHash('sha256').update(sql).digest('hex')),
        now: () => 1,
        snapshot: () => Promise.reject(new Error('Fresh databases have nothing to snapshot')),
      });
      expect(await runLedgerRepositoryContract(db)).toHaveLength(5);
    } finally {
      await db.close();
    }
  });
});
