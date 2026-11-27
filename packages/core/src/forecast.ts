import {
  negateMinorUnits,
  sumMinorUnits,
  wholeRunwayDays,
  wholeUnitsPerDay,
  type MinorUnitDigits,
  type MinorUnits,
} from '@pf/money';

import { ok } from '@pf/ledger';

interface SafeToSpendInputs {
  readonly spendable: readonly MinorUnits[];
  readonly scheduledOutflows: readonly MinorUnits[];
  readonly protectedEarmarks: readonly MinorUnits[];
  readonly safetyBuffer: MinorUnits;
  readonly days: number;
  readonly currencyDigits: MinorUnitDigits;
}

/** Forecast arithmetic on inputs already resolved to the book currency for one horizon. */
export function calculateSafeToSpend(inputs: SafeToSpendInputs) {
  const reserved = [...inputs.scheduledOutflows, ...inputs.protectedEarmarks, inputs.safetyBuffer];
  const safe = sumMinorUnits([...inputs.spendable, ...reserved.map(negateMinorUnits)]);
  if (!safe.ok) return safe;
  return ok({ safe: safe.value, wholeUnitsPerDay: wholeUnitsPerDay(safe.value, inputs.days, inputs.currencyDigits) });
}

interface RunwayWindow {
  readonly days: number;
  /** Spending for the window with adjustments and one-offs already excluded. */
  readonly outflow: MinorUnits;
}

export function estimateRunway(spendable: MinorUnits, window: RunwayWindow) {
  const days = wholeRunwayDays(spendable, window.outflow, window.days);
  return days === null ? null : { days, weeks: Math.floor(days / 7) };
}
