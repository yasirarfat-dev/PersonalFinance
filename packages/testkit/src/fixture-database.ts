import { createHash } from 'node:crypto';

import { createLedgerRepository, migrateDatabase } from '@pf/db';
import { createNodeSqliteDriver } from '@pf/db/node';

import { createSequentialIds } from './fakes';
import type { createLedgerFixture } from './ledger-fixture';

/** Populate a fresh disposable database using the same migration, entry writer and caches as the app. */
export async function buildFixtureDatabase(path: string, fixture: ReturnType<typeof createLedgerFixture>) {
  const db = createNodeSqliteDriver(path);
  // Historical creation times follow the entry dates and stay independent of host timezone and clock.
  const initialTime = Date.parse(fixture.start + 'T08:00:00Z');
  let createdAt = initialTime;
  try {
    await db.executeScript('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA cache_size = -65536');
    await migrateDatabase(db, {
      sha256: (sql) => Promise.resolve(createHash('sha256').update(sql).digest('hex')),
      now: () => initialTime,
      snapshot: () => Promise.reject(new Error('Fixture generation requires a fresh database')),
    });
    await db.transaction(async (tx) => {
      const { book, catalog, payees } = fixture;
      await tx.execute(
        'INSERT INTO books(id, name, kind, base_currency, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        [book.id, book.name, book.kind, book.baseCurrency, initialTime, initialTime],
      );
      for (const account of catalog) {
        const subtype = account.kind === 'trading' ? 'trading' : account.subtype;
        if (subtype === undefined) throw new Error('Fixture account needs a subtype');
        const spendable = account.kind === 'asset' && ['bank', 'cash', 'mobile_wallet'].includes(subtype);
        await tx.execute(
          `INSERT INTO accounts(id, book_id, kind, subtype, name, currency, is_spendable, icon, color_token, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'wallet', 'neutral', ?, ?)`,
          [
            account.id,
            book.id,
            account.kind,
            subtype,
            account.name,
            'currency' in account ? account.currency : null,
            Number(spendable),
            initialTime,
            initialTime,
          ],
        );
      }
      for (const payee of payees) {
        await tx.execute('INSERT INTO payees(id, book_id, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)', [
          payee.id,
          book.id,
          payee.name,
          initialTime,
          initialTime,
        ]);
      }
    });
    const saved = await db.transaction(async (tx) => {
      // This database is private to the generator. Group all entry writes into one checkpoint
      // while still running the normal writer for validation, FTS, revisions and caches.
      const ledger = createLedgerRepository(
        { ...db, ...tx, transaction: (write) => write(tx) },
        { now: () => createdAt },
        createSequentialIds(),
      );
      let count = 0;
      let previousDate = fixture.start;
      for (const request of fixture.transactions()) {
        if (request.entry.date !== previousDate) {
          previousDate = request.entry.date;
          createdAt = Date.parse(previousDate + 'T08:00:00Z');
        }
        const result = await ledger.write({ ...request, createdOffsetMin: 0 });
        if (!result.ok) throw new Error(`Could not write fixture entry ${request.entry.id}: ${result.error.code}`);
        count += 1;
      }
      return count;
    });
    await db.executeScript('PRAGMA journal_mode = DELETE');
    return saved;
  } finally {
    await db.close();
  }
}
