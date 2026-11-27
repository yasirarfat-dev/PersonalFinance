/// <reference types="node" />
import { readFileSync } from 'node:fs';

import { convertMoney, minorUnits, negateMinorUnits, parseRate, sumMinorUnits } from '@pf/money';
import { describe, expect, it } from 'vitest';

import {
  accountMap,
  bank,
  bdt,
  bdtTrading,
  business,
  businessBank,
  card,
  care,
  cash,
  checked,
  clothing,
  contributions,
  date,
  dining,
  dollarBank,
  draft,
  draws,
  fees,
  groceries,
  household,
  linkGroupId,
  opening,
  ownerPay,
  personal,
  stake,
  unrecordedExpense,
  unrecordedIncome,
  usd,
  usdTrading,
  wallet,
} from './entry-test-helpers';
import {
  balanceAsOf,
  buildAdjustment,
  buildBookLink,
  buildExpense,
  buildOpeningBalance,
  buildRefund,
  buildSplit,
  buildTransfer,
  categoryTotals,
  currencyTotals,
  type Account,
  type BalanceAccount,
  type CategoryReport,
  type Entry,
} from './index';

interface LedgerExamples {
  ex1: {
    currency: string;
    cashOut: number;
    fee: number;
    walletBalance: number;
    cashBalance: number;
    spending: number;
    netWorthChange: number;
  };
  ex2: {
    purchaseDate: string;
    refundDate: string;
    purchase: number;
    refund: number;
    marchSpending: number;
    aprilSpending: number;
    marchWithRefundAttribution: number;
    bankBalance: number;
  };
  ex3: {
    purchaseDate: string;
    repaymentDate: string;
    purchase: number;
    cardAfterPurchase: number;
    cardAfterRepayment: number;
    bankAfterRepayment: number;
    maySpending: number;
    juneSpending: number;
    netWorthAfterPurchase: number;
    netWorthAfterRepayment: number;
  };
  ex4: {
    contribution: number;
    personalSavingsChange: number;
    stakeChange: number;
    businessBankChange: number;
    contributionsEquityChange: number;
    ownerPay: number;
    drawsEquityChange: number;
    businessPaymentChange: number;
    personalPayChange: number;
    personalIncome: number;
    stakeAfterReturn: number;
  };
  ex5: {
    sent: number;
    fee: number;
    received: number;
    usdBankChange: number;
    usdTradingChange: number;
    bdtTradingChange: number;
    feeRate: string;
    convertedFee: number;
    usdRemaining: number;
    laterRate: string;
    earlierValuation: number;
    laterValuation: number;
    revaluation: number;
  };
  ex6: {
    paid: number;
    groceries: number;
    household: number;
    personalCare: number;
    cashChange: number;
  };
  ex9: {
    recordedCash: number;
    countedCash: number;
    unrecordedExpense: number;
  };
}

function fixture<Name extends keyof LedgerExamples>(name: Name): LedgerExamples[Name] {
  const file = new URL(`../../testkit/golden/${name}.json`, import.meta.url);
  // The golden files are checked-in fixtures keyed by their worked example.
  return JSON.parse(readFileSync(file, 'utf8')) as LedgerExamples[Name];
}

const ex1 = fixture('ex1');
const ex2 = fixture('ex2');
const ex3 = fixture('ex3');
const ex4 = fixture('ex4');
const ex5 = fixture('ex5');
const ex6 = fixture('ex6');
const ex9 = fixture('ex9');

const amount = minorUnits;
const year: CategoryReport = { bookId: personal, start: date('2026-01-01'), end: date('2026-12-31') };
const anytime = (entries: readonly Entry[], ...accounts: Account[]) =>
  checked(categoryTotals(entries, accountMap(...accounts), year));
const balance = (entries: readonly Entry[], account: BalanceAccount, on = year.end) =>
  checked(balanceAsOf(entries, account, account.currency, on));
const net = (entries: readonly Entry[], ...accounts: BalanceAccount[]) =>
  checked(
    currencyTotals(accounts.map((account) => ({ currency: account.currency, amount: balance(entries, account) }))),
  );

