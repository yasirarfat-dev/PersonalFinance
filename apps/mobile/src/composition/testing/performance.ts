import { File } from 'expo-file-system';
import {
  deleteDatabaseAsync,
  importDatabaseFromAssetAsync,
  openDatabaseAsync,
  defaultDatabaseDirectory,
} from 'expo-sqlite';
import { getRandomBytes } from 'expo-crypto';

import {
  buildExpense,
  isLocalDate,
  uuidV7,
  type AccountId,
  type BookId,
  type EntryId,
  type LocalDate,
} from '@pf/ledger';
import { isoCurrency, minorUnits } from '@pf/money';

import { openLedgerStorage } from '../ledger-storage';

// React Native installs the monotonic Performance global before loading the application entry.
declare const performance: { now(): number };

const databaseName = 'perf-heavy-10y.db';
const stockName = 'perf-heavy-10y-asset.db';
const fixtureEntries = 100_000;
// Fixed test key is only used with the synthetic fixture in app.personal.finance.perf.
const fixtureKey = new Uint8Array(32).fill(73);
const fixtureKeyHex = '49'.repeat(fixtureKey.length);
const noSnapshot = () => Promise.reject(new Error('Performance fixture has a stale schema'));

type Metric =
  'storage_ready_ms' | 'save_ms' | 'activity_page_ms' | 'report_ms' | 'search_ms' | 'fixture_ready' | 'done' | 'failed';

function mark(metric: Metric, value: number) {
  // eslint-disable-next-line no-console -- adb logcat captures only numeric samples in the performance variant.
  console.info(`PF_PERF ${metric} ${String(Math.floor(value * 1000) / 1000)}`);
}

async function timed<T>(metric: Metric, run: () => Promise<T>): Promise<T> {
  const start = performance.now();
  const value = await run();
  mark(metric, performance.now() - start);
  return value;
}

/** Provision once per harness run. The source asset is a synthetic Node SQLite snapshot. */
async function seedEncryptedFixture(assetId: number) {
  await importDatabaseFromAssetAsync(stockName, { assetId, forceOverwrite: true });
  const stock = await openDatabaseAsync(stockName, { useNewConnection: true });
  try {
    const header = await stock.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    if (header === null || !Number.isSafeInteger(header.user_version) || header.user_version < 1) {
      throw new Error('Fixture has no schema version');
    }
    await stock.runAsync('ATTACH DATABASE ? AS sealed KEY ?', [
      `${defaultDatabaseDirectory}/${databaseName}`,
      `x'${fixtureKeyHex}'`,
    ]);
    await stock.execAsync(
      `SELECT sqlcipher_export('sealed'); PRAGMA sealed.user_version = ${String(header.user_version)}; DETACH DATABASE sealed`,
    );
  } finally {
    await stock.closeAsync();
    await deleteDatabaseAsync(stockName);
  }
}

function perfDate(value: string): LocalDate {
  if (!isLocalDate(value)) throw new Error('Invalid fixture date');
  return value;
}

async function verifyFixture(query: Awaited<ReturnType<typeof openLedgerStorage>>['query']) {
  const row = (
    await query<{
      entries: number;
      revisions: number;
      accounts: number;
      categories: number;
      currencies: number;
      matches: number;
    }>(
      `SELECT
      (SELECT count(*) FROM entries) AS entries,
      (SELECT count(*) FROM entry_revisions) AS revisions,
      (SELECT count(*) FROM accounts WHERE kind IN ('asset','liability')) AS accounts,
      (SELECT count(*) FROM accounts WHERE kind IN ('income','expense')) AS categories,
      (SELECT count(DISTINCT currency) FROM postings) AS currencies,
      (SELECT count(*) FROM entries_fts WHERE entries_fts MATCH 'market') AS matches`,
    )
  )[0];
  if (
    row?.entries !== fixtureEntries ||
    row.revisions !== fixtureEntries ||
    row.accounts !== 12 ||
    row.categories !== 45 ||
    row.currencies !== 3 ||
    row.matches === 0
  ) {
    throw new Error('Encrypted fixture failed shape checks');
  }
  const integrity = (await query<{ integrity_check: string }>('PRAGMA integrity_check'))[0]?.integrity_check;
  if (integrity !== 'ok' || (await query('PRAGMA foreign_key_check')).length !== 0) {
    throw new Error('Encrypted fixture failed SQLite integrity checks');
  }
}

