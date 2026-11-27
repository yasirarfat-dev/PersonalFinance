import { isMinorUnits, negateMinorUnits, sumMinorUnits, type CurrencyCode, type MinorUnits } from '@pf/money';

import type {
  Account,
  BalanceAccount,
  CategoryAccount,
  Entry,
  EntryDraft,
  EntryKind,
  EquityAccount,
  TradingAccount,
} from './entry';
import { domainError, type DomainError } from './errors';
import type { AccountId, Uuid } from './ids';
import { validateEntry, type RefundContext } from './invariants';
import { err, ok, type Result } from './result';

export interface CategoryLine {
  readonly category: CategoryAccount;
  readonly amount: MinorUnits;
  readonly memo?: string;
}

interface PostingLine {
  readonly account: Account;
  readonly amount: MinorUnits;
  readonly currency: CurrencyCode;
  readonly memo?: string;
}

function buildEntry(
  draft: EntryDraft,
  kind: EntryKind,
  lines: readonly PostingLine[],
  links: Pick<Entry, 'refundOf' | 'linkGroupId'> = {},
  refund?: RefundContext,
): Result<Entry, DomainError> {
  const accounts = new Map<AccountId, Account>();
  const postings = [];
  for (const { account, ...line } of lines) {
    if (account.bookId !== draft.bookId) return err(domainError('POSTING_FOREIGN_BOOK'));
    const knownAccount = accounts.get(account.id);
    if (knownAccount && knownAccount.kind !== account.kind) return err(domainError('INVALID_ENTRY_ACCOUNTS'));
    accounts.set(account.id, account);
    postings.push({ accountId: account.id, ...line });
  }
  return validateEntry({ ...draft, ...links, kind, revision: 1, postings }, { accounts, ...(refund && { refund }) });
}

function positiveAmount(amount: MinorUnits): Result<MinorUnits, DomainError> {
  if (!isMinorUnits(amount)) return err(domainError('AMOUNT_OUT_OF_RANGE'));
  if (amount === 0) return err(domainError('POSTING_ZERO_AMOUNT'));
  if (amount < 0) return err(domainError('INVALID_AMOUNT'));
  return ok(amount);
}

function buildPayment(
  draft: EntryDraft,
  kind: 'expense' | 'income' | 'split',
  account: BalanceAccount,
  amount: MinorUnits,
  categories: readonly CategoryLine[],
): Result<Entry, DomainError> {
  const payment = positiveAmount(amount);
  if (!payment.ok) return payment;
  const categoryKind = kind === 'income' ? 'income' : 'expense';
  const lines: PostingLine[] = [];
  for (const { category, amount: lineAmount, ...line } of categories) {
    if (category.kind !== categoryKind) return err(domainError('INVALID_ENTRY_ACCOUNTS'));
    const allocation = positiveAmount(lineAmount);
    if (!allocation.ok) return allocation;
    lines.push({
      ...line,
      account: category,
      amount: kind === 'income' ? negateMinorUnits(lineAmount) : lineAmount,
      currency: account.currency,
    });
  }
  lines.push({ account, amount: kind === 'income' ? amount : negateMinorUnits(amount), currency: account.currency });
  return buildEntry(draft, kind, lines);
}

export function buildExpense(
  draft: EntryDraft,
  account: BalanceAccount,
  line: CategoryLine,
): Result<Entry, DomainError> {
  return buildPayment(draft, 'expense', account, line.amount, [line]);
}

export function buildIncome(
  draft: EntryDraft,
  account: BalanceAccount,
  line: CategoryLine,
): Result<Entry, DomainError> {
  if (account.kind !== 'asset') return err(domainError('INVALID_ENTRY_ACCOUNTS'));
  return buildPayment(draft, 'income', account, line.amount, [line]);
}

export function buildSplit(
  draft: EntryDraft,
  account: BalanceAccount,
  paid: MinorUnits,
  categories: readonly CategoryLine[],
): Result<Entry, DomainError> {
  if (new Set(categories.map(({ category }) => category.id)).size < 2)
    return err(domainError('INVALID_ENTRY_ACCOUNTS'));
  return buildPayment(draft, 'split', account, paid, categories);
}

export interface Transfer {
  readonly from: BalanceAccount;
  readonly to: BalanceAccount;
  readonly sent: MinorUnits;
  readonly fee?: CategoryLine;
  readonly exchange?: {
    readonly received: MinorUnits;
    readonly fromTrading: TradingAccount;
    readonly toTrading: TradingAccount;
  };
}

export function buildTransfer(
  draft: EntryDraft,
  { from, to, sent, fee, exchange }: Transfer,
): Result<Entry, DomainError> {
  if (from.id === to.id) return err(domainError('INVALID_ENTRY_ACCOUNTS'));
  if ((from.currency !== to.currency) !== (exchange !== undefined))
    return err(domainError('POSTING_CURRENCY_MISMATCH'));
  const principal = positiveAmount(sent);
  if (!principal.ok) return principal;

  const lines: PostingLine[] = [];
  let debit = negateMinorUnits(sent);
  if (fee) {
    if (fee.category.kind !== 'expense') return err(domainError('INVALID_ENTRY_ACCOUNTS'));
    const feeAmount = positiveAmount(fee.amount);
    if (!feeAmount.ok) return feeAmount;
    const withdrawal = sumMinorUnits([debit, negateMinorUnits(fee.amount)]);
    if (!withdrawal.ok) return err(domainError(withdrawal.error));
    debit = withdrawal.value;
    lines.push({
      account: fee.category,
      amount: fee.amount,
      currency: from.currency,
      ...(fee.memo !== undefined && { memo: fee.memo }),
    });
  }
  lines.unshift({ account: from, amount: debit, currency: from.currency });

  if (exchange) {
    const received = positiveAmount(exchange.received);
    if (!received.ok) return received;
    lines.push(
      { account: exchange.fromTrading, amount: sent, currency: from.currency },
      { account: exchange.toTrading, amount: negateMinorUnits(received.value), currency: to.currency },
      { account: to, amount: received.value, currency: to.currency },
    );
  } else {
    lines.splice(1, 0, { account: to, amount: sent, currency: to.currency });
  }
  return buildEntry(draft, exchange ? 'exchange' : 'transfer', lines);
}

