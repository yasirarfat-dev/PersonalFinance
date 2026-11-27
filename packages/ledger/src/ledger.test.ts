import { MAX_MINOR_UNITS, minorUnits } from '@pf/money';
import { describe, expect, it } from 'vitest';

import {
  accountMap,
  bank,
  bdt,
  bdtTrading,
  business,
  businessBank,
  card,
  cash,
  checked,
  clothing,
  date,
  dollarBank,
  draft,
  fees,
  groceries,
  linkGroupId,
  opening,
  personal,
  salary,
  unrecordedExpense,
  unrecordedIncome,
  usd,
  usdTrading,
} from './entry-test-helpers';
import {
  balanceAsOf,
  buildAdjustment,
  buildExpense,
  buildIncome,
  buildOpeningBalance,
  buildRefund,
  buildSplit,
  buildTransfer,
  categoryTotals,
  currencyTotals,
  isUuid,
  reviseEntry,
  uuidV7,
  validateEntry,
  type Entry,
  type Posting,
} from './index';

const amount = minorUnits;
const current = draft(1);
const purchase = checked(buildExpense(current, bank, { category: clothing, amount: amount(100) }));
const [categoryLine, bankLine] = purchase.postings;
if (!categoryLine || !bankLine) throw new Error('The purchase fixture needs two postings');
const accounts = accountMap(bank, card, cash, clothing, dollarBank, groceries, salary, usdTrading, bdtTrading);
const context = { accounts };
const noLinkedRefunds = { linkedRefunds: [] };
const period = { bookId: personal, start: date('2026-01-01'), end: date('2026-01-31') };
const failure = (code: string) => ({ ok: false, error: { code } });

