import { describe, expect, it } from 'vitest';

import { commodityCurrency, isoCurrency, parseMoney } from './index';

describe('amount parsing', () => {
  const usd = isoCurrency('USD')!;
  const jpy = isoCurrency('JPY')!;
  const eth = commodityCurrency('ETH', 8)!;

  it('F-PLAT-03.AC3 parses signed minor units at the currency precision', () => {
    expect(parseMoney('0012.3', usd)).toEqual({ ok: true, value: { amount: 1230, currency: usd } });
    expect(parseMoney('-.25', usd)).toEqual({ ok: true, value: { amount: -25, currency: usd } });
    expect(parseMoney('-0.00', usd)).toEqual({ ok: true, value: { amount: 0, currency: usd } });
    expect(parseMoney('+1280', jpy)).toEqual({ ok: true, value: { amount: 1280, currency: jpy } });
    expect(parseMoney('1.00000001', eth)).toEqual({ ok: true, value: { amount: 100000001, currency: eth } });
  });

  it('F-PLAT-03.AC3 rejects excess precision, including trailing zeroes', () => {
    expect(parseMoney('1.001', usd)).toEqual({ ok: false, error: 'EXCESS_PRECISION' });
    expect(parseMoney('1.0', jpy)).toEqual({ ok: false, error: 'EXCESS_PRECISION' });
    expect(parseMoney('1.000000000', eth)).toEqual({ ok: false, error: 'EXCESS_PRECISION' });
  });

  it.each(['', '+', '-', '.', '1.', ' 1', '1\n', '1,000.00', '1e2', '0x10', '1.2.3', 'NaN'])(
    'rejects malformed decimal input %j',
    (input) => {
      expect(parseMoney(input, usd)).toEqual({ ok: false, error: 'INVALID_AMOUNT' });
    },
  );

  it('F-PLAT-03.AC3 enforces the signed safe-integer limits after scaling', () => {
    expect(parseMoney('90071992547409.91', usd)).toMatchObject({ ok: true, value: { amount: 9007199254740991 } });
    expect(parseMoney('-90071992547409.91', usd)).toMatchObject({ ok: true, value: { amount: -9007199254740991 } });
    for (const input of ['90071992547409.92', '-90071992547409.92', '1000000000000000000000000000000000']) {
      expect(parseMoney(input, usd)).toEqual({ ok: false, error: 'AMOUNT_OUT_OF_RANGE' });
    }
  });
});
