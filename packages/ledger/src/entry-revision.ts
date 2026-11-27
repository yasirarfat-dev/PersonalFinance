import type { Entry, Posting } from './entry';
import { domainError, type DomainError } from './errors';
import type { EntryId } from './ids';
import { validateEntry, validateLinkedRefunds, type EntryValidation } from './invariants';
import { err, ok, type Result } from './result';

export interface EntryRevision {
  readonly entryId: EntryId;
  readonly revision: number;
  readonly change: 'update' | 'delete' | 'restore' | 'reconciled_edit';
  readonly snapshot: Entry;
}

export interface EntryEdit {
  readonly entry: Entry;
  readonly revision: EntryRevision;
}

export interface EntryEditOptions {
  readonly linkedRefunds: readonly Entry[];
  readonly confirmReconciledEdit?: boolean;
  readonly confirmOverRefund?: boolean;
}

/** The repository commits the entry and its revision together. */
export function reviseEntry(
  previous: Entry,
  replacement: Entry,
  context: EntryValidation,
  { linkedRefunds, confirmReconciledEdit, confirmOverRefund }: EntryEditOptions,
): Result<EntryEdit, DomainError> {
  if (previous.id !== replacement.id || previous.bookId !== replacement.bookId) {
    return err(domainError('INVALID_ENTRY_EDIT'));
  }

  const wasDeleted = previous.deletedAt !== undefined;
  const isDeleted = replacement.deletedAt !== undefined;
  const reconciledEdit = previous.postings.some(
    (posting, position) =>
      posting.reconciliationId !== undefined &&
      (wasDeleted !== isDeleted ||
        previous.date !== replacement.date ||
        !samePosting(posting, replacement.postings[position])),
  );
  if (reconciledEdit && !confirmReconciledEdit) return err(domainError('RECONCILED_POSTING_LOCKED'));

  const entry = { ...replacement, revision: previous.revision + 1 };
  const validation = validateEntry(
    entry,
    context.refund && confirmOverRefund !== undefined
      ? { ...context, refund: { ...context.refund, confirmOverRefund } }
      : context,
  );
  if (!validation.ok) return validation;
  const changedPostings =
    previous.postings.length !== entry.postings.length ||
    previous.postings.some((posting, position) => !sameAmount(posting, entry.postings[position]));
  if (changedPostings || previous.refundOf !== entry.refundOf) {
    const linked = validateLinkedRefunds(entry, linkedRefunds, context.accounts, confirmOverRefund === true);
    if (!linked.ok) return linked;
  }

  let change: EntryRevision['change'] = 'update';
  if (reconciledEdit) change = 'reconciled_edit';
  else if (isDeleted && !wasDeleted) change = 'delete';
  else if (wasDeleted && !isDeleted) change = 'restore';

  return ok({ entry, revision: { entryId: entry.id, revision: entry.revision, change, snapshot: previous } });
}

function samePosting(previous: Posting, replacement: Posting | undefined): boolean {
  return (
    sameAmount(previous, replacement) &&
    previous.memo === replacement?.memo &&
    previous.reconciliationId === replacement?.reconciliationId
  );
}

function sameAmount(previous: Posting, replacement: Posting | undefined): boolean {
  return (
    previous.accountId === replacement?.accountId &&
    previous.currency === replacement.currency &&
    previous.amount === replacement.amount
  );
}
