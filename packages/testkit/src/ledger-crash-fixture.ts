import { writeSync } from 'node:fs';

import type { SqlDriver } from '@pf/core';
import { createNodeSqliteDriver } from '@pf/db/node';

import { createSequentialIds } from './fakes';
import { contractExpense, contractRepository } from './ledger-repository-contract';

/** Child entry point for the process interruption check. */
export async function killDuringLedgerWrite(path: string): Promise<void> {
  const db = createNodeSqliteDriver(path);
  const interrupted: SqlDriver = {
    ...db,
    transaction: (work, options) =>
      db.transaction(
        (tx) =>
          work({
            ...tx,
            async execute(sql, params) {
              const result = await tx.execute(sql, params);
              if (sql.startsWith('INSERT INTO monthly_totals')) {
                writeSync(1, 'Interrupted after the first monthly cache write\n');
                process.kill(process.pid, 'SIGKILL');
              }
              return result;
            },
          }),
        options,
      ),
  };
  const ids = createSequentialIds();
  const entry = contractExpense(ids);
  await contractRepository(interrupted, ids).write({ entry, createdOffsetMin: 0 });
  throw new Error('Ledger crash fixture did not reach the injected exit');
}
