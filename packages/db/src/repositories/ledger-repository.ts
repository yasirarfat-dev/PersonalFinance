import type { Clock, EntryWrite, IdGenerator, LedgerRepository, SqlDriver, SqlExecutor, StoredEntry } from '@pf/core';
import {
  domainError,
  err,
  isLocalDate,
  ok,
  reviseEntry,
  validateEntry,
  type DomainError,
  type Entry,
  type EntryId,
  type EntryValidation,
  type Result,
} from '@pf/ledger';

import { updateLedgerCaches } from './ledger-cache';
import { readAccounts, readEntries, type EntryRecord } from './ledger-rows';

interface WritePlan {
  readonly before?: EntryRecord;
  readonly after: StoredEntry;
  readonly change: 'create' | 'update' | 'delete' | 'restore' | 'reconciled_edit';
  readonly payeeName: string | null;
}

export function createLedgerRepository(db: SqlDriver, clock: Pick<Clock, 'now'>, ids: IdGenerator): LedgerRepository {
  return {
    async get(id) {
      return (await readEntries(db, 'id', id))[0]?.stored ?? null;
    },
    write(first, second) {
      return db.transaction(async (tx) => {
        const requests = second === undefined ? [first] : [first, second];
        if (!(await validBookPair(tx, first, second))) return err(domainError('INVALID_BOOK_LINK'));

        const changes: WritePlan[] = [];
        const now = clock.now();
        for (const request of requests) {
          const plan = await planWrite(tx, request, now);
          if (!plan.ok) return plan;
          changes.push(plan.value);
        }

        let sequence = 0;
        for (const change of changes) sequence = await persist(tx, change, ids);
        await updateLedgerCaches(
          tx,
          changes.map(({ before, after }) => ({
            ...(before === undefined ? {} : { before: before.stored.entry }),
            after: after.entry,
          })),
          sequence,
        );
        return ok(changes.map(({ after }) => after));
      });
    },
  };
}

async function validBookPair(db: SqlExecutor, first: EntryWrite, second: EntryWrite | undefined): Promise<boolean> {
  const { kind, linkGroupId, bookId, id } = first.entry;
  if (kind !== 'book_link') return second === undefined && linkGroupId === undefined;
  if (
    linkGroupId === undefined ||
    second?.entry.kind !== 'book_link' ||
    second.entry.linkGroupId !== linkGroupId ||
    second.entry.id === id ||
    second.entry.bookId === bookId ||
    second.entry.date !== first.entry.date ||
    (second.entry.deletedAt === undefined) !== (first.entry.deletedAt === undefined) ||
    'expectedRevision' in first !== 'expectedRevision' in second
  )
    return false;

  const members = await db.query<{ id: EntryId }>('SELECT id FROM entries WHERE link_group_id = ?', [linkGroupId]);
  if (!('expectedRevision' in first)) return members.length === 0;
  return members.length === 2 && members.every((member) => member.id === id || member.id === second.entry.id);
}

async function planWrite(db: SqlExecutor, request: EntryWrite, now: number): Promise<Result<WritePlan, DomainError>> {
  const isUpdate = 'expectedRevision' in request;
  const { entry } = request;
  const before = (await readEntries(db, 'id', entry.id))[0];
  if (!isLocalDate(entry.date) || entry.postings.some((posting) => posting.reconciliationId !== undefined)) {
    return err(domainError('INVALID_ENTRY_EDIT'));
  }
  if (isUpdate) {
    if (
      before?.stored.entry.revision !== request.expectedRevision ||
      before.stored.entry.linkGroupId !== entry.linkGroupId
    ) {
      return err(domainError('INVALID_ENTRY_EDIT'));
    }
  } else if (before !== undefined || entry.revision !== 1 || entry.deletedAt !== undefined) {
    return err(domainError('INVALID_ENTRY_EDIT'));
  }

  const linked = (await readEntries(db, 'refund_of', entry.id)).map(({ stored }) => stored.entry);
  const original =
    entry.refundOf === undefined ? undefined : (await readEntries(db, 'id', entry.refundOf))[0]?.stored.entry;
  const refunds =
    original === undefined ? [] : (await readEntries(db, 'refund_of', original.id)).map(({ stored }) => stored.entry);
  const related = [...linked, ...refunds, entry, ...(original === undefined ? [] : [original])];
  const accounts = await readAccounts(
    db,
    new Set(related.flatMap(({ postings }) => postings.map(({ accountId }) => accountId))),
  );
  const context: EntryValidation = {
    accounts,
    ...(original === undefined
      ? {}
      : { refund: { original, previousRefunds: refunds, confirmOverRefund: request.confirmOverRefund === true } }),
  };
  const candidate = { ...entry, isOneOff: entry.isOneOff ?? false };
  let after: Entry;
  let change: WritePlan['change'];
  if (before === undefined) {
    const checked = validateEntry(candidate, context);
    if (!checked.ok) return checked;
    after = checked.value;
    change = 'create';
  } else {
    const checked = reviseEntry(before.stored.entry, candidate, context, {
      linkedRefunds: linked,
      confirmReconciledEdit: isUpdate && request.confirmReconciledEdit === true,
      confirmOverRefund: request.confirmOverRefund === true,
    });
    if (!checked.ok) return checked;
    after = checked.value.entry;
    change = checked.value.revision.change;
  }

  const payeeId = request.payeeId === undefined ? (before?.stored.payeeId ?? null) : request.payeeId;
  const payee =
    payeeId === null
      ? undefined
      : (
          await db.query<{ name: string }>('SELECT name FROM payees WHERE id = ? AND book_id = ?', [
            payeeId,
            after.bookId,
          ])
        )[0];
  if (payeeId !== null && payee === undefined) return err(domainError('INVALID_ENTRY_EDIT'));

  return ok({
    ...(before === undefined ? {} : { before }),
    change,
    payeeName: payee?.name ?? null,
    after: {
      entry: after,
      payeeId,
      source: before?.stored.source ?? (!isUpdate ? request.source : undefined) ?? 'manual',
      createdAt: before?.stored.createdAt ?? now,
      updatedAt: now,
      createdOffsetMin: before?.stored.createdOffsetMin ?? (!isUpdate ? request.createdOffsetMin : 0),
    },
  });
}

