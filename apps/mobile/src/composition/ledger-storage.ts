import { CryptoDigestAlgorithm, digestStringAsync, getRandomBytes } from 'expo-crypto';

import type { SqlRow, SqlValue } from '@pf/core';
import { createLedgerRepository, migrateDatabase, type MigrationOptions } from '@pf/db';
import { openEncryptedSqliteDriver } from '@pf/db/expo';
import { uuidV7 } from '@pf/ledger';

/** Storage startup after the caller obtains the DEK from the key vault. */
export async function openLedgerStorage(key: Uint8Array, snapshot: MigrationOptions['snapshot'], name = 'ledger.db') {
  const driver = await openEncryptedSqliteDriver(name, key);
  const now = () => Date.now();
  try {
    const migration = await migrateDatabase(driver, {
      sha256: (sql) => digestStringAsync(CryptoDigestAlgorithm.SHA256, sql),
      now,
      snapshot,
    });
    return {
      close: () => driver.close(),
      query: <Row extends SqlRow>(sql: string, params?: readonly SqlValue[]) => driver.query<Row>(sql, params),
      migration,
      ledger:
        migration.status === 'ready'
          ? createLedgerRepository(driver, { now }, { next: () => uuidV7(now(), getRandomBytes(10)) })
          : null,
    };
  } catch (error) {
    await driver.close();
    throw error;
  }
}
