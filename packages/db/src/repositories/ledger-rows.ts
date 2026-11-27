import type { EntrySource, SqlExecutor, SqlRow, StoredEntry } from '@pf/core';
import type { Account, AccountId, BookId, EntryId, EntryKind, LocalDate, Posting, Uuid } from '@pf/ledger';
import { minorUnits, type CurrencyCode } from '@pf/money';

interface EntryRow extends SqlRow {
  readonly fts_id: number;
  readonly id: EntryId;
  readonly book_id: BookId;
  readonly date: LocalDate;
  readonly time: string | null;
  readonly kind: EntryKind;
  readonly payee_id: Uuid | null;
  readonly payee_name: string | null;
  readonly note: string | null;
  readonly refund_of: EntryId | null;
  readonly link_group_id: Uuid | null;
  readonly is_one_off: number;
  readonly source: EntrySource;
  readonly revision: number;
  readonly deleted_at: number | null;
  readonly created_at: number;
  readonly updated_at: number;
  readonly created_offset_min: number;
  readonly account_id: AccountId | null;
  readonly amount: number;
  readonly currency: CurrencyCode;
  readonly memo: string | null;
}

export interface EntryRecord {
  readonly stored: StoredEntry;
  readonly searchId: number;
  readonly payeeName: string | null;
}

export async function readEntries(db: SqlExecutor, column: 'id' | 'refund_of', key: EntryId): Promise<EntryRecord[]> {
  const rows = await db.query<EntryRow>(
    `SELECT e.*, payees.name AS payee_name, p.account_id, p.amount, p.currency, p.memo
     FROM entries e LEFT JOIN postings p ON p.entry_id = e.id LEFT JOIN payees ON payees.id = e.payee_id
     WHERE e.${column} = ? ORDER BY e.id, p.position`,
    [key],
  );
  const entries = new Map<EntryId, { readonly row: EntryRow; readonly postings: Posting[] }>();
  for (const row of rows) {
    let record = entries.get(row.id);
    if (record === undefined) {
      record = { row, postings: [] };
      entries.set(row.id, record);
    }
    if (row.account_id !== null) {
      record.postings.push({
        accountId: row.account_id,
        amount: minorUnits(row.amount),
        currency: row.currency,
        ...(row.memo === null ? {} : { memo: row.memo }),
      });
    }
  }
  return [...entries.values()].map(({ row, postings }) => ({
    searchId: row.fts_id,
    payeeName: row.payee_name,
    stored: {
      entry: {
        id: row.id,
        bookId: row.book_id,
        date: row.date,
        kind: row.kind,
        postings,
        isOneOff: row.is_one_off === 1,
        revision: row.revision,
        ...(row.time === null ? {} : { time: row.time }),
        ...(row.refund_of === null ? {} : { refundOf: row.refund_of }),
        ...(row.link_group_id === null ? {} : { linkGroupId: row.link_group_id }),
        ...(row.note === null ? {} : { note: row.note }),
        ...(row.deleted_at === null ? {} : { deletedAt: row.deleted_at }),
      },
      payeeId: row.payee_id,
      source: row.source,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      createdOffsetMin: row.created_offset_min,
    },
  }));
}

interface AccountRow extends SqlRow {
  readonly id: AccountId;
  readonly book_id: BookId;
  readonly kind: Account['kind'];
  readonly subtype: string;
  readonly currency: CurrencyCode | null;
}

export async function readAccounts(db: SqlExecutor, ids: ReadonlySet<AccountId>): Promise<Map<AccountId, Account>> {
  const rows = await db.query<AccountRow>(
    'SELECT id, book_id, kind, subtype, currency FROM accounts WHERE id IN (SELECT value FROM json_each(?))',
    [JSON.stringify([...ids])],
  );
  return new Map(rows.map((row) => [row.id, accountFromRow(row)]));
}

function accountFromRow(row: AccountRow): Account {
  const identity = { id: row.id, bookId: row.book_id };
  // The strict table checks the subtype and currency for each kind.
  return {
    ...identity,
    kind: row.kind,
    subtype: row.subtype,
    ...(row.currency === null ? {} : { currency: row.currency }),
  } as Account;
}
