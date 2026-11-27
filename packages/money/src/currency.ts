import type { Brand } from './brand';
import { ISO_4217_MINOR_UNITS } from './iso-4217';

/** ISO 4217 alphabetic code (e.g. `BDT`) or a user commodity code. Validated against the registry (F-PLAT-03.AC1). */
export type CurrencyCode = Brand<string, 'CurrencyCode'>;

/** Decimal places of the minor unit: ISO 4217 values (0, 2, 3, 4) or 0–8 for custom commodities (A-10). */
export type MinorUnitDigits = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface CurrencyInfo {
  readonly code: CurrencyCode;
  readonly digits: MinorUnitDigits;
  /** `iso4217` entries ship in the pinned registry; `commodity` entries are user-defined. */
  readonly kind: 'iso4217' | 'commodity';
}

const CURRENCY_CODE_PATTERN = /^[A-Z][A-Z0-9]*(?:-[A-Za-z0-9]+)*$/;

export function isCurrencyCodeShape(value: string): boolean {
  return value.length >= 3 && value.length <= 10 && CURRENCY_CODE_PATTERN.test(value);
}

function isIsoCode(code: string): code is keyof typeof ISO_4217_MINOR_UNITS {
  return Object.hasOwn(ISO_4217_MINOR_UNITS, code);
}

/** Only an ISO code with a defined minor unit can be used directly in a money amount. */
export function isoCurrency(code: string): CurrencyInfo | undefined {
  if (!isIsoCode(code)) return undefined;
  const digits = ISO_4217_MINOR_UNITS[code];
  if (digits === null) return undefined;
  return Object.freeze({ code: code as CurrencyCode, digits, kind: 'iso4217' });
}

export function commodityCurrency(code: string, digits: number): CurrencyInfo | undefined {
  if (!isCurrencyCodeShape(code) || isIsoCode(code) || !isMinorUnitDigits(digits)) {
    return undefined;
  }
  return Object.freeze({ code: code as CurrencyCode, digits, kind: 'commodity' });
}

function isMinorUnitDigits(digits: number): digits is MinorUnitDigits {
  return Number.isInteger(digits) && digits >= 0 && digits <= 8;
}
