import type { IdGenerator, SqlDriver } from '@pf/core';
import { createLedgerRepository } from '@pf/db';
import {
  buildBookLink,
  buildExpense,
  buildRefund,
  type AccountId,
  type BookId,
  type Entry,
  type EntryId,
  type LocalDate,
  type Uuid,
} from '@pf/ledger';
import { isoCurrency, minorUnits } from '@pf/money';

import { createSequentialIds } from './fakes';

const prefix = '01JB0000007H0080000000000';
export const fixtureBookId = `${prefix}1` as BookId;
export const fixtureCashId = `${prefix}2` as AccountId;
export const fixtureCategoryId = `${prefix}3` as AccountId;
const payeeId = `${prefix}4` as Uuid;
const secondBook = `${prefix}5` as BookId;
const secondCash = `${prefix}6` as AccountId;
const secondCategory = `${prefix}7` as AccountId;
const stakeId = `${prefix}9` as AccountId;
const linkGroup = `${prefix}8` as Uuid;
const currency = isoCurrency('BDT');
if (currency === undefined) throw new Error('Missing fixture currency');
const bdt = currency.code;
const cash = { id: fixtureCashId, kind: 'asset', bookId: fixtureBookId, currency: bdt } as const;
const category = { id: fixtureCategoryId, kind: 'expense', bookId: fixtureBookId } as const;
const fixtureTime = 1_793_000_000_000;

export async function seedLedgerContract(db: SqlDriver): Promise<void> {
  await db.execute(
    `INSERT INTO books(id, name, kind, base_currency, created_at, updated_at)
    VALUES (?, 'Personal', 'personal', 'BDT', 1, 1), (?, 'Business', 'business', 'BDT', 1, 1)`,
    [fixtureBookId, secondBook],
  );
  await db.execute(
    `INSERT INTO accounts(id, book_id, kind, subtype, name, currency, icon, color_token, created_at, updated_at)
    VALUES (?, ?, 'asset', 'cash', 'Wallet', 'BDT', 'wallet', 'neutral', 1, 1),
      (?, ?, 'expense', 'category', 'Groceries', NULL, 'tag', 'neutral', 1, 1),
      (?, ?, 'asset', 'cash', 'Business wallet', 'BDT', 'wallet', 'neutral', 1, 1),
      (?, ?, 'equity', 'owner_contributions', 'Owner contribution', NULL, 'tag', 'neutral', 1, 1),
      (?, ?, 'asset', 'book_stake', 'Book stake', 'BDT', 'wallet', 'neutral', 1, 1)`,
    [
      fixtureCashId,
      fixtureBookId,
      fixtureCategoryId,
      fixtureBookId,
      secondCash,
      secondBook,
      secondCategory,
      secondBook,
      stakeId,
      fixtureBookId,
    ],
  );
  await db.execute(
    `INSERT INTO payees(id, book_id, name, created_at, updated_at) VALUES (?, ?, 'Corner Store', 1, 1)`,
    [payeeId, fixtureBookId],
  );
}

export function contractExpense(ids: IdGenerator, amount = 450, note = 'Green tea'): Entry {
  const draft = { id: ids.next() as EntryId, bookId: fixtureBookId, date: '2026-11-15' as LocalDate, note };
  const result = buildExpense(draft, cash, { category, amount: minorUnits(amount) });
  if (!result.ok) throw new Error('Invalid contract expense');
  return result.value;
}

export function contractRepository(db: SqlDriver, ids = createSequentialIds()) {
  return createLedgerRepository(db, { now: () => fixtureTime }, ids);
}

