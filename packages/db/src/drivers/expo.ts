import { File } from 'expo-file-system';
import { openDatabaseAsync, type SQLiteBindValue } from 'expo-sqlite';

import type { SqlDriver, SqlExecutor, SqlRow, SqlValue } from '@pf/core';

import { MIGRATIONS } from '../migrations/migration';

import { serializeConnection } from './serialize-connection';

/** Fail closed before handing the connection to migrations or repositories (F-PLAT-05.AC2). */
export async function openEncryptedSqliteDriver(name: string, key: Uint8Array, directory?: string): Promise<SqlDriver> {
  if (key.length !== 32) throw new RangeError('SQLCipher requires a 32-byte database key');
  const keyHex = Array.from(key, (byte) => byte.toString(16).padStart(2, '0')).join('');
  const db = await openDatabaseAsync(name, { useNewConnection: true }, directory);

  try {
    try {
      await db.execAsync(`PRAGMA key = "x'${keyHex}'"`);
    } catch {
      throw new Error('Could not apply the database key');
    }
    const cipher = await db.getFirstAsync<{ cipher_version: string }>('PRAGMA cipher_version');
    if (!cipher?.cipher_version) throw new Error('SQLCipher is unavailable');
    await db.execAsync('PRAGMA busy_timeout = 5000');
    const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    if (version === null) throw new Error('Could not read the encrypted database version');
    const latest = MIGRATIONS.at(-1)?.version ?? 0;
    if (version.user_version <= latest) {
      const journal = await db.getFirstAsync<{ journal_mode: string }>('PRAGMA journal_mode = WAL');
      if (journal?.journal_mode !== 'wal') throw new Error('SQLite WAL could not be enabled');
    } else {
      await db.execAsync('PRAGMA query_only = ON');
    }
    const file = new File(`file://${db.databasePath}`);
    const handle = file.open();
    try {
      const header = await handle.readBytes(16);
      if (header.length !== 16 || String.fromCharCode(...header) === 'SQLite format 3\0') {
        throw new Error('The database header is not encrypted');
      }
    } finally {
      handle.close();
    }
    await db.execAsync(`
      PRAGMA foreign_keys = ON;
      PRAGMA synchronous = NORMAL;
      PRAGMA temp_store = MEMORY;
    `);
  } catch (error) {
    await db.closeAsync();
    throw error;
  }

  const executor: SqlExecutor = {
    execute: (sql, params = []) => db.runAsync(sql, params.map(toBindValue)),
    query: <Row extends SqlRow>(sql: string, params: readonly SqlValue[] = []) =>
      db.getAllAsync<Row>(sql, params.map(toBindValue)),
    executeScript: (sql) => db.execAsync(sql),
  };
  return serializeConnection(executor, () => db.closeAsync());
}

function toBindValue(value: SqlValue): SQLiteBindValue {
  if (typeof value === 'bigint') {
    const portable = Number(value);
    if (!Number.isSafeInteger(portable)) throw new RangeError('SQLite parameter exceeds the supported integer range');
    return portable;
  }
  if (
    typeof value === 'number' &&
    (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))
  ) {
    throw new RangeError('SQLite parameter exceeds the supported numeric range');
  }
  return value;
}
