/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import {
  convertMoney,
  invertRate,
  isoCurrency,
  MAX_MINOR_UNITS,
  minorUnits,
  parseMoney,
  parseRate,
  sumMinorUnits,
} from './index';
import { checked } from './test-helpers';

interface Example7 {
  amounts: { input: string; source: string; stored: number }[];
  conversions: { amountIndex: number; target: string; rate: string; stored: number }[];
}

interface Example8 {
  source: string;
  target: string;
  rate: string;
  parts: string[];
  convertedParts: number[];
  total: number;
  reconvertedTotal: number;
}

const fixture = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../testkit/golden/${name}.json`, import.meta.url), 'utf8'));

describe('exchange rates and half-even conversion', () => {
  it('F-PLAT-03.AC2 F-PLAT-06.AC2 reproduces every row of financial-rules Example 7', () => {
    const { amounts, conversions } = fixture('ex7') as Example7;
    const money = amounts.map(({ input, source, stored }) => {
      const parsed = checked(parseMoney(input, isoCurrency(source)!));
      expect(parsed.amount).toBe(stored);
      return parsed;
    });
    for (const { amountIndex, target, rate, stored } of conversions) {
      const source = money[amountIndex]!;
      const quote = isoCurrency(target)!;
      const exactRate = checked(parseRate(rate));
      expect(checked(convertMoney(source, quote, exactRate)).amount).toBe(stored);
      expect(
        checked(convertMoney({ ...source, amount: minorUnits(-Number(source.amount)) }, quote, exactRate)).amount,
      ).toBe(-stored);
    }
  });

  it('F-PLAT-03.AC2 F-PLAT-06.AC2 reproduces Example 8 by summing already-rounded parts', () => {
    const { source, target, rate, parts, convertedParts, total, reconvertedTotal } = fixture('ex8') as Example8;
    const base = isoCurrency(source)!;
    const quote = isoCurrency(target)!;
    const exactRate = checked(parseRate(rate));
    const amounts = parts.map((part) => checked(parseMoney(part, base)).amount);
    const converted = amounts.map(
      (amount) => checked(convertMoney({ amount, currency: base }, quote, exactRate)).amount,
    );
    expect(converted).toEqual(convertedParts);
    expect(checked(sumMinorUnits(converted))).toBe(total);
    const baseTotal = checked(sumMinorUnits(amounts));
    expect(checked(convertMoney({ amount: baseTotal, currency: base }, quote, exactRate)).amount).toBe(
      reconvertedTotal,
    );
  });

  it('preserves exact precision for very small rates and their reciprocals', () => {
    const exact = checked(parseRate('0.0000000000123456789012'));
    expect(exact).toEqual({ numerator: 123456789012n, denominator: 10000000000000000000000n });
    expect(invertRate(invertRate(exact))).toEqual(exact);
  });

  it.each(['0', '0.000', '-1.2', '+1.2', '1e-3', '1,2', '1.', '1\n', ' 1', '1.234567890123'])(
    'rejects invalid rates %j',
    (input) => {
      expect(parseRate(input)).toEqual({ ok: false, error: 'INVALID_RATE' });
    },
  );

  it('keeps conversion and sum in range even when intermediate arithmetic exceeds I6', () => {
    const usd = isoCurrency('USD')!;
    const amount = minorUnits(MAX_MINOR_UNITS);
    const money = { amount, currency: usd };
    expect(checked(convertMoney(money, usd, checked(parseRate('1.00000000000'))))).toEqual(money);
    const overflow = { ok: false, error: 'AMOUNT_OUT_OF_RANGE' };
    expect(convertMoney(money, usd, checked(parseRate('1.00000000001')))).toEqual(overflow);
    expect(sumMinorUnits([amount, amount])).toEqual(overflow);
    expect(checked(sumMinorUnits([amount, amount, minorUnits(-MAX_MINOR_UNITS)]))).toBe(amount);
  });
});
