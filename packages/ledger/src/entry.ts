import type { CurrencyCode, MinorUnits } from '@pf/money';

import type { AccountId, BookId, EntryId, Uuid } from './ids';
import type { LocalDate } from './local-date';

export interface Book {
  readonly id: BookId;
  readonly name: string;
  readonly kind: 'personal' | 'business';
  readonly baseCurrency: CurrencyCode;
}

interface AccountIdentity {
  readonly id: AccountId;
  readonly bookId: BookId;
}

export type BalanceAccount = AccountIdentity & {
  readonly currency: CurrencyCode;
} & (
    | {
        readonly kind: 'asset';
        readonly subtype?:
          | 'cash'
          | 'bank'
          | 'mobile_wallet'
          | 'savings'
          | 'receivable'
          | 'investment'
          | 'property'
          | 'book_stake'
          | 'other';
      }
    | { readonly kind: 'liability'; readonly subtype?: 'credit_card' | 'loan' | 'payable' | 'other' }
  );

export interface CategoryAccount extends AccountIdentity {
  readonly kind: 'expense' | 'income';
  readonly subtype?: 'category' | 'adjustment' | 'book_link';
}

export interface EquityAccount extends AccountIdentity {
  readonly kind: 'equity';
  readonly subtype: 'opening_balance' | 'owner_contributions' | 'owner_draws';
}

export interface TradingAccount extends AccountIdentity {
  readonly kind: 'trading';
  readonly currency: CurrencyCode;
}

export type Account = BalanceAccount | CategoryAccount | EquityAccount | TradingAccount;

export interface EntryDraft {
  readonly id: EntryId;
  readonly bookId: BookId;
  readonly date: LocalDate;
  readonly time?: string;
  readonly note?: string;
  readonly isOneOff?: boolean;
}

export type EntryKind =
  | 'expense'
  | 'income'
  | 'transfer'
  | 'split'
  | 'refund'
  | 'adjustment'
  | 'opening'
  | 'exchange'
  | 'book_link'
  | 'investment';

export interface Posting {
  readonly accountId: AccountId;
  readonly amount: MinorUnits;
  readonly currency: CurrencyCode;
  readonly memo?: string;
  readonly reconciliationId?: Uuid;
}

export interface Entry extends EntryDraft {
  readonly kind: EntryKind;
  readonly postings: readonly Posting[];
  readonly refundOf?: EntryId;
  readonly linkGroupId?: Uuid;
  readonly revision: number;
  readonly deletedAt?: number;
}
