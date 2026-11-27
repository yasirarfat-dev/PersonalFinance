import { minorUnits } from '@pf/money';
import fc from 'fast-check';
import { it } from 'vitest';

import {
  accountMap,
  bank,
  bdtTrading,
  business,
  businessBank,
  card,
  cash,
  checked,
  clothing,
  contributions,
  dollarBank,
  draft,
  draws,
  fees,
  groceries,
  linkGroupId,
  opening,
  ownerPay,
  salary,
  stake,
  unrecordedExpense,
  unrecordedIncome,
  usdTrading,
} from './entry-test-helpers';
import {
  balanceAsOf,
  buildAdjustment,
  buildBookLink,
  buildExpense,
  buildIncome,
  buildOpeningBalance,
  buildRefund,
  buildSplit,
  buildTransfer,
  reviseEntry,
  validateEntry,
  type Entry,
  type RefundContext,
} from './index';

const accounts = accountMap(
  bank,
  bdtTrading,
  businessBank,
  card,
  cash,
  clothing,
  contributions,
  dollarBank,
  draws,
  fees,
  groceries,
  opening,
  ownerPay,
  salary,
  stake,
  unrecordedExpense,
  unrecordedIncome,
  usdTrading,
);
const first = draft(1);
const second = draft(2);
const otherBook = draft(3, undefined, business);

it('F-PLAT-04.AC2 checks 10,000 generated cases per seed across 100 reproducible seeds', () => {
  const positive = fc.integer({ min: 1, max: 2_000_000_000 });
  const sample = fc.property(fc.integer({ min: 0, max: 11 }), positive, positive, (shape, a, b) => {
    const principal = minorUnits(a);
    const extra = minorUnits(b);
    let entries: readonly Entry[];
    let refund: RefundContext | undefined;

    switch (shape) {
      case 0:
        entries = [checked(buildExpense(first, card, { category: clothing, amount: principal }))];
        break;
      case 1:
        entries = [checked(buildIncome(first, bank, { category: salary, amount: principal }))];
        break;
      case 2:
        entries = [checked(buildTransfer(first, { from: bank, to: card, sent: principal }))];
        break;
      case 3:
        entries = [
          checked(
            buildTransfer(first, { from: bank, to: cash, sent: principal, fee: { category: fees, amount: extra } }),
          ),
        ];
        break;
      case 4:
        entries = [
          checked(
            buildTransfer(first, {
              from: dollarBank,
              to: bank,
              sent: principal,
              fee: { category: fees, amount: extra },
              exchange: { received: extra, fromTrading: usdTrading, toTrading: bdtTrading },
            }),
          ),
        ];
        break;
      case 5:
        entries = [
          checked(
            buildSplit(first, cash, minorUnits(a + b), [
              { category: clothing, amount: principal },
              { category: groceries, amount: extra },
            ]),
          ),
        ];
        break;
      case 6: {
        const original = checked(buildExpense(first, bank, { category: clothing, amount: principal }));
        refund = { original, previousRefunds: [] };
        entries = [
          checked(buildRefund(second, bank, [{ category: clothing, amount: minorUnits(Math.min(a, b)) }], refund)),
        ];
        break;
      }
      case 7:
        entries = [
          checked(
            buildAdjustment(first, {
              account: bank,
              recorded: principal,
              actual: minorUnits(a === b ? 0 : b),
              unrecordedExpense,
              unrecordedIncome,
            }),
          ),
        ];
        break;
      case 8:
        entries = [checked(buildOpeningBalance(first, card, opening, minorUnits(-a)))];
        break;
      default: {
        const mode = shape === 9 ? 'contribution' : shape === 10 ? 'owner_pay' : 'return_of_money';
        entries = checked(
          buildBookLink({
            mode,
            linkGroupId,
            amount: principal,
            personal: { draft: first, account: bank, offset: mode === 'owner_pay' ? ownerPay : stake },
            business: {
              draft: otherBook,
              account: businessBank,
              offset: mode === 'contribution' ? contributions : draws,
            },
          }),
        );
      }
    }

    for (const entry of entries) {
      const context = { accounts, ...(refund && { refund }) };
      checked(validateEntry(entry, context));

      // Independently check each generated entry rather than trusting the same arithmetic used by its builder.
      const totals = new Map<string, bigint>();
      for (const posting of entry.postings) {
        if (!Number.isSafeInteger(posting.amount) || posting.amount === 0) return false;
        totals.set(posting.currency, (totals.get(posting.currency) ?? 0n) + BigInt(posting.amount));
      }
      if (entry.postings.length < 2 || [...totals.values()].some((total) => total !== 0n)) return false;

      const [firstPosting, ...otherPostings] = entry.postings;
      if (!firstPosting) return false;
      const account = accounts.get(firstPosting.accountId);
      if (!account) return false;
      const reconciled = { ...entry, postings: [{ ...firstPosting, reconciliationId: linkGroupId }, ...otherPostings] };
      const deleted = { ...reconciled, deletedAt: 1 };
      const denied = reviseEntry(reconciled, deleted, context, { linkedRefunds: [] });
      if (denied.ok || denied.error.code !== 'RECONCILED_POSTING_LOCKED') return false;
      const accepted = checked(
        reviseEntry(reconciled, deleted, context, { linkedRefunds: [], confirmReconciledEdit: true }),
      );
      if (accepted.revision.change !== 'reconciled_edit' || accepted.revision.snapshot !== reconciled) return false;
      const visibleBalance = checked(balanceAsOf([entry, accepted.entry], account, firstPosting.currency, entry.date));
      if (visibleBalance !== firstPosting.amount) return false;
    }
    return true;
  });

  for (let seed = 1; seed <= 100; seed += 1) {
    fc.assert(sample, { numRuns: 10_000, seed });
  }
}, 60_000);
