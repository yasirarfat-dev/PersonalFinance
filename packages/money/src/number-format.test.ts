import { describe, expect, it } from 'vitest';

import {
  commodityCurrency,
  formatMoney,
  isoCurrency,
  MAX_MINOR_UNITS,
  minorUnits,
  numberInputSymbols,
  parseMoney,
} from './index';

const launchCases = [
  {
    locale: 'en',
    numberingSystem: 'latn',
    code: 'USD',
    digits: '0123456789',
    decimal: '.',
    input: '-1234567.89',
    formatted: '-$1,234,567.89',
    jpy: 'JPY\u00a01,234,567',
    kwd: 'KWD\u00a01,234,567.891',
  },
  {
    locale: 'bn-BD',
    numberingSystem: 'beng',
    code: 'BDT',
    digits: '০১২৩৪৫৬৭৮৯',
    decimal: '.',
    input: '-১২৩৪৫৬৭.৮৯',
    formatted: '-১২,৩৪,৫৬৭.৮৯৳',
    jpy: '১২,৩৪,৫৬৭\u00a0JPY',
    kwd: '১২,৩৪,৫৬৭.৮৯১\u00a0KWD',
  },
  {
    locale: 'hi-IN',
    numberingSystem: 'deva',
    code: 'INR',
    digits: '०१२३४५६७८९',
    decimal: '.',
    input: '-१२३४५६७.८९',
    formatted: '-₹१२,३४,५६७.८९',
    jpy: 'JPY\u00a0१२,३४,५६७',
    kwd: 'KWD\u00a0१२,३४,५६७.८९१',
  },
  {
    locale: 'es',
    numberingSystem: 'latn',
    code: 'EUR',
    digits: '0123456789',
    decimal: ',',
    input: '-1234567,89',
    formatted: '-1.234.567,89\u00a0€',
    jpy: '1.234.567\u00a0JPY',
    kwd: '1.234.567,891\u00a0KWD',
  },
  {
    locale: 'fr',
    numberingSystem: 'latn',
    code: 'EUR',
    digits: '0123456789',
    decimal: ',',
    input: '-1234567,89',
    formatted: '-1\u202f234\u202f567,89\u00a0€',
    jpy: '1\u202f234\u202f567\u00a0JPY',
    kwd: '1\u202f234\u202f567,891\u00a0KWD',
  },
  {
    locale: 'de',
    numberingSystem: 'latn',
    code: 'EUR',
    digits: '0123456789',
    decimal: ',',
    input: '-1234567,89',
    formatted: '-1.234.567,89\u00a0€',
    jpy: '1.234.567\u00a0JPY',
    kwd: '1.234.567,891\u00a0KWD',
  },
  {
    locale: 'pt',
    numberingSystem: 'latn',
    code: 'BRL',
    digits: '0123456789',
    decimal: ',',
    input: '-1234567,89',
    formatted: '-R$\u00a01.234.567,89',
    jpy: 'JPY\u00a01.234.567',
    kwd: 'KWD\u00a01.234.567,891',
  },
] as const;

describe('locale primitives', () => {
  it.each(launchCases)('F-PLAT-03.AC5 groups and localizes 0-, 2- and 3-decimal amounts for $locale', (row) => {
    const { locale, numberingSystem } = row;
    const options = { locale, numberingSystem } as const;
    const symbols = numberInputSymbols(options);
    const currency = isoCurrency(row.code)!;
    expect(symbols.digits.join('')).toBe(row.digits);
    expect(symbols.decimalSeparator).toBe(row.decimal);
    expect(parseMoney(row.input, currency, symbols)).toEqual({
      ok: true,
      value: { amount: -123456789, currency },
    });
    expect(formatMoney({ amount: minorUnits(-123456789), currency }, options)).toBe(row.formatted);

    const codeOptions = { ...options, currencyDisplay: 'code' } as const;
    expect(formatMoney({ amount: minorUnits(1234567), currency: isoCurrency('JPY')! }, codeOptions)).toBe(row.jpy);
    expect(formatMoney({ amount: minorUnits(1234567891), currency: isoCurrency('KWD')! }, codeOptions)).toBe(row.kwd);
  });

  it('supports Latin digits with lakh grouping and rejects ambiguous grouped input', () => {
    const options = { locale: 'bn-BD', numberingSystem: 'latn' };
    const currency = isoCurrency('BDT')!;
    expect(formatMoney({ amount: minorUnits(123456789), currency }, options)).toBe('12,34,567.89৳');
    const symbols = numberInputSymbols({ locale: 'es' });
    expect(parseMoney('1234,56', currency, symbols)).toMatchObject({ ok: true, value: { amount: 123456 } });
    expect(parseMoney('1.234,56', currency, symbols)).toEqual({ ok: false, error: 'INVALID_AMOUNT' });
    expect(parseMoney('1.234', currency, symbols)).toEqual({ ok: false, error: 'INVALID_AMOUNT' });
  });

  it('formats exact minor units, sub-unit negatives and custom commodities', () => {
    const usd = isoCurrency('USD')!;
    const jpy = isoCurrency('JPY')!;
    const eth = commodityCurrency('ETH', 8)!;
    expect(formatMoney({ amount: minorUnits(MAX_MINOR_UNITS), currency: usd }, { locale: 'en' })).toBe(
      '$90,071,992,547,409.91',
    );
    expect(
      formatMoney({ amount: minorUnits(MAX_MINOR_UNITS), currency: jpy }, { locale: 'en', currencyDisplay: 'code' }),
    ).toBe('JPY\u00a09,007,199,254,740,991');
    expect(formatMoney({ amount: minorUnits(-1), currency: usd }, { locale: 'en' })).toBe('-$0.01');
    expect(formatMoney({ amount: minorUnits(123456789), currency: eth }, { locale: 'de' })).toBe('1,23456789\u00a0ETH');
    expect(formatMoney({ amount: minorUnits(1), currency: eth }, { locale: 'en' })).toBe('ETH\u00a00.00000001');
  });
});