describe('entry invariants', () => {
  it('F-PLAT-04.AC2 rejects missing, zero, out-of-range, foreign and mismatched postings', () => {
    const validate = (...postings: Posting[]) => validateEntry({ ...purchase, postings }, context);
    expect(validate(categoryLine)).toEqual(failure('ENTRY_TOO_FEW_POSTINGS'));
    expect(validate({ ...categoryLine, amount: amount(0) }, bankLine)).toEqual(failure('POSTING_ZERO_AMOUNT'));
    // Exercise the storage boundary with a value whose caller bypassed the brand.
    expect(validate({ ...categoryLine, amount: (MAX_MINOR_UNITS + 1) as Posting['amount'] }, bankLine)).toEqual(
      failure('AMOUNT_OUT_OF_RANGE'),
    );
    expect(validate({ ...categoryLine, amount: amount(101) }, bankLine)).toEqual(failure('ENTRY_UNBALANCED'));
    expect(validate(categoryLine, { ...bankLine, currency: usd.code })).toEqual(failure('POSTING_CURRENCY_MISMATCH'));
    expect(validate({ ...categoryLine, currency: usd.code }, bankLine)).toEqual(failure('ENTRY_UNBALANCED'));
    expect(validate(categoryLine, { ...bankLine, accountId: businessBank.id })).toEqual(
      failure('POSTING_ACCOUNT_MISSING'),
    );
    expect(validateEntry({ ...purchase, bookId: business }, context)).toEqual(failure('POSTING_FOREIGN_BOOK'));
    expect(validate({ ...categoryLine, accountId: usdTrading.id }, bankLine)).toEqual(
      failure('POSTING_CURRENCY_MISMATCH'),
    );
  });

  it('F-PLAT-04.AC2 accepts exact balances even when intermediate sums exceed I6', () => {
    const max = amount(MAX_MINOR_UNITS);
    const min = amount(-MAX_MINOR_UNITS);
    const entry = {
      ...purchase,
      postings: [
        { ...categoryLine, amount: max },
        { ...categoryLine, amount: max },
        { ...bankLine, amount: min },
        { ...bankLine, amount: min },
      ],
    };
    expect(validateEntry(entry, context)).toEqual({ ok: true, value: entry });
    expect(
      validateEntry({ ...entry, postings: [...entry.postings, { ...categoryLine, amount: amount(1) }] }, context),
    ).toEqual(failure('ENTRY_UNBALANCED'));
    expect(balanceAsOf([entry], bank, bdt.code, period.end)).toEqual(failure('AMOUNT_OUT_OF_RANGE'));
  });

  it('F-PLAT-04.AC2 warns on cumulative over-refunds and requires matching original categories', () => {
    const first = checked(
      buildRefund(draft(2), bank, [{ category: clothing, amount: amount(60) }], {
        original: purchase,
        previousRefunds: [],
      }),
    );
    const build = (previousRefunds: readonly Entry[], confirmOverRefund = false) =>
      buildRefund(draft(3), bank, [{ category: clothing, amount: amount(41) }], {
        original: purchase,
        previousRefunds,
        confirmOverRefund,
      });
    expect(build([first])).toEqual(failure('REFUND_EXCEEDS_ORIGINAL'));
    expect(build([first], true).ok).toBe(true);
    expect(build([{ ...first, deletedAt: 1 }]).ok).toBe(true);
    expect(build([{ ...first, id: draft(3).id }]).ok).toBe(true);
    expect(
      buildRefund(draft(3), bank, [{ category: groceries, amount: amount(10) }], {
        original: purchase,
        previousRefunds: [],
      }),
    ).toEqual(failure('REFUND_CATEGORY_MISMATCH'));
    expect(
      buildRefund(draft(3), dollarBank, [{ category: clothing, amount: amount(10) }], {
        original: purchase,
        previousRefunds: [],
      }),
    ).toEqual(failure('REFUND_CATEGORY_MISMATCH'));
    expect(validateEntry(first, context)).toEqual(failure('REFUND_ORIGINAL_REQUIRED'));
  });

  it('F-PLAT-04.AC2 requires confirmation and emits a revision for reconciled changes', () => {
    const previous = { ...purchase, postings: [categoryLine, { ...bankLine, reconciliationId: linkGroupId }] };
    const dated = { ...previous, date: date('2026-01-02') };
    expect(reviseEntry(previous, dated, context, noLinkedRefunds)).toEqual(failure('RECONCILED_POSTING_LOCKED'));
    expect(reviseEntry(previous, { ...previous, deletedAt: 1 }, context, noLinkedRefunds)).toEqual(
      failure('RECONCILED_POSTING_LOCKED'),
    );
    expect(reviseEntry(previous, purchase, context, noLinkedRefunds)).toEqual(failure('RECONCILED_POSTING_LOCKED'));
    expect(checked(reviseEntry(previous, dated, context, { ...noLinkedRefunds, confirmReconciledEdit: true }))).toEqual(
      {
        entry: { ...dated, revision: 2 },
        revision: { entryId: dated.id, revision: 2, change: 'reconciled_edit', snapshot: previous },
      },
    );
    expect(
      checked(reviseEntry(previous, { ...previous, note: 'Updated' }, context, noLinkedRefunds)).revision.change,
    ).toBe('update');
    const deletion = checked(reviseEntry(purchase, { ...purchase, deletedAt: 1 }, context, noLinkedRefunds));
    expect(deletion.revision.change).toBe('delete');
    expect(checked(reviseEntry(deletion.entry, purchase, context, noLinkedRefunds)).revision).toMatchObject({
      change: 'restore',
      revision: 3,
    });
  });

  it('F-PLAT-04.AC2 rechecks linked refunds when the original changes and lets an excess refund be deleted', () => {
    const original = { original: purchase, previousRefunds: [] };
    const refund = checked(buildRefund(draft(2), bank, [{ category: clothing, amount: amount(80) }], original));
    const options = { linkedRefunds: [refund] };
    const recategorized = checked(buildExpense(current, bank, { category: groceries, amount: amount(100) }));
    expect(reviseEntry(purchase, recategorized, context, options)).toEqual(failure('REFUND_CATEGORY_MISMATCH'));
    const reduced = checked(buildExpense(current, bank, { category: clothing, amount: amount(79) }));
    expect(reviseEntry(purchase, reduced, context, options)).toEqual(failure('REFUND_EXCEEDS_ORIGINAL'));
    expect(reviseEntry(purchase, reduced, context, { ...options, confirmOverRefund: true }).ok).toBe(true);
    expect(
      reviseEntry(
        refund,
        { ...refund, deletedAt: 1 },
        { ...context, refund: { ...original, original: reduced } },
        noLinkedRefunds,
      ).ok,
    ).toBe(true);
  });
});

