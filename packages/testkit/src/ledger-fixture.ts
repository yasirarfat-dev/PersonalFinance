import type { EntrySource } from '@pf/core';
import {
  buildExpense,
  buildIncome,
  buildOpeningBalance,
  buildRefund,
  buildSplit,
  buildTransfer,
  isLocalDate,
  type Account,
  type AccountId,
  type BalanceAccount,
  type Book,
  type BookId,
  type CategoryAccount,
  type Entry,
  type EntryDraft,
  type EntryId,
  type LocalDate,
  type Result,
  type Uuid,
} from '@pf/ledger';
import { convertMoney, isoCurrency, minorUnits, parseRate, sumMinorUnits } from '@pf/money';

import { createSequentialIds } from './fakes';

export const heavy10y = { seed: 'heavy-10y', entries: 100_000, years: 10 } as const;

interface FixtureOptions {
  readonly seed: string;
  readonly entries: number;
  readonly years: number;
}

type Named<T> = T & { readonly name: string };

interface Payee {
  readonly id: Uuid;
  readonly name: string;
}

interface FixtureEntry {
  readonly entry: Entry;
  readonly source: EntrySource;
  readonly payeeId?: Uuid;
}

function currencyFor(code: string) {
  const currency = isoCurrency(code);
  if (currency === undefined) throw new Error(`Fixture needs currency ${code}`);
  return currency;
}

const bdt = currencyFor('BDT');
const usd = currencyFor('USD');
const jpy = currencyFor('JPY');

const everydayCategories = [
  'Dining',
  'Transit',
  'Fuel',
  'Electricity',
  'Water',
  'Internet',
  'Mobile data',
  'Repairs',
  'Household',
  'Laundry',
  'Pharmacy',
  'Medical care',
  'Dental care',
  'Insurance',
  'Education',
  'Books',
  'Subscriptions',
  'Music',
  'Games',
  'Fitness',
  'Clothing',
  'Shoes',
  'Personal care',
  'Gifts',
  'Donations',
  'Childcare',
  'Pet care',
  'Parking',
  'Taxi',
  'Trips',
  'Hotels',
  'Airfare',
  'Home supplies',
  'Appliances',
  'Office supplies',
  'Postage',
  'Miscellaneous',
];

const merchants = [
  'Corner market',
  'Riverside café',
  'Station kiosk',
  'City bus',
  'Green market',
  'Canal bakery',
  'Local pharmacy',
  'Community bookshop',
  'Neighbourhood market',
  'Parkside groceries',
  'Roadside fuel',
  'Central depot',
  'Online market',
  'Cinema',
  'School canteen',
  'East market',
  'Village dairy',
  'West bazaar',
  'Stationery counter',
  'Cycling shop',
  'Coffee stand',
  'Public library',
  'Repair shop',
  'Community centre',
];

const firstYear = 2016;

function take<T>(result: Result<T, unknown>): T {
  if (!result.ok) throw new Error(`Fixture entry failed validation: ${JSON.stringify(result.error)}`);
  return result.value;
}

function calendarDate(year: number, month: number, day: number): LocalDate {
  const value = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  if (!isLocalDate(value)) throw new Error('Invalid fixture date');
  return value;
}

/** An unsigned seeded PRNG with the same sequence on Node and Hermes. */
function seededRandom(seed: string): (limit: number) => number {
  let state = 2166136261;
  for (let index = 0; index < seed.length; index += 1) state = Math.imul(state ^ seed.charCodeAt(index), 16777619);
  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 0x1_0000_0000) * limit);
  };
}

function pick<T>(values: readonly T[], index: number): T {
  const item = values[index];
  if (item === undefined) throw new Error('Invalid fixture index');
  return item;
}

