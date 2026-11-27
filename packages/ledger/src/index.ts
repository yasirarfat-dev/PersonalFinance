/**
 * @pf/ledger: the pure double-entry domain. Imports only @pf/money. No I/O, clock or randomness (conventions.md § Code).
 *
 * Owner feature: F-PLAT-04 (docs/features.md#f-plat-04). Rules: docs/financial-rules.md (invariants I1–I8, worked examples).
 */
export { andThen, err, isOk, mapResult, ok } from './result';
export type { Err, Ok, Result } from './result';
export { DOMAIN_ERROR_CODES, domainError } from './errors';
export type { DomainError, DomainErrorCode } from './errors';
export { isLocalDate } from './local-date';
export type { LocalDate } from './local-date';
export { isUuid, uuidV7 } from './ids';
export type { AccountId, BookId, EntryId, Uuid } from './ids';
export type {
  Account,
  BalanceAccount,
  Book,
  CategoryAccount,
  Entry,
  EntryDraft,
  EntryKind,
  EquityAccount,
  Posting,
  TradingAccount,
} from './entry';
export {
  buildAdjustment,
  buildBookLink,
  buildExpense,
  buildIncome,
  buildOpeningBalance,
  buildRefund,
  buildSplit,
  buildTransfer,
} from './entry-builders';
export type { Adjustment, BookLink, CategoryLine, Transfer } from './entry-builders';
export { reviseEntry } from './entry-revision';
export type { EntryEdit, EntryEditOptions, EntryRevision } from './entry-revision';
export { validateEntry } from './invariants';
export type { EntryValidation, RefundContext } from './invariants';
export { balanceAsOf, categoryTotals, currencyTotals } from './calculators';
export type { CategoryReport, CategoryTotal, CategoryTotals, CurrencyTotal } from './calculators';