export function buildRefund(
  draft: EntryDraft,
  destination: BalanceAccount,
  categories: readonly CategoryLine[],
  context: RefundContext,
): Result<Entry, DomainError> {
  const lines: PostingLine[] = [];
  const amounts: MinorUnits[] = [];
  for (const { category, amount, ...line } of categories) {
    const allocation = positiveAmount(amount);
    if (!allocation.ok) return allocation;
    amounts.push(amount);
    lines.push({ ...line, account: category, amount: negateMinorUnits(amount), currency: destination.currency });
  }
  const total = sumMinorUnits(amounts);
  if (!total.ok) return err(domainError(total.error));
  lines.push({ account: destination, amount: total.value, currency: destination.currency });
  return buildEntry(draft, 'refund', lines, { refundOf: context.original.id }, context);
}

export interface Adjustment {
  readonly account: BalanceAccount;
  readonly recorded: MinorUnits;
  readonly actual: MinorUnits;
  readonly unrecordedExpense: CategoryAccount;
  readonly unrecordedIncome: CategoryAccount;
}

export function buildAdjustment(
  draft: EntryDraft,
  { account, recorded, actual, unrecordedExpense, unrecordedIncome }: Adjustment,
): Result<Entry, DomainError> {
  if (!isMinorUnits(recorded) || !isMinorUnits(actual)) return err(domainError('AMOUNT_OUT_OF_RANGE'));
  const delta = sumMinorUnits([actual, negateMinorUnits(recorded)]);
  if (!delta.ok) return err(domainError(delta.error));
  const category = delta.value < 0 ? unrecordedExpense : unrecordedIncome;
  if (category.subtype !== 'adjustment' || category.kind !== (delta.value < 0 ? 'expense' : 'income')) {
    return err(domainError('INVALID_ENTRY_ACCOUNTS'));
  }
  return buildEntry(draft, 'adjustment', [
    { account: category, amount: negateMinorUnits(delta.value), currency: account.currency },
    { account, amount: delta.value, currency: account.currency },
  ]);
}

export function buildOpeningBalance(
  draft: EntryDraft,
  account: BalanceAccount,
  equity: EquityAccount,
  balance: MinorUnits,
): Result<Entry, DomainError> {
  if (!isMinorUnits(balance)) return err(domainError('AMOUNT_OUT_OF_RANGE'));
  if (equity.subtype !== 'opening_balance') return err(domainError('INVALID_ENTRY_ACCOUNTS'));
  return buildEntry(draft, 'opening', [
    { account, amount: balance, currency: account.currency },
    { account: equity, amount: negateMinorUnits(balance), currency: account.currency },
  ]);
}

export interface BookLink {
  readonly mode: 'contribution' | 'owner_pay' | 'return_of_money';
  readonly linkGroupId: Uuid;
  readonly amount: MinorUnits;
  readonly personal: {
    readonly draft: EntryDraft;
    readonly account: BalanceAccount;
    readonly offset: BalanceAccount | CategoryAccount;
  };
  readonly business: { readonly draft: EntryDraft; readonly account: BalanceAccount; readonly offset: EquityAccount };
}

/** Return the pair together so callers can commit both halves atomically (I4). */
export function buildBookLink({
  mode,
  linkGroupId,
  amount,
  personal,
  business,
}: BookLink): Result<readonly [Entry, Entry], DomainError> {
  if (
    personal.draft.bookId === business.draft.bookId ||
    personal.draft.id === business.draft.id ||
    personal.draft.date !== business.draft.date ||
    personal.account.kind !== 'asset' ||
    business.account.kind !== 'asset' ||
    personal.account.id === personal.offset.id ||
    business.offset.subtype !== (mode === 'contribution' ? 'owner_contributions' : 'owner_draws')
  ) {
    return err(domainError('INVALID_BOOK_LINK'));
  }

  const personalOffset = personal.offset;
  const validOffset =
    mode === 'owner_pay'
      ? personalOffset.kind === 'income' && personalOffset.subtype === 'book_link'
      : personalOffset.kind === 'asset' && personalOffset.subtype === 'book_stake';
  if (!validOffset) return err(domainError('INVALID_BOOK_LINK'));
  if (personal.account.currency !== business.account.currency) return err(domainError('POSTING_CURRENCY_MISMATCH'));
  const positive = positiveAmount(amount);
  if (!positive.ok) return positive;

  const currency = personal.account.currency;
  const opposite = negateMinorUnits(amount);
  const personalChange = mode === 'contribution' ? opposite : amount;
  const businessChange = mode === 'contribution' ? amount : opposite;
  const personalEntry = buildEntry(
    personal.draft,
    'book_link',
    [
      { account: personal.account, amount: personalChange, currency },
      { account: personalOffset, amount: businessChange, currency },
    ],
    { linkGroupId },
  );
  if (!personalEntry.ok) return personalEntry;

  const businessEntry = buildEntry(
    business.draft,
    'book_link',
    [
      { account: business.account, amount: businessChange, currency },
      { account: business.offset, amount: personalChange, currency },
    ],
    { linkGroupId },
  );
  return businessEntry.ok ? ok([personalEntry.value, businessEntry.value]) : businessEntry;
}
