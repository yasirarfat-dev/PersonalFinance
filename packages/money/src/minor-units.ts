import type { Brand } from './brand';
import type { MoneyResult } from './money-result';

/**
 * A signed amount in the currency's minor unit (financial-rules.md § Money representation).
 * Stored as a JS number guarded by `Number.isSafeInteger` (invariant I6). Arithmetic on it happens only inside this package.
 */
export type MinorUnits = Brand<number, 'MinorUnits'>;

/** I6: |amount| ≤ Number.MAX_SAFE_INTEGER. */
export const MAX_MINOR_UNITS = Number.MAX_SAFE_INTEGER;

export function isMinorUnits(value: number): value is MinorUnits {
  return Number.isSafeInteger(value);
}

/**
 * Validating constructor. Throws on a programmer error (non-integer or unsafe value).
 * User input never reaches this directly: parsers return a Result (F-PLAT-03.AC3).
 */
export function minorUnits(value: number): MinorUnits {
  if (!isMinorUnits(value)) {
    throw new RangeError(`Not a safe-integer minor-unit amount: ${String(value)}`);
  }
  return value;
}

export function checkedMinorUnits(value: bigint): MoneyResult<MinorUnits, 'AMOUNT_OUT_OF_RANGE'> {
  const limit = BigInt(MAX_MINOR_UNITS);
  if (value < -limit || value > limit) return { ok: false, error: 'AMOUNT_OUT_OF_RANGE' };
  return { ok: true, value: minorUnits(Number(value)) };
}

/** Sum amounts already rounded to minor units of the same currency (R2). Check the final sum. */
export function sumMinorUnits(amounts: Iterable<MinorUnits>): MoneyResult<MinorUnits, 'AMOUNT_OUT_OF_RANGE'> {
  return checkedMinorUnits(exactSum(amounts));
}

export function negateMinorUnits(amount: MinorUnits): MinorUnits {
  return minorUnits(Number(-BigInt(amount)));
}

/** Compare aggregates even when either side exceeds the bound for a single posting. */
export function compareMinorUnitSums(left: Iterable<MinorUnits>, right: Iterable<MinorUnits>): -1 | 0 | 1 {
  const leftTotal = exactSum(left);
  const rightTotal = exactSum(right);
  if (leftTotal < rightTotal) return -1;
  if (leftTotal > rightTotal) return 1;
  return 0;
}

function exactSum(amounts: Iterable<MinorUnits>): bigint {
  let total = 0n;
  for (const amount of amounts) total += BigInt(amount);
  return total;
}
