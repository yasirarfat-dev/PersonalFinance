import { compareMinorUnitSums, isMinorUnits, type CurrencyCode, type MinorUnits } from '@pf/money';

import type { Account, Entry, Posting } from './entry';
import { domainError, type DomainError } from './errors';
import type { AccountId } from './ids';
import { err, ok, type Result } from './result';

export interface RefundContext {
  readonly original: Entry;
  readonly previousRefunds: readonly Entry[];
  readonly confirmOverRefund?: boolean;
}

export interface EntryValidation {
  readonly accounts: ReadonlyMap<AccountId, Account>;
  readonly refund?: RefundContext;
}

export function validateEntry(entry: Entry, context: EntryValidation): Result<Entry, DomainError> {
  if (entry.postings.length < 2) return err(domainError('ENTRY_TOO_FEW_POSTINGS'));

  const amountsByCurrency = new Map<CurrencyCode, MinorUnits[]>();
  for (const posting of entry.postings) {
    if (!isMinorUnits(posting.amount)) return err(domainError('AMOUNT_OUT_OF_RANGE'));
    if (posting.amount === 0) return err(domainError('POSTING_ZERO_AMOUNT'));

    const account = context.accounts.get(posting.accountId);
    if (!account) return err(domainError('POSTING_ACCOUNT_MISSING'));
    if (account.bookId !== entry.bookId) return err(domainError('POSTING_FOREIGN_BOOK'));
    if ('currency' in account && account.currency !== posting.currency) {
      return err(domainError('POSTING_CURRENCY_MISMATCH'));
    }

    const amounts = amountsByCurrency.get(posting.currency);
    if (amounts) amounts.push(posting.amount);
    else amountsByCurrency.set(posting.currency, [posting.amount]);
  }

  for (const amounts of amountsByCurrency.values()) {
    if (compareMinorUnitSums(amounts, []) !== 0) return err(domainError('ENTRY_UNBALANCED'));
  }

  if (entry.kind === 'refund' || entry.refundOf !== undefined) return validateRefund(entry, context);
  return ok(entry);
}

function refundCategoryKey(posting: Posting): string {
  return `${posting.accountId}:${posting.currency}`;
}

function validateRefund(entry: Entry, { accounts, refund }: EntryValidation): Result<Entry, DomainError> {
  if (
    !refund ||
    entry.refundOf !== refund.original.id ||
    entry.id === refund.original.id ||
    entry.bookId !== refund.original.bookId ||
    refund.original.refundOf !== undefined
  ) {
    return err(domainError('REFUND_ORIGINAL_REQUIRED'));
  }

  const previous = liveRefunds(refund.original, refund.previousRefunds).filter((item) => item.id !== entry.id);
  const categories = validateRefundCategories(
    refund.original,
    entry.postings,
    previous.flatMap((item) => item.postings),
    accounts,
    entry.deletedAt !== undefined || refund.confirmOverRefund === true,
  );
  return categories.ok ? ok(entry) : categories;
}

function liveRefunds(original: Entry, refunds: readonly Entry[]): Entry[] {
  return refunds.filter(
    (item) => item.refundOf === original.id && item.bookId === original.bookId && item.deletedAt === undefined,
  );
}

/** Recheck live refunds when edits change the purchase that their categories and limits depend on. */
export function validateLinkedRefunds(
  original: Entry,
  refunds: readonly Entry[],
  accounts: EntryValidation['accounts'],
  confirmOverRefund: boolean,
): Result<void, DomainError> {
  const linked = liveRefunds(original, refunds);
  if (linked.length === 0) return ok(undefined);
  if (original.refundOf !== undefined) return err(domainError('REFUND_ORIGINAL_REQUIRED'));
  return validateRefundCategories(
    original,
    linked.flatMap((entry) => entry.postings),
    [],
    accounts,
    confirmOverRefund,
  );
}

function validateRefundCategories(
  originalEntry: Entry,
  refundPostings: readonly Posting[],
  previousPostings: readonly Posting[],
  accounts: EntryValidation['accounts'],
  confirmOverRefund: boolean,
): Result<void, DomainError> {
  const amountsByCategory = new Map<string, { original: MinorUnits[]; refunds: MinorUnits[] }>();
  for (const posting of refundPostings) {
    const account = accounts.get(posting.accountId);
    if (!account) return err(domainError('POSTING_ACCOUNT_MISSING'));
    const { kind } = account;
    if (kind === 'expense' && posting.amount < 0) {
      const key = refundCategoryKey(posting);
      const amounts = amountsByCategory.get(key);
      if (amounts) amounts.refunds.push(posting.amount);
      else amountsByCategory.set(key, { original: [], refunds: [posting.amount] });
    } else if ((kind !== 'asset' && kind !== 'liability') || posting.amount < 0) {
      return err(domainError('REFUND_CATEGORY_MISMATCH'));
    }
  }

  for (const posting of originalEntry.postings) {
    amountsByCategory.get(refundCategoryKey(posting))?.original.push(posting.amount);
  }

  for (const posting of previousPostings) {
    amountsByCategory.get(refundCategoryKey(posting))?.refunds.push(posting.amount);
  }

  let exceedsOriginal = false;
  for (const { original, refunds } of amountsByCategory.values()) {
    if (compareMinorUnitSums(original, []) <= 0) return err(domainError('REFUND_CATEGORY_MISMATCH'));
    if (compareMinorUnitSums([...original, ...refunds], []) < 0) exceedsOriginal = true;
  }

  if (exceedsOriginal && !confirmOverRefund) return err(domainError('REFUND_EXCEEDS_ORIGINAL'));
  return ok(undefined);
}