async function sample(assetId: number) {
  const start = performance.now();
  const provision = !new File(`file://${defaultDatabaseDirectory}/${databaseName}`).exists;
  if (provision) await seedEncryptedFixture(assetId);
  const storage = await openLedgerStorage(fixtureKey, noSnapshot, databaseName);
  try {
    const { ledger, query } = storage;
    if (ledger === null) throw new Error('Performance ledger opened read-only');
    const book = (await query<{ id: BookId }>('SELECT id FROM books'))[0];
    if (book === undefined) throw new Error('Performance fixture has no book');
    const balances = await query(
      `SELECT account_id, balance_cache.currency, balance FROM balance_cache JOIN accounts ON accounts.id = account_id
       WHERE accounts.book_id = ? AND accounts.kind IN ('asset', 'liability')`,
      [book.id],
    );
    if (balances.length !== 12) throw new Error('Fixture balances are incomplete');
    if (provision) {
      await verifyFixture(query);
      mark('fixture_ready', fixtureEntries);
      return;
    }
    mark('storage_ready_ms', performance.now() - start);

    const account = (
      await query<{ id: AccountId }>('SELECT id FROM accounts WHERE kind = ? AND name = ?', ['asset', 'Cash'])
    )[0];
    const category = (
      await query<{ id: AccountId }>('SELECT id FROM accounts WHERE kind = ? AND name = ?', ['expense', 'Groceries'])
    )[0];
    if (account === undefined || category === undefined) throw new Error('Fixture is missing the expense accounts');
    const currency = isoCurrency('BDT');
    if (currency === undefined) throw new Error('Registry is missing BDT');
    const date = perfDate('2025-12-31');
    const pageQuery = `SELECT id, date, kind, payee_id, note FROM entries
                       WHERE book_id = ? AND deleted_at IS NULL AND (date, id) < (?, ?)
                       ORDER BY date DESC, id DESC LIMIT 50`;

    for (let run = 0; run < 3; run += 1) {
      const page = await timed('activity_page_ms', () =>
        query<{ id: EntryId; date: string }>(pageQuery, [book.id, '2025-01-01', '']),
      );
      const cursor = page.at(-1);
      if (page.length !== 50 || cursor === undefined) throw new Error('Activity benchmark returned an incomplete page');
      if ((await query(pageQuery, [book.id, cursor.date, cursor.id])).length !== 50) {
        throw new Error('Activity benchmark could not follow the cursor');
      }
      if (
        (
          await timed('report_ms', () =>
            query(
              `SELECT account_id, monthly_totals.currency, yyyymm, sum, count FROM monthly_totals
         JOIN accounts ON accounts.id = account_id
         WHERE monthly_totals.book_id = ? AND yyyymm BETWEEN ? AND ? AND accounts.kind = 'expense'
         ORDER BY yyyymm, account_id, monthly_totals.currency`,
              [book.id, '2025-01', '2025-12'],
            ),
          )
        ).length < 12
      )
        throw new Error('Report benchmark returned too few rows');
      if (
        (
          await timed('search_ms', () =>
            query(
              `SELECT entries.id, entries.date, entries.kind, entries.payee_id, entries.note FROM entries_fts
         JOIN entries ON entries.fts_id = entries_fts.rowid
         WHERE entries_fts MATCH ? AND entries.book_id = ? AND entries.deleted_at IS NULL
         ORDER BY entries_fts.rank, entries.date DESC, entries.id DESC LIMIT 50`,
              ['market', book.id],
            ),
          )
        ).length !== 50
      )
        throw new Error('Search benchmark returned too few rows');

      await timed('save_ms', async () => {
        const draft = {
          id: uuidV7(Date.now(), getRandomBytes(10)) as EntryId,
          bookId: book.id,
          date,
          note: 'Synthetic benchmark purchase',
        };
        const entry = buildExpense(
          draft,
          { id: account.id, bookId: book.id, kind: 'asset', currency: currency.code },
          { category: { id: category.id, bookId: book.id, kind: 'expense' }, amount: minorUnits(125_00) },
        );
        if (!entry.ok || !(await ledger.write({ entry: entry.value, createdOffsetMin: 0 })).ok) {
          throw new Error('Repository refused performance expense');
        }
      });
    }
  } finally {
    await storage.close();
  }
}

export async function runPerformanceFixture(assetId: number) {
  try {
    await sample(assetId);
    mark('done', 1);
  } catch (error) {
    // eslint-disable-next-line no-console -- surface failures from a disposable benchmark database.
    console.error(error);
    mark('failed', 1);
  }
}
