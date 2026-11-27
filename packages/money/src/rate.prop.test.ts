import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { commodityCurrency, convertMoney, invertRate, minorUnits, parseRate, sumMinorUnits } from './index';
import { checked } from './test-helpers';

describe('exchange properties', () => {
  const places = fc.integer({ min: 0, max: 8 });
  const sourceAmount = fc.integer({ min: -100_000, max: 100_000 });

  it('F-PLAT-03.AC4 round-trips within one minor unit when target precision retains it', () => {
    // The conversion must yield at least half a target minor unit per source minor unit for this bound.
    fc.assert(
      fc.property(sourceAmount, places, places, fc.integer({ min: 50, max: 5_000 }), (amount, a, b, hundredths) => {
        const base = commodityCurrency('BASE', a)!;
        const target = commodityCurrency('QUOTE', b)!;
        const rateScale = b + 2;
        const rateNumerator = String(BigInt(hundredths) * 10n ** BigInt(a)).padStart(rateScale + 1, '0');
        const decimal = `${rateNumerator.slice(0, -rateScale)}.${rateNumerator.slice(-rateScale)}`;
        // Remove insignificant zeros so only the significant rate digits are counted by the parser.
        const rate = checked(parseRate(decimal.replace(/0+$/, '').replace(/\.$/, '')));
        const converted = checked(convertMoney({ amount: minorUnits(amount), currency: base }, target, rate));
        const returned = checked(convertMoney(converted, base, invertRate(rate)));
        expect(Math.abs(returned.amount - amount)).toBeLessThanOrEqual(1);
      }),
      { numRuns: 10_000, seed: 4217 },
    );
  });

  it('F-PLAT-03.AC4 sums rounded parts deterministically across posting orders', () => {
    const base = commodityCurrency('BASE', 2)!;
    const target = commodityCurrency('QUOTE', 0)!;
    const rate = checked(parseRate('1.25'));
    fc.assert(
      fc.property(fc.array(sourceAmount, { maxLength: 50 }), (parts) => {
        const convert = (amount: number) =>
          checked(convertMoney({ amount: minorUnits(amount), currency: base }, target, rate)).amount;
        const rounded = parts.map(convert);
        const expected = rounded.reduce((total, amount) => total + BigInt(amount), 0n);
        expect(BigInt(checked(sumMinorUnits(rounded)))).toBe(expected);
        expect(BigInt(checked(sumMinorUnits(parts.toReversed().map(convert))))).toBe(expected);
      }),
      { numRuns: 2_000, seed: 4218 },
    );
  });
});
