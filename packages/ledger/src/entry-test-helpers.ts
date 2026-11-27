import { isoCurrency } from '@pf/money';

import {
  isLocalDate,
  uuidV7,
  type Account,
  type AccountId,
  type BalanceAccount,
  type BookId,
  type CategoryAccount,
  type EntryDraft,
  type EntryId,
  type EquityAccount,
  type LocalDate,
  type Result,
  type TradingAccount,
} from './index';

const random = new Uint8Array(10);
const taka = isoCurrency('BDT');
const dollar = isoCurrency('USD');
if (!taka || !dollar) throw new Error('The fixture currencies must be in the ISO registry');
export const bdt = taka;
export const usd = dollar;

// These UUIDs are assigned to the indicated entity types for this fixture.
export const personal = uuidV7(1, random) as BookId;
export const business = uuidV7(2, random) as BookId;
export const linkGroupId = uuidV7(3, random);
const accountId = (index: number) => uuidV7(index + 10, random) as AccountId;

export function date(value: string): LocalDate {
  if (!isLocalDate(value)) throw new Error(`Invalid fixture date ${value}`);
  return value;
}

export function draft(index: number, on = '2026-01-01', bookId = personal): EntryDraft {
  // The UUID belongs to an entry created by the fixture.
  return { id: uuidV7(index + 100, random) as EntryId, bookId, date: date(on) };
}

export function checked<T, E>(result: Result<T, E>): T {
  if (!result.ok) throw new Error(`Unexpected fixture error ${JSON.stringify(result.error)}`);
  return result.value;
}

export function accountMap(...accounts: Account[]): ReadonlyMap<AccountId, Account> {
  return new Map(accounts.map((account) => [account.id, account]));
}

export const bank: BalanceAccount = { id: accountId(1), bookId: personal, kind: 'asset', currency: bdt.code };
export const cash: BalanceAccount = { ...bank, id: accountId(2), subtype: 'cash' };
export const wallet: BalanceAccount = { ...bank, id: accountId(3), subtype: 'mobile_wallet' };
export const card: BalanceAccount = { ...bank, id: accountId(4), kind: 'liability', subtype: 'credit_card' };
export const dollarBank: BalanceAccount = { ...bank, id: accountId(5), currency: usd.code };
export const businessBank: BalanceAccount = { ...bank, id: accountId(6), bookId: business };
export const stake: BalanceAccount = { ...bank, id: accountId(7), subtype: 'book_stake' };
export const fees: CategoryAccount = { id: accountId(8), bookId: personal, kind: 'expense' };
export const clothing: CategoryAccount = { ...fees, id: accountId(9) };
export const dining: CategoryAccount = { ...fees, id: accountId(10) };
export const groceries: CategoryAccount = { ...fees, id: accountId(11) };
export const household: CategoryAccount = { ...fees, id: accountId(12) };
export const care: CategoryAccount = { ...fees, id: accountId(13) };
export const salary: CategoryAccount = { ...fees, id: accountId(14), kind: 'income' };
export const ownerPay: CategoryAccount = { ...salary, id: accountId(15), subtype: 'book_link' };
export const unrecordedExpense: CategoryAccount = { ...fees, id: accountId(16), subtype: 'adjustment' };
export const unrecordedIncome: CategoryAccount = { ...salary, id: accountId(17), subtype: 'adjustment' };
export const opening: EquityAccount = {
  id: accountId(18),
  bookId: personal,
  kind: 'equity',
  subtype: 'opening_balance',
};
export const contributions: EquityAccount = {
  id: accountId(19),
  bookId: business,
  kind: 'equity',
  subtype: 'owner_contributions',
};
export const draws: EquityAccount = { ...contributions, id: accountId(20), subtype: 'owner_draws' };
export const bdtTrading: TradingAccount = { id: accountId(21), bookId: personal, kind: 'trading', currency: bdt.code };
export const usdTrading: TradingAccount = { ...bdtTrading, id: accountId(22), currency: usd.code };