async function persist(
  db: SqlExecutor,
  { before, after, change, payeeName }: WritePlan,
  ids: IdGenerator,
): Promise<number> {
  const { entry, payeeId, createdAt, updatedAt, createdOffsetMin, source } = after;
  const row = (
    await db.query<{ fts_id: number }>(
      `INSERT INTO entries (id, book_id, date, time, kind, payee_id, note, refund_of, link_group_id, is_one_off, source,
       revision, deleted_at, created_offset_min, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET date = excluded.date, time = excluded.time, kind = excluded.kind, payee_id = excluded.payee_id,
       note = excluded.note, refund_of = excluded.refund_of, is_one_off = excluded.is_one_off, revision = excluded.revision,
       deleted_at = excluded.deleted_at, updated_at = excluded.updated_at
     RETURNING fts_id`,
      [
        entry.id,
        entry.bookId,
        entry.date,
        entry.time ?? null,
        entry.kind,
        payeeId,
        entry.note ?? null,
        entry.refundOf ?? null,
        entry.linkGroupId ?? null,
        entry.isOneOff ? 1 : 0,
        source,
        entry.revision,
        entry.deletedAt ?? null,
        createdOffsetMin,
        createdAt,
        updatedAt,
      ],
    )
  )[0];
  if (row === undefined) throw new Error('SQLite did not return the saved entry row');

  for (const [position, posting] of entry.postings.entries()) {
    await db.execute(
      `INSERT INTO postings (id, entry_id, position, account_id, amount, currency, memo, date, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(entry_id, position) DO UPDATE SET account_id = excluded.account_id, amount = excluded.amount,
        currency = excluded.currency, memo = excluded.memo, date = excluded.date, updated_at = excluded.updated_at`,
      [
        ids.next(),
        entry.id,
        position,
        posting.accountId,
        posting.amount,
        posting.currency,
        posting.memo ?? null,
        entry.date,
        updatedAt,
        updatedAt,
      ],
    );
  }
  await db.execute('DELETE FROM postings WHERE entry_id = ? AND position >= ?', [entry.id, entry.postings.length]);

  if (before !== undefined && before.stored.entry.deletedAt === undefined) {
    await db.execute(
      "INSERT INTO entries_fts(entries_fts, rowid, note, payee_name, memo) VALUES ('delete', ?, ?, ?, ?)",
      searchValues(before.searchId, before.stored.entry, before.payeeName),
    );
  }
  if (entry.deletedAt === undefined) {
    await db.execute(
      'INSERT INTO entries_fts(rowid, note, payee_name, memo) VALUES (?, ?, ?, ?)',
      searchValues(row.fts_id, entry, payeeName),
    );
  }

  const revision = (
    await db.query<{ sequence: number }>(
      'INSERT INTO entry_revisions (id, entry_id, revision, change, snapshot, changed_at) VALUES (?, ?, ?, ?, ?, ?) RETURNING sequence',
      [
        ids.next(),
        entry.id,
        entry.revision,
        change,
        before === undefined ? null : JSON.stringify(before.stored),
        updatedAt,
      ],
    )
  )[0];
  if (revision === undefined) throw new Error('SQLite did not return the saved revision row');
  return revision.sequence;
}

function searchValues(rowId: number, entry: Entry, payeeName: string | null) {
  return [rowId, entry.note ?? null, payeeName, entry.postings.map((line) => line.memo ?? '').join('\n')];
}