/** F-PLAT-05.AC3, F-PLAT-05.AC5. Runs unchanged against each migrated backend. */
export async function runLedgerRepositoryContract(db: SqlDriver): Promise<readonly string[]> {
  const passed: string[] = [];
  await seedLedgerContract(db);
  const ids = createSequentialIds();
  const ledger = contractRepository(db, ids);
  const entry = contractExpense(ids);
  const saved = await ledger.write({ entry, payeeId, createdOffsetMin: 360, source: 'import' });
  assert(saved.ok, 'Create expense');
  const stored = await ledger.get(entry.id);
  assert(
    stored?.entry.postings.length === 2 &&
      stored.entry.revision === 1 &&
      stored.source === 'import' &&
      stored.createdOffsetMin === 360,
    'Read committed metadata',
  );
  const initialPosting = (
    await db.query<{ id: string }>('SELECT id FROM postings WHERE entry_id = ? AND position = 0', [entry.id])
  )[0]?.id;
  assert(
    (await countMatches(db, '"green tea"')) === 1 && (await countMatches(db, '"corner store"')) === 1,
    'Search by note and payee',
  );
  await expectBalance(db, fixtureCategoryId, 450);
  passed.push('F-PLAT-05.AC5 create, metadata, foreign keys and FTS5');

  const edit = { ...entry, date: '2026-12-01' as LocalDate, note: 'Coffee' };
  const [edited, stale] = await Promise.all([
    ledger.write({ entry: edit, expectedRevision: 1, payeeId: null }),
    ledger.write({ entry: edit, expectedRevision: 1 }),
  ]);
  assert(edited.ok && !stale.ok, 'Concurrent stale edit must be rejected');
  assert(
    (await countMatches(db, 'coffee')) === 1 &&
      (await countMatches(db, 'green')) === 0 &&
      (await countMatches(db, 'corner')) === 0,
    'Search updated',
  );
  const posting = (
    await db.query<{ id: string; date: string }>('SELECT id, date FROM postings WHERE entry_id = ? AND position = 0', [
      entry.id,
    ])
  )[0];
  assert(
    initialPosting !== undefined && posting?.id === initialPosting && posting.date === edit.date,
    'Posting ID and calendar date',
  );
  const months = await db.query<{ yyyymm: string; sum: number; count: number }>(
    'SELECT yyyymm, sum, count FROM monthly_totals WHERE account_id = ?',
    [fixtureCategoryId],
  );
  assert(
    months.length === 1 && months[0]?.yyyymm === '2026-12' && months[0].sum === 450 && months[0].count === 1,
    'Month cache follows edit',
  );
  passed.push('F-PLAT-05.AC5 edit, stale revision, materialized dates and search');

  const refundDraft = { id: ids.next() as EntryId, bookId: fixtureBookId, date: edit.date };
  const refundContext = { original: edit, previousRefunds: [] };
  const refund = buildRefund(refundDraft, cash, [{ category, amount: minorUnits(300) }], refundContext);
  assert(refund.ok, 'Build a partial refund');
  const [firstRefund, competingRefund] = await Promise.all([
    ledger.write({ entry: refund.value, createdOffsetMin: 0 }),
    ledger.write({ entry: { ...refund.value, id: ids.next() as EntryId }, createdOffsetMin: 0 }),
  ]);
  assert(
    firstRefund.ok && !competingRefund.ok && competingRefund.error.code === 'REFUND_EXCEEDS_ORIGINAL',
    'Refund cap is checked inside the writer lock',
  );
  await expectBalance(db, fixtureCategoryId, 150);
  const deleted = await ledger.write({ entry: { ...edit, deletedAt: fixtureTime }, expectedRevision: 2 });
  assert(deleted.ok && (await countMatches(db, 'coffee')) === 0, 'Delete hides the transaction from FTS');
  await expectBalance(db, fixtureCategoryId, -300);
  const restored = await ledger.write({ entry: edit, expectedRevision: 3 });
  assert(restored.ok && (await countMatches(db, 'coffee')) === 1, 'Restore indexes the transaction');
  await expectBalance(db, fixtureCategoryId, 150);
  const history = await db.query<{ change: string; note: string | null }>(
    "SELECT change, json_extract(snapshot, '$.entry.note') AS note FROM entry_revisions WHERE entry_id = ? ORDER BY revision",
    [entry.id],
  );
  assert(
    history.map(({ change }) => change).join(',') === 'create,update,delete,restore' &&
      history[1]?.note === 'Green tea',
    'Audit history preserves the previous entry',
  );
  passed.push('F-PLAT-05.AC5 concurrent refunds, soft delete, restore and revision snapshots');

  const draft = { id: ids.next() as EntryId, date: edit.date, bookId: fixtureBookId };
  const pair = buildBookLink({
    mode: 'contribution',
    linkGroupId: linkGroup,
    amount: minorUnits(100),
    personal: { draft, account: cash, offset: { ...cash, id: stakeId, subtype: 'book_stake' } },
    business: {
      draft: { ...draft, id: ids.next() as EntryId, bookId: secondBook },
      account: { ...cash, id: secondCash, bookId: secondBook },
      offset: { id: secondCategory, bookId: secondBook, kind: 'equity', subtype: 'owner_contributions' },
    },
  });
  assert(pair.ok, 'Build the two-book contribution');
  const [local, foreign] = pair.value;
  const single = await ledger.write({ entry: local, createdOffsetMin: 0 });
  assert(!single.ok && single.error.code === 'INVALID_BOOK_LINK', 'One side of a link cannot be saved');
  const linked = await ledger.write({ entry: local, createdOffsetMin: 0 }, { entry: foreign, createdOffsetMin: 0 });
  assert(linked.ok && linked.value.length === 2, 'Commit the book link atomically');
  await expectBalance(db, secondCash, 100);
  await expectBalance(db, fixtureCategoryId, 150);
  passed.push('F-PLAT-05.AC5 atomic two-book write');

  await db.executeScript(`CREATE TEMP TRIGGER reject_month BEFORE INSERT ON monthly_totals
    BEGIN SELECT RAISE(ABORT, 'contract fault after entry and revision'); END;`);
  const faulted = contractExpense(ids, 100, 'Rollback marker');
  let rejected = false;
  try {
    await ledger.write({ entry: faulted, createdOffsetMin: 0 });
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('contract fault')) throw error;
    rejected = true;
  } finally {
    await db.executeScript('DROP TRIGGER reject_month');
  }
  assert(
    rejected && (await ledger.get(faulted.id)) === null && (await countMatches(db, 'rollback')) === 0,
    'Failed write removes entry and search effects',
  );
  const remaining = await db.query('SELECT 1 FROM entry_revisions WHERE entry_id = ?', [faulted.id]);
  assert(remaining.length === 0, 'Failed write rolls back revision');
  const overflow = contractExpense(ids, Number.MAX_SAFE_INTEGER);
  let overflowRejected = false;
  try {
    await ledger.write({ entry: overflow, createdOffsetMin: 0 });
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    overflowRejected = true;
  }
  assert(overflowRejected && (await ledger.get(overflow.id)) === null, 'Unsafe aggregate rolls back the write');
  await expectBalance(db, fixtureCategoryId, 150);

  await db.executeScript('VACUUM');
  const search = await db.query<{
    id: EntryId;
  }>(`SELECT e.id FROM entries_fts JOIN entries e ON e.fts_id = entries_fts.rowid
    WHERE entries_fts MATCH 'coffee'`);
  assert(search.length === 1 && search[0]?.id === entry.id, 'Search keeps its stable entry key after VACUUM');
  passed.push('F-PLAT-05.AC3 late cache failure and overflow roll back everything, search stays linked after VACUUM');
  return passed;
}

function assert(value: unknown, check: string): asserts value {
  if (!value) throw new Error(`Ledger repository contract failed: ${check}`);
}

async function expectBalance(db: SqlDriver, account: AccountId, amount: number): Promise<void> {
  const cached = (
    await db.query<{ balance: number }>('SELECT balance FROM balance_cache WHERE account_id = ?', [account])
  )[0]?.balance;
  const actual = (
    await db.query<{ balance: number }>(
      `SELECT SUM(amount) AS balance FROM postings p JOIN entries e ON e.id = p.entry_id
    WHERE p.account_id = ? AND e.deleted_at IS NULL`,
      [account],
    )
  )[0]?.balance;
  assert(cached === amount && actual === amount, 'Cached balance equals committed postings');
}

async function countMatches(db: SqlDriver, query: string): Promise<number | undefined> {
  return (
    await db.query<{ count: number }>('SELECT count(*) AS count FROM entries_fts WHERE entries_fts MATCH ?', [query])
  )[0]?.count;
}
