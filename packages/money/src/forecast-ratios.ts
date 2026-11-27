import type { MinorUnitDigits } from './currency';
import type { MinorUnits } from './minor-units';

/** Forecast display floors a non-negative amount to whole currency units per day. */
export function wholeUnitsPerDay(amount: MinorUnits, days: number, digits: MinorUnitDigits): number {
  if (!Number.isSafeInteger(days) || days < 1) throw new RangeError('A forecast needs a positive day count');
  if (amount <= 0) return 0;
  return Number(BigInt(amount) / (BigInt(days) * 10n ** BigInt(digits)));
}

/** Divide by the positive observed daily average exactly and floor to whole days. */
export function wholeRunwayDays(spendable: MinorUnits, outflow: MinorUnits, observedDays: number): number | null {
  if (!Number.isSafeInteger(observedDays) || observedDays < 1) {
    throw new RangeError('Runway needs a positive day count');
  }
  if (outflow <= 0) return null;
  if (spendable <= 0) return 0;
  const days = Number((BigInt(spendable) * BigInt(observedDays)) / BigInt(outflow));
  if (!Number.isSafeInteger(days)) throw new RangeError('Runway exceeds the supported day count');
  return days;
}
