import { negateMinorUnits, sumMinorUnits, type CurrencyCode, type MinorUnits } from '@pf/money';

import type { Account, Entry } from './entry';
import { domainError, type DomainError } from './errors';
import type { AccountId, BookId } from './ids';
import type { LocalDate } from './local-date';
import { err, ok, type Result } from './result';

export interface CurrencyTotal {
  readonly currency: CurrencyCode;
  readonly amount: MinorUnits;
}

export interface CategoryTotal extends CurrencyTotal {
  readonly categoryId: AccountId;
}

export interface CategoryTotals {
  readonly spending: readonly CategoryTotal[];
  readonly income: readonly CategoryTotal[];
  readonly adjustments: { readonly spending: readonly CategoryTotal[]; readonly income: readonly CategoryTotal[] };
}

export interface CategoryReport {
  readonly bookId: BookId;
  readonly start: LocalDate;
  readonly end: LocalDate;
  readonly asOf?: LocalDate;
  readonly refundAttribution?: 'refund_date' | 'original_date';
}

export function balanceAsOf(
  entries: Iterable<Entry>,
  account: Account,
  currency: CurrencyCode,
  date: LocalDate,
): Result<MinorUnits, DomainError> {
  if ('currency' in account && account.currency !== currency) return err(domainError('POSTING_CURRENCY_MISMATCH'));

  function* amounts(): Iterable<MinorUnits> {
    for (const entry of entries) {
      if (entry.deletedAt !== undefined || entry.bookId !== account.bookId || entry.date > date) continue;
      for (const posting of entry.postings) {
        if (posting.accountId === account.id && posting.currency === currency) yield posting.amount;
      }
    }
  }

  const result = sumMinorUnits(amounts());
  return result.ok ? result : err(domainError(result.error));
}

interface CategoryAmounts {
  readonly kind: 'income' | 'expense';
  readonly isAdjustment: boolean;
  readonly categoryId: AccountId;
  readonly currency: CurrencyCode;
  readonly amounts: MinorUnits[];
}

/** Entries must include the linked originals when refund attribution uses their dates. */
export function categoryTotals(
  entries: readonly Entry[],
  accounts: ReadonlyMap<AccountId, Account>,
  report: CategoryReport,
): Result<CategoryTotals, DomainError> {
  if (report.start > report.end) return err(domainError('INVALID_REPORT_PERIOD'));
  const originalDates = new Map(
    report.refundAttribution === 'original_date'
      ? entries.filter((entry) => entry.bookId === report.bookId).map((entry) => [entry.id, entry.date] as const)
      : [],
  );
  const categories = new Map<string, CategoryAmounts>();

  for (const entry of entries) {
    if (
      entry.bookId !== report.bookId ||
      entry.deletedAt !== undefined ||
      (report.asOf !== undefined && entry.date > report.asOf)
    ) {
      continue;
    }
    const attribution = report.refundAttribution === 'original_date' && entry.refundOf !== undefined;
    const date = attribution ? originalDates.get(entry.refundOf) : entry.date;
    if (date === undefined) return err(domainError('REFUND_ORIGINAL_REQUIRED'));
    if (date < report.start || date > report.end) continue;

    for (const posting of entry.postings) {
      const account = accounts.get(posting.accountId);
      if (!account) return err(domainError('POSTING_ACCOUNT_MISSING'));
      if (account.bookId !== entry.bookId) return err(domainError('POSTING_FOREIGN_BOOK'));
      if (account.kind !== 'expense' && account.kind !== 'income') continue;
      const key = `${account.id}:${posting.currency}`;
      const category = categories.get(key);
      if (category) {
        category.amounts.push(posting.amount);
      } else {
        categories.set(key, {
          categoryId: account.id,
          kind: account.kind,
          isAdjustment: account.subtype === 'adjustment',
          currency: posting.currency,
          amounts: [posting.amount],
        });
      }
    }
  }

  const spending: CategoryTotal[] = [];
  const income: CategoryTotal[] = [];
  const adjustments = { spending: [] as CategoryTotal[], income: [] as CategoryTotal[] };
  for (const { kind, isAdjustment, categoryId, currency, amounts } of categories.values()) {
    const total = sumMinorUnits(amounts);
    if (!total.ok) return err(domainError(total.error));
    const bucket = kind === 'expense' ? 'spending' : 'income';
    const amount = kind === 'expense' ? total.value : negateMinorUnits(total.value);
    const target = isAdjustment ? adjustments[bucket] : bucket === 'spending' ? spending : income;
    target.push({ categoryId, currency, amount });
  }
  return ok({ spending, income, adjustments });
}

export function currencyTotals(lines: Iterable<CurrencyTotal>): Result<readonly CurrencyTotal[], DomainError> {
  const currencies = new Map<CurrencyCode, MinorUnits[]>();
  for (const { currency, amount } of lines) {
    const amounts = currencies.get(currency);
    if (amounts) amounts.push(amount);
    else currencies.set(currency, [amount]);
  }

  const totals: CurrencyTotal[] = [];
  for (const [currency, amounts] of currencies) {
    const total = sumMinorUnits(amounts);
    if (!total.ok) return err(domainError(total.error));
    totals.push({ currency, amount: total.value });
  }
  return ok(totals);
}
