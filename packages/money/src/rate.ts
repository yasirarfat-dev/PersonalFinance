import type { Brand } from './brand';
import type { CurrencyInfo } from './currency';
import { checkedMinorUnits } from './minor-units';
import type { Money } from './money';
import type { MoneyResult } from './money-result';

/** A positive, exact quote per base unit. Persist the decimal input for a recorded rate. */
export type Rate = Brand<{ readonly numerator: bigint; readonly denominator: bigint }, 'Rate'>;

const MAX_RATE_SIGNIFICANT_DIGITS = 12;

export function parseRate(input: string): MoneyResult<Rate, 'INVALID_RATE'> {
  const match = /^([0-9]+)(?:\.([0-9]+))?$/.exec(input);
  if (!match) return { ok: false, error: 'INVALID_RATE' };
  const [, whole = '', fraction = ''] = match;
  const digits = (whole + fraction).replace(/^0+/, '');
  if (digits.length === 0 || digits.length > MAX_RATE_SIGNIFICANT_DIGITS) {
    return { ok: false, error: 'INVALID_RATE' };
  }

  return { ok: true, value: rationalRate(BigInt(digits), 10n ** BigInt(fraction.length)) };
}

function rationalRate(numerator: bigint, denominator: bigint): Rate {
  return Object.freeze({ numerator, denominator }) as Rate;
}

export function invertRate(rate: Rate): Rate {
  return rationalRate(rate.denominator, rate.numerator);
}

/** Convert one posting at the provided direct rate. Only the resulting minor units are rounded (R1). */
export function convertMoney(
  money: Money,
  target: CurrencyInfo,
  rate: Rate,
): MoneyResult<Money, 'AMOUNT_OUT_OF_RANGE'> {
  const numerator = BigInt(money.amount) * rate.numerator * 10n ** BigInt(target.digits);
  const denominator = rate.denominator * 10n ** BigInt(money.currency.digits);
  const result = checkedMinorUnits(roundHalfEven(numerator, denominator));
  return result.ok ? { ok: true, value: { amount: result.value, currency: target } } : result;
}

function roundHalfEven(numerator: bigint, denominator: bigint): bigint {
  const magnitude = numerator < 0n ? -numerator : numerator;
  const quotient = magnitude / denominator;
  const twiceRemainder = (magnitude % denominator) * 2n;
  const roundUp = twiceRemainder > denominator || (twiceRemainder === denominator && quotient % 2n === 1n);
  const rounded = roundUp ? quotient + 1n : quotient;
  return numerator < 0n ? -rounded : rounded;
}