/** Generate a single book in chronological order. Each refund follows its original, and IDs are stable for a seed. */
export function createLedgerFixture({ seed, entries, years }: FixtureOptions) {
  if (!Number.isSafeInteger(entries) || entries < 0 || !Number.isSafeInteger(years) || years < 1 || years > 100) {
    throw new RangeError('Fixture needs a non-negative entry count and 1 to 100 years');
  }
  const makeIds = createSequentialIds();
  const book: Book = {
    id: makeIds.next() as BookId,
    name: 'Fixture personal book',
    kind: 'personal',
    baseCurrency: bdt.code,
  };
  const identity = () => ({ id: makeIds.next() as AccountId, bookId: book.id });
  const asset = (
    name: string,
    subtype: NonNullable<Extract<BalanceAccount, { kind: 'asset' }>['subtype']>,
    currency = bdt,
  ): Named<BalanceAccount> => ({ ...identity(), name, kind: 'asset', subtype, currency: currency.code });
  const bank = asset('Current account', 'bank');
  const cash = asset('Cash', 'cash');
  const wallet = asset('Mobile wallet', 'mobile_wallet');
  const savings = asset('Savings', 'savings');
  const card: Named<BalanceAccount> = {
    ...identity(),
    name: 'Credit card',
    kind: 'liability',
    subtype: 'credit_card',
    currency: bdt.code,
  };
  const dollarBank = asset('US dollar account', 'bank', usd);
  const yenBank = asset('Yen account', 'bank', jpy);
  const accounts = [
    bank,
    cash,
    wallet,
    savings,
    card,
    dollarBank,
    yenBank,
    asset('Travel cash', 'cash', usd),
    asset('Yen cash', 'cash', jpy),
    asset('Emergency savings', 'savings'),
    asset('Household wallet', 'mobile_wallet'),
    asset('Investments', 'investment'),
  ];
  const category = (name: string, kind: CategoryAccount['kind']): Named<CategoryAccount> => ({
    ...identity(),
    name,
    kind,
    subtype: 'category',
  });
  const salary = category('Salary', 'income');
  const rent = category('Rent', 'expense');
  const groceries = category('Groceries', 'expense');
  const fees = category('Fees', 'expense');
  const everyday = everydayCategories.map((name) => category(name, 'expense'));
  const otherIncome = ['Freelance', 'Interest', 'Gifts received', 'Rebates'].map((name) => category(name, 'income'));
  const categories = [salary, ...otherIncome, rent, groceries, fees, ...everyday];
  const opening = { ...identity(), name: 'Opening balance', kind: 'equity', subtype: 'opening_balance' } as const;
  const trading = (currency: typeof bdt) =>
    ({ ...identity(), name: currency.code, kind: 'trading', currency: currency.code }) as const;
  const bdtTrading = trading(bdt);
  const usdTrading = trading(usd);
  const jpyTrading = trading(jpy);
  const payees = merchants.map((name) => ({ id: makeIds.next(), name }));
  const fundingAccounts = [cash, cash, cash, bank, wallet, card, card, dollarBank, yenBank, ...accounts.slice(7)];
  const lastYear = firstYear + years - 1;
  const start = calendarDate(firstYear, 1, 1);
  const end = calendarDate(lastYear, 12, 31);

  function* transactions(): Generator<FixtureEntry> {
    const random = seededRandom(seed);
    const ids = createSequentialIds();
    const months = years * 12;
    // Reserve a separate ID range for entries so catalog additions cannot renumber the ledger.
    for (let reserved = 0; reserved < 128; reserved += 1) ids.next();
    const draft = (date: LocalDate, note: string): EntryDraft => ({
      id: ids.next() as EntryId,
      bookId: book.id,
      date,
      note,
    });
    const groceryPayee = pick(payees, 0);
    let outstandingCardCharges: ReturnType<typeof minorUnits>[] = [];
    for (let monthIndex = 0; monthIndex < months; monthIndex += 1) {
      const year = firstYear + Math.floor(monthIndex / 12);
      const month = (monthIndex % 12) + 1;
      const count = Math.ceil(((monthIndex + 1) / months) * entries) - Math.ceil((monthIndex / months) * entries);
      const date = (day: number) => calendarDate(year, month, day);
      const scheduled: FixtureEntry[] = [];
      const add = (entry: Result<Entry, unknown>, source: EntrySource, payee?: Payee) => {
        if (scheduled.length < count)
          scheduled.push({ entry: take(entry), source, ...(payee && { payeeId: payee.id }) });
      };
      if (count === 0) continue;
      if (monthIndex === 0 && count > accounts.length) {
        for (const account of accounts) {
          const balance = account.id === card.id ? -350_00 : account.currency === bdt.code ? 25_000_00 : 35_000;
          add(buildOpeningBalance(draft(date(1), 'Opening balance'), account, opening, minorUnits(balance)), 'manual');
        }
        outstandingCardCharges.push(minorUnits(350_00));
      }
      add(
        buildIncome(draft(date(1), 'Monthly salary'), bank, { category: salary, amount: minorUnits(180_000_00) }),
        'schedule',
      );
      add(
        buildExpense(draft(date(3), 'Monthly rent'), bank, { category: rent, amount: minorUnits(24_000_00) }),
        'schedule',
      );
      if (outstandingCardCharges.length > 0 && scheduled.length < count) {
        add(
          buildTransfer(draft(date(5), 'Credit card statement payment'), {
            from: bank,
            to: card,
            sent: take(sumMinorUnits(outstandingCardCharges)),
          }),
          'schedule',
        );
        outstandingCardCharges = [];
      }
      add(
        buildTransfer(draft(date(6), 'Monthly savings'), { from: bank, to: savings, sent: minorUnits(8_000_00) }),
        'schedule',
      );
      add(
        buildTransfer(draft(date(7), 'Cash withdrawal'), {
          from: wallet,
          to: cash,
          sent: minorUnits(6_000_00),
          fee: { category: fees, amount: minorUnits(111_00) },
        }),
        'manual',
      );
      add(
        buildTransfer(draft(date(7), 'Mobile wallet top-up'), { from: bank, to: wallet, sent: minorUnits(8_000_00) }),
        'manual',
      );
      const foreign = month % 2 === 0 ? usd : jpy;
      const amount = minorUnits(foreign === usd ? 30_00 : 6_000);
      const rate = take(parseRate(foreign === usd ? '119.5' : '0.8'));
      add(
        buildTransfer(draft(date(9), 'Travel money exchange'), {
          from: bank,
          to: foreign === usd ? dollarBank : yenBank,
          sent: take(convertMoney({ amount, currency: foreign }, bdt, rate)).amount,
          exchange: { received: amount, fromTrading: bdtTrading, toTrading: foreign === usd ? usdTrading : jpyTrading },
        }),
        'manual',
      );
      const splitLines = [
        { category: groceries, amount: minorUnits(2_400_00), memo: 'Fresh produce' },
        { category: pick(everyday, 8), amount: minorUnits(500_00), memo: 'Kitchen supplies' },
      ];
      if (scheduled.length < count) {
        const receipt = take(
          buildSplit(
            draft(date(14), 'Weekly market receipt'),
            bank,
            take(sumMinorUnits(splitLines.map((line) => line.amount))),
            splitLines,
          ),
        );
        add({ ok: true, value: receipt }, 'manual', groceryPayee);
        add(
          buildRefund(
            draft(date(21), 'Returned market order'),
            bank,
            [{ category: groceries, amount: minorUnits(600_00) }],
            {
              original: receipt,
              previousRefunds: [],
            },
          ),
          'manual',
          groceryPayee,
        );
      }
      if (monthIndex % 3 === 0) {
        const sideIncome = pick(otherIncome, Math.floor(monthIndex / 3) % otherIncome.length);
        add(
          buildIncome(draft(date(20), 'Other income'), bank, { category: sideIncome, amount: minorUnits(3_000_00) }),
          'manual',
        );
      }
      const daysInMonth = isLocalDate(`${String(year)}-${String(month).padStart(2, '0')}-31`)
        ? 31
        : isLocalDate(`${String(year)}-${String(month).padStart(2, '0')}-30`)
          ? 30
          : isLocalDate(`${String(year)}-02-29`)
            ? 29
            : 28;
      const remaining = count - scheduled.length;
      for (let index = 0; index < remaining; index += 1) {
        const funding = pick(fundingAccounts, random(fundingAccounts.length));
        const expense = pick(everyday, random(everyday.length));
        const payee = pick(payees, random(payees.length));
        const day = 1 + Math.floor((index / Math.max(1, remaining - 1)) * (daysInMonth - 1));
        const line = { category: expense, amount: minorUnits(75 + random(6500)) };
        add(buildExpense(draft(date(day), expense.name), funding, line), 'manual', payee);
        if (funding.id === card.id) outstandingCardCharges.push(line.amount);
      }
      scheduled.sort((a, b) => (a.entry.date < b.entry.date ? -1 : Number(a.entry.date !== b.entry.date)));
      yield* scheduled;
    }
  }

  const catalog: readonly Named<Account>[] = [...accounts, ...categories, opening, bdtTrading, usdTrading, jpyTrading];
  return { book, accounts, categories, catalog, payees, start, end, transactions };
}
