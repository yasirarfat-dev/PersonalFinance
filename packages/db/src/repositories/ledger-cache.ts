import type { SqlExecutor } from '@pf/core';
import type { AccountId, BookId, Entry } from '@pf/ledger';
import { minorUnits, negateMinorUnits, sumMinorUnits, type CurrencyCode, type MinorUnits } from '@pf/money';

interface CacheChange {
  readonly before?: Entry;
  readonly after: Entry;
}

interface Delta {
  readonly bookId: BookId;
  readonly accountId: AccountId;
  readonly currency: CurrencyCode;
  readonly month: string;
  readonly additions: MinorUnits[];
  readonly removals: MinorUnits[];
}

export async function updateLedgerCaches(
  db: SqlExecutor,
  changes: readonly CacheChange[],
  revision: number,
): Promise<void> {
  const balances = new Map<string, Delta>();
  const months = new Map<string, Delta>();
  for (const { before, after } of changes) {
    collect(balances, months, before, 'removals');
    collect(balances, months, after, 'additions');
  }
  for (const delta of balances.values()) {
    const { accountId, currency } = delta;
    const row = (
      await db.query<{ balance: number }>('SELECT balance FROM balance_cache WHERE account_id = ? AND currency = ?', [
        accountId,
        currency,
      ])
    )[0];
    if (row === undefined && delta.removals.length > 0) throw new Error('Ledger balance cache is missing');
    await db.execute(
      `INSERT INTO balance_cache VALUES (?, ?, ?, ?)
      ON CONFLICT(account_id, currency) DO UPDATE SET balance = excluded.balance, as_of_revision = excluded.as_of_revision`,
      [accountId, currency, applyDelta(delta, row?.balance ?? 0), revision],
    );
  }
  for (const delta of months.values()) {
    const key = [delta.bookId, delta.accountId, delta.currency, delta.month];
    const row = (
      await db.query<{ sum: number; count: number }>(
        'SELECT sum, count FROM monthly_totals WHERE book_id = ? AND account_id = ? AND currency = ? AND yyyymm = ?',
        key,
      )
    )[0];
    if (row === undefined && delta.removals.length > 0) throw new Error('Monthly ledger cache is missing');
    const count = (row?.count ?? 0) + delta.additions.length - delta.removals.length;
    if (count < 0) throw new Error('Monthly ledger cache is inconsistent');
    const amount = applyDelta(delta, row?.sum ?? 0);
    if (count === 0) {
      if (amount !== 0) throw new Error('Monthly ledger cache is inconsistent');
      await db.execute(
        'DELETE FROM monthly_totals WHERE book_id = ? AND account_id = ? AND currency = ? AND yyyymm = ?',
        key,
      );
    } else {
      await db.execute(
        `INSERT INTO monthly_totals VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(book_id, account_id, currency, yyyymm) DO UPDATE SET sum = excluded.sum, count = excluded.count`,
        [...key, amount, count],
      );
    }
  }
}

function collect(
  balances: Map<string, Delta>,
  months: Map<string, Delta>,
  entry: Entry | undefined,
  side: 'additions' | 'removals',
) {
  if (entry === undefined || entry.deletedAt !== undefined) return;
  const month = entry.date.slice(0, 7);
  for (const { accountId, currency, amount } of entry.postings) {
    const balanceKey = JSON.stringify([accountId, currency]);
    const monthKey = JSON.stringify([entry.bookId, accountId, currency, month]);
    getDelta(balances, balanceKey, entry.bookId, accountId, currency, month)[side].push(amount);
    getDelta(months, monthKey, entry.bookId, accountId, currency, month)[side].push(amount);
  }
}

function getDelta(
  deltas: Map<string, Delta>,
  key: string,
  bookId: BookId,
  accountId: AccountId,
  currency: CurrencyCode,
  month: string,
) {
  const existing = deltas.get(key);
  if (existing !== undefined) return existing;
  const delta: Delta = { bookId, accountId, currency, month, additions: [], removals: [] };
  deltas.set(key, delta);
  return delta;
}

function applyDelta(delta: Delta, balance: number): MinorUnits {
  const result = sumMinorUnits([minorUnits(balance), ...delta.additions, ...delta.removals.map(negateMinorUnits)]);
  if (!result.ok) throw new RangeError('Ledger cache total exceeds the supported integer range');
  return result.value;
}
