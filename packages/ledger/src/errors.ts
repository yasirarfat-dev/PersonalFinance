/**
 * Domain error codes. Each code maps 1:1 to the i18n key `errors:<CODE>` and to one next action
 * (architecture.md § Error handling). Add codes here; never reuse or rename a published one.
 */
export const DOMAIN_ERROR_CODES = [
  'ENTRY_TOO_FEW_POSTINGS', // I1
  'POSTING_ZERO_AMOUNT', // I1
  'ENTRY_UNBALANCED', // I2
  'POSTING_CURRENCY_MISMATCH', // I3
  'POSTING_ACCOUNT_MISSING', // I3/I4
  'POSTING_FOREIGN_BOOK', // I4
  'AMOUNT_OUT_OF_RANGE', // I6
  'REFUND_ORIGINAL_REQUIRED', // I7
  'REFUND_CATEGORY_MISMATCH', // I7
  'REFUND_EXCEEDS_ORIGINAL', // I7 (warning-level)
  'RECONCILED_POSTING_LOCKED', // I8
  'INVALID_ENTRY_EDIT',
  'INVALID_AMOUNT',
  'INVALID_ENTRY_ACCOUNTS',
  'INVALID_BOOK_LINK',
  'INVALID_REPORT_PERIOD',
] as const;

export type DomainErrorCode = (typeof DOMAIN_ERROR_CODES)[number];

export interface DomainError {
  readonly code: DomainErrorCode;
  /** Non-sensitive context for diagnostics. Never put amounts, notes, payees or names here (D-019). */
  readonly details?: Readonly<Record<string, string | number | boolean>>;
}

export const domainError = (code: DomainErrorCode, details?: DomainError['details']): DomainError =>
  details === undefined ? { code } : { code, details };
