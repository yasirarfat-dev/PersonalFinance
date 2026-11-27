import { deleteDatabaseAsync, openDatabaseAsync } from 'expo-sqlite';

import { openEncryptedSqliteDriver } from '@pf/db/expo';
import { runLedgerRepositoryContract } from '@pf/testkit';

import { openLedgerStorage } from '../ledger-storage';

/** Run with a disposable key and database from the Android development build. */
export async function runLedgerStorageCheck(): Promise<readonly string[]> {
  const key = new Uint8Array(32).fill(17);
  const name = `pf-ledger-check-${String(Date.now())}.db`;
  const plaintextName = `plain-${name}`;
  const noSnapshot = () => Promise.reject(new Error('No migration should require a snapshot in this check'));
  const passed: string[] = [];
  const plaintext = await openDatabaseAsync(plaintextName, { useNewConnection: true });
  try {
    await plaintext.execAsync('CREATE TABLE unencrypted(value TEXT) STRICT');
  } finally {
    await plaintext.closeAsync();
  }
  try {
    await expectOpenFailure(() => openLedgerStorage(key, noSnapshot, plaintextName), 'Plaintext database');
    const storage = await openLedgerStorage(key, noSnapshot, name);
    try {
      if (storage.migration.status !== 'ready' || storage.migration.version !== 1 || storage.ledger === null) {
        throw new Error('Storage did not start with migration 0001');
      }
    } finally {
      await storage.close();
    }
    await expectOpenFailure(() => openLedgerStorage(new Uint8Array(32).fill(34), noSnapshot, name), 'Wrong key');
    passed.push('F-PLAT-05.AC1 and AC2 migration 0001, encrypted header and startup key checks');

    const db = await openEncryptedSqliteDriver(name, key);
    try {
      const cipher = (await db.query<{ cipher_version: string }>('PRAGMA cipher_version'))[0]?.cipher_version;
      if (!cipher) throw new Error('No SQLCipher version through the adapter');
      await db.executeScript('CREATE TEMP TABLE limits(amount INTEGER NOT NULL) STRICT');
      const max = BigInt(Number.MAX_SAFE_INTEGER);
      await db.execute('INSERT INTO limits VALUES (?), (?)', [max, -max]);
      const bounds = (
        await db.query<{ high: number; low: number }>('SELECT max(amount) AS high, min(amount) AS low FROM limits')
      )[0];
      if (bounds?.high !== Number.MAX_SAFE_INTEGER || bounds.low !== Number.MIN_SAFE_INTEGER) {
        throw new Error('SQLite rounded an in-range integer');
      }
      await expectFailure(() => db.execute('INSERT INTO limits VALUES (?)', [max + 1n]), 'Unsafe integer');
      passed.push(`SQLCipher ${cipher}, exact signed safe-integer boundaries and unsafe binding rejection`);
      passed.push(...(await runLedgerRepositoryContract(db)));
      await db.executeScript('PRAGMA user_version = 2');
    } finally {
      await db.close();
    }
    const newer = await openLedgerStorage(key, noSnapshot, name);
    try {
      if (newer.migration.status !== 'newer_schema' || newer.migration.version !== 2 || newer.ledger !== null) {
        throw new Error('Storage did not block writes to a newer schema');
      }
    } finally {
      await newer.close();
    }
    const readOnly = await openEncryptedSqliteDriver(name, key);
    try {
      await expectFailure(() => readOnly.execute('DELETE FROM entries'), 'Newer schema write');
      const count = (await readOnly.query<{ count: number }>('SELECT count(*) AS count FROM entries'))[0]?.count;
      if (count !== 4) throw new Error('Expected all entries to remain readable after the downgrade check');
    } finally {
      await readOnly.close();
    }
    passed.push('F-PLAT-05.AC4 newer schema remains readable with writes disabled');
  } finally {
    await deleteDatabaseAsync(name);
    await deleteDatabaseAsync(plaintextName);
  }
  return passed;
}

async function expectOpenFailure(open: () => Promise<{ close(): Promise<void> }>, step: string): Promise<void> {
  await expectFailure(async () => {
    const connection = await open();
    await connection.close();
  }, step);
}

async function expectFailure(work: () => Promise<unknown>, step: string): Promise<void> {
  try {
    await work();
  } catch {
    return;
  }
  throw new Error(`${step} unexpectedly succeeded`);
}
