import type { Money, NumberInputSymbols } from './money';

export interface NumberLocale {
  readonly locale: string;
  readonly numberingSystem?: string | undefined;
}

export interface MoneyFormatOptions extends NumberLocale {
  readonly currencyDisplay?: 'symbol' | 'code';
}

export function numberInputSymbols({ locale, numberingSystem }: NumberLocale): NumberInputSymbols {
  const formatter = new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false, minimumFractionDigits: 1 });
  const sample = formatter.formatToParts(-9876543210);

  return {
    digits: Array.from(partValue(sample, 'integer')).reverse(),
    decimalSeparator: partValue(sample, 'decimal'),
    minusSign: partValue(sample, 'minusSign'),
  };
}

function partValue(parts: Intl.NumberFormatPart[], type: Intl.NumberFormatPartTypes): string {
  const part = parts.find((item) => item.type === type);
  if (!part) throw new Error(`Missing Intl.NumberFormat part: ${type}`);
  return part.value;
}

/** Let Intl place signs, grouping and currency. Substitute the exact fraction from integer minor units. */
export function formatMoney(
  { amount, currency }: Money,
  { locale, numberingSystem, currencyDisplay = 'symbol' }: MoneyFormatOptions,
): string {
  const value = BigInt(amount);
  const negative = value < 0n;
  const magnitude = negative ? -value : value;
  const scale = 10n ** BigInt(currency.digits);
  const whole = Number(magnitude / scale);
  const fraction = String(magnitude % scale).padStart(currency.digits, '0');
  const isCommodity = currency.kind === 'commodity';
  const formatter = new Intl.NumberFormat(locale, {
    numberingSystem,
    style: 'currency',
    currency: isCommodity ? 'XXX' : currency.code,
    currencyDisplay: isCommodity ? 'code' : currencyDisplay,
    minimumFractionDigits: currency.digits,
    maximumFractionDigits: currency.digits,
  });

  const parts = formatter.formatToParts(negative ? -whole : whole);
  const digits = currency.digits === 0 ? [] : numberInputSymbols({ locale, numberingSystem }).digits;
  return parts
    .map((part) => {
      if (part.type === 'fraction') return fraction.replace(/[0-9]/g, (digit) => digits[Number(digit)] ?? digit);
      if (part.type === 'currency' && isCommodity) return currency.code;
      return part.value;
    })
    .join('');
}