describe('ledger worked examples', () => {
  it('F-PLAT-04.AC3 F-PLAT-06.AC2 Example 1 records only the cash-out fee as spending', () => {
    const entries = [
      checked(
        buildTransfer(draft(1), {
          from: wallet,
          to: cash,
          sent: amount(ex1.cashOut),
          fee: { category: fees, amount: amount(ex1.fee) },
        }),
      ),
    ];
    expect(balance(entries, wallet)).toBe(ex1.walletBalance);
    expect(balance(entries, cash)).toBe(ex1.cashBalance);
    expect(anytime(entries, wallet, cash, fees).spending).toEqual([
      { categoryId: fees.id, currency: ex1.currency, amount: ex1.spending },
    ]);
    expect(net(entries, wallet, cash)).toEqual([{ currency: ex1.currency, amount: ex1.netWorthChange }]);
  });

  it('F-PLAT-04.AC3 F-PLAT-06.AC2 Example 2 attributes a partial refund to either period', () => {
    const purchase = checked(
      buildExpense(draft(1, ex2.purchaseDate), bank, { category: clothing, amount: amount(ex2.purchase) }),
    );
    const refund = checked(
      buildRefund(draft(2, ex2.refundDate), bank, [{ category: clothing, amount: amount(ex2.refund) }], {
        original: purchase,
        previousRefunds: [],
      }),
    );
    const entries = [refund, purchase];
    const accounts = accountMap(bank, clothing);
    const march: CategoryReport = { ...year, start: date('2026-03-01'), end: date('2026-03-31') };
    const april: CategoryReport = { ...year, start: date('2026-04-01'), end: date('2026-04-30') };
    const original = { refundAttribution: 'original_date' } as const;
    expect(checked(categoryTotals(entries, accounts, march)).spending[0]?.amount).toBe(ex2.marchSpending);
    expect(checked(categoryTotals(entries, accounts, april)).spending[0]?.amount).toBe(ex2.aprilSpending);
    expect(checked(categoryTotals(entries, accounts, { ...march, ...original })).spending[0]?.amount).toBe(
      ex2.marchWithRefundAttribution,
    );
    expect(checked(categoryTotals(entries, accounts, { ...april, ...original })).spending).toEqual([]);
    expect(
      checked(categoryTotals(entries, accounts, { ...march, ...original, asOf: march.end })).spending[0]?.amount,
    ).toBe(ex2.marchSpending);
    expect(anytime(entries, bank, clothing).income).toEqual([]);
    expect(balance(entries, bank)).toBe(ex2.bankBalance);
  });

  it('F-PLAT-04.AC3 F-PLAT-06.AC2 Example 3 spends at card purchase and pays the liability later', () => {
    const purchase = checked(
      buildExpense(draft(1, ex3.purchaseDate), card, { category: dining, amount: amount(ex3.purchase) }),
    );
    const repayment = checked(
      buildTransfer(draft(2, ex3.repaymentDate), { from: bank, to: card, sent: amount(ex3.purchase) }),
    );
    const entries = [purchase, repayment];
    const accounts = accountMap(card, bank, dining);
    const may: CategoryReport = { ...year, start: date('2026-05-01'), end: date('2026-05-31') };
    const june: CategoryReport = { ...year, start: date('2026-06-01'), end: date('2026-06-30') };
    expect(balance(entries, card, may.end)).toBe(ex3.cardAfterPurchase);
    expect(balance(entries, card, june.end)).toBe(ex3.cardAfterRepayment);
    expect(balance(entries, bank, june.end)).toBe(ex3.bankAfterRepayment);
    expect(checked(categoryTotals(entries, accounts, may)).spending[0]?.amount).toBe(ex3.maySpending);
    const juneSpending = checked(currencyTotals(checked(categoryTotals(entries, accounts, june)).spending));
    expect(juneSpending.find(({ currency }) => currency === bdt.code)?.amount ?? 0).toBe(ex3.juneSpending);
    expect(net([purchase], card, bank)[0]?.amount).toBe(ex3.netWorthAfterPurchase);
    expect(net(entries, card, bank)[0]?.amount).toBe(ex3.netWorthAfterRepayment);
  });

  it('F-PLAT-04.AC3 F-PLAT-06.AC2 Example 4 keeps contributions and draws within their respective books', () => {
    const pair = {
      personal: { draft: draft(1), account: bank },
      business: { draft: draft(2, undefined, business), account: businessBank },
    };
    const contribution = checked(
      buildBookLink({
        mode: 'contribution',
        amount: amount(ex4.contribution),
        linkGroupId,
        personal: { ...pair.personal, offset: stake },
        business: { ...pair.business, offset: contributions },
      }),
    );
    expect(contribution.map((entry) => entry.linkGroupId)).toEqual([linkGroupId, linkGroupId]);
    expect(balance(contribution, bank)).toBe(ex4.personalSavingsChange);
    expect(balance(contribution, stake)).toBe(ex4.stakeChange);
    expect(balance(contribution, businessBank)).toBe(ex4.businessBankChange);
    expect(checked(balanceAsOf(contribution, contributions, bdt.code, year.end))).toBe(ex4.contributionsEquityChange);
    expect(net(contribution, bank, stake)[0]?.amount).toBe(0);
    const pay = checked(
      buildBookLink({
        mode: 'owner_pay',
        amount: amount(ex4.ownerPay),
        linkGroupId,
        personal: { ...pair.personal, draft: draft(3), offset: ownerPay },
        business: { ...pair.business, draft: draft(4, undefined, business), offset: draws },
      }),
    );
    expect(balance(pay, bank)).toBe(ex4.personalPayChange);
    expect(balance(pay, businessBank)).toBe(ex4.businessPaymentChange);
    expect(checked(balanceAsOf(pay, draws, bdt.code, year.end))).toBe(ex4.drawsEquityChange);
    expect(anytime(pay, bank, ownerPay).income[0]?.amount).toBe(ex4.personalIncome);
    expect(anytime(contribution, bank, stake)).toMatchObject({ spending: [], income: [] });
    expect(
      checked(
        categoryTotals([...contribution, ...pay], accountMap(businessBank, contributions, draws), {
          ...year,
          bookId: business,
        }),
      ),
    ).toMatchObject({ spending: [], income: [] });
    const returned = checked(
      buildBookLink({
        mode: 'return_of_money',
        amount: amount(ex4.ownerPay),
        linkGroupId,
        personal: { ...pair.personal, draft: draft(5), offset: stake },
        business: { ...pair.business, draft: draft(6, undefined, business), offset: draws },
      }),
    );
    expect(anytime(returned, bank, stake).income).toEqual([]);
    expect(balance([...contribution, ...returned], stake)).toBe(ex4.stakeAfterReturn);
  });

  it('F-PLAT-04.AC3 F-PLAT-06.AC2 Example 5 balances each traded currency and isolates the fee from revaluation', () => {
    const exchange = checked(
      buildTransfer(draft(1), {
        from: dollarBank,
        to: bank,
        sent: amount(ex5.sent),
        fee: { category: fees, amount: amount(ex5.fee) },
        exchange: { received: amount(ex5.received), fromTrading: usdTrading, toTrading: bdtTrading },
      }),
    );
    expect(balance([exchange], dollarBank)).toBe(ex5.usdBankChange);
    expect(balance([exchange], bank)).toBe(ex5.received);
    expect(checked(balanceAsOf([exchange], usdTrading, usd.code, year.end))).toBe(ex5.usdTradingChange);
    expect(checked(balanceAsOf([exchange], bdtTrading, bdt.code, year.end))).toBe(ex5.bdtTradingChange);
    const report = anytime([exchange], dollarBank, bank, usdTrading, bdtTrading, fees);
    expect(checked(currencyTotals(report.spending))).toEqual([{ amount: ex5.fee, currency: usd.code }]);
    expect(report.income).toEqual([]);
    const convert = (value: number, rate: string) =>
      checked(convertMoney({ amount: amount(value), currency: usd }, bdt, checked(parseRate(rate)))).amount;
    expect(convert(ex5.fee, ex5.feeRate)).toBe(ex5.convertedFee);
    const oldValue = convert(ex5.usdRemaining, ex5.feeRate);
    const newValue = convert(ex5.usdRemaining, ex5.laterRate);
    expect([oldValue, newValue]).toEqual([ex5.earlierValuation, ex5.laterValuation]);
    expect(checked(sumMinorUnits([newValue, negateMinorUnits(oldValue)]))).toBe(ex5.revaluation);
  });

  it('F-PLAT-04.AC3 F-PLAT-06.AC2 Example 6 attributes split lines to their categories', () => {
    const entry = checked(
      buildSplit(draft(1), cash, amount(ex6.paid), [
        { category: groceries, amount: amount(ex6.groceries), memo: 'Produce' },
        { category: household, amount: amount(ex6.household) },
        { category: care, amount: amount(ex6.personalCare) },
      ]),
    );
    expect(balance([entry], cash)).toBe(ex6.cashChange);
    expect(entry.postings[0]?.memo).toBe('Produce');
    const { spending } = anytime([entry], cash, groceries, household, care);
    expect(spending).toEqual([
      { categoryId: groceries.id, currency: bdt.code, amount: ex6.groceries },
      { categoryId: household.id, currency: bdt.code, amount: ex6.household },
      { categoryId: care.id, currency: bdt.code, amount: ex6.personalCare },
    ]);
    expect(checked(currencyTotals(spending))).toEqual([{ currency: bdt.code, amount: ex6.paid }]);
  });

  it('F-PLAT-04.AC3 F-PLAT-06.AC2 Example 9 reconciles counted cash and shows an adjustment line', () => {
    const initial = checked(buildOpeningBalance(draft(1), cash, opening, amount(ex9.recordedCash)));
    const adjustment = checked(
      buildAdjustment(draft(2), {
        account: cash,
        recorded: amount(ex9.recordedCash),
        actual: amount(ex9.countedCash),
        unrecordedExpense,
        unrecordedIncome,
      }),
    );
    expect(balance([initial, adjustment], cash)).toBe(ex9.countedCash);
    expect(anytime([initial, adjustment], cash, opening, unrecordedExpense)).toEqual({
      spending: [],
      income: [],
      adjustments: {
        spending: [{ categoryId: unrecordedExpense.id, currency: bdt.code, amount: ex9.unrecordedExpense }],
        income: [],
      },
    });
  });
});
