import type { CurrencyInfo } from './currency';
import { checkedMinorUnits, type MinorUnits } from './minor-units';
import type { MoneyResult } from './money-result';

export interface Money {
  readonly amount: MinorUnits;
  readonly currency: CurrencyInfo;
}

export type ParseAmountError = 'INVALID_AMOUNT' | 'EXCESS_PRECISION' | 'AMOUNT_OUT_OF_RANGE';

export interface NumberInputSymbols {
  readonly digits: readonly string[];
  readonly decimalSeparator: string;
  readonly minusSign: string;
}

/** Parse ungrouped decimal input. Omit symbols for canonical ASCII import values. */
export function parseMoney(
  input: string,
  currency: CurrencyInfo,
  symbols?: NumberInputSymbols,
): MoneyResult<Money, ParseAmountError> {
  let decimal = input;
  if (symbols) {
    if (symbols.decimalSeparator !== '.' && input.includes('.')) return { ok: false, error: 'INVALID_AMOUNT' };
    decimal = decimal.replaceAll(symbols.decimalSeparator, '.').replaceAll(symbols.minusSign, '-');
    for (const [digit, glyph] of symbols.digits.entries()) {
      decimal = decimal.replaceAll(glyph, String(digit));
    }
  }

  const match = /^([+-]?)([0-9]*)(?:\.([0-9]+))?$/.exec(decimal);
  if (!match) return { ok: false, error: 'INVALID_AMOUNT' };
  const [, sign, whole = '', fraction = ''] = match;
  if (!whole && !fraction) return { ok: false, error: 'INVALID_AMOUNT' };
  if (fraction.length > currency.digits) return { ok: false, error: 'EXCESS_PRECISION' };

  const digits = (whole + fraction.padEnd(currency.digits, '0')).replace(/^0+/, '');
  // Avoid building a BigInt from an arbitrarily long pasted amount we already know will overflow.
  if (digits.length > 16) return { ok: false, error: 'AMOUNT_OUT_OF_RANGE' };
  const magnitude = BigInt(digits);
  const result = checkedMinorUnits(sign === '-' ? -magnitude : magnitude);
  return result.ok ? { ok: true, value: { amount: result.value, currency } } : result;
}