describe('entry builders and reports', () => {
  it('F-PLAT-04.AC1 fails safely on invalid input and keeps signed opening balances', () => {
    expect(buildExpense(current, bank, { category: clothing, amount: amount(-1) })).toEqual(failure('INVALID_AMOUNT'));
    expect(buildIncome(current, bank, { category: clothing, amount: amount(1) })).toEqual(
      failure('INVALID_ENTRY_ACCOUNTS'),
    );
    expect(
      buildSplit(current, bank, amount(100), [
        { category: clothing, amount: amount(50) },
        { category: groceries, amount: amount(49) },
      ]),
    ).toEqual(failure('ENTRY_UNBALANCED'));
    expect(buildTransfer(current, { from: bank, to: bank, sent: amount(1) })).toEqual(
      failure('INVALID_ENTRY_ACCOUNTS'),
    );
    expect(buildTransfer(current, { from: bank, to: businessBank, sent: amount(1) })).toEqual(
      failure('POSTING_FOREIGN_BOOK'),
    );
    expect(buildTransfer(current, { from: bank, to: dollarBank, sent: amount(1) })).toEqual(
      failure('POSTING_CURRENCY_MISMATCH'),
    );
    expect(
      buildTransfer(current, {
        from: bank,
        to: cash,
        sent: amount(MAX_MINOR_UNITS),
        fee: { category: fees, amount: amount(1) },
      }),
    ).toEqual(failure('AMOUNT_OUT_OF_RANGE'));
    const opened = checked(buildOpeningBalance(current, card, opening, amount(-100)));
    expect(opened.postings.map(({ amount: value }) => value)).toEqual([-100, 100]);
  });

  it('F-PLAT-04.AC3 sums per currency and derives reports from account kinds and live entries', () => {
    const salaries = [
      checked(buildIncome(draft(2), dollarBank, { category: salary, amount: amount(100) })),
      checked(buildIncome(draft(3), bank, { category: salary, amount: amount(300) })),
      checked(buildIncome(draft(4), bank, { category: salary, amount: amount(200) })),
    ];
    const prior = checked(
      buildAdjustment(draft(5), {
        account: bank,
        recorded: amount(300),
        actual: amount(500),
        unrecordedIncome,
        unrecordedExpense,
      }),
    );
    const report = checked(
      categoryTotals(
        [
          ...salaries,
          prior,
          { ...purchase, kind: 'transfer' },
          { ...purchase, deletedAt: 1 },
          { ...purchase, date: date('2026-02-01') },
        ],
        accountMap(...accounts.values(), unrecordedIncome),
        period,
      ),
    );
    expect(checked(currencyTotals(report.income))).toEqual([
      { currency: usd.code, amount: 100 },
      { currency: bdt.code, amount: 500 },
    ]);
    expect(report.adjustments.income[0]?.amount).toBe(200);
    expect(report.spending[0]?.amount).toBe(100);
    expect(
      checked(
        balanceAsOf(
          [
            { ...purchase, deletedAt: 1 },
            { ...purchase, date: date('2026-02-01') },
          ],
          bank,
          bdt.code,
          period.end,
        ),
      ),
    ).toBe(0);
  });
});

it('encodes UUIDv7 in time-ordered Crockford base32 and keeps accepting existing UUIDs', () => {
  const noRandom = new Uint8Array(10);
  expect(uuidV7(0, noRandom)).toBe('0000000000E008000000000000');
  expect(uuidV7(1, noRandom) < uuidV7(2, noRandom)).toBe(true);
  expect(uuidV7(0xffff_ffff_ffff, new Uint8Array(10).fill(255))).toBe('7ZZZZZZZZZFZZVZZZZZZZZZZZZ');
  expect(isUuid(uuidV7(2, noRandom))).toBe(true);
  expect(isUuid('00000000-0000-7000-8000-000000000001')).toBe(true);
  expect(isUuid('8000000000E008000000000000')).toBe(false);
  expect(() => uuidV7(-1, noRandom)).toThrow(RangeError);
});
