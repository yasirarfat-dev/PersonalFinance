/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

import { isoCurrency, minorUnits } from '@pf/money';

import { calculateSafeToSpend, estimateRunway } from './forecast';

const dayMs = 86_400_000;
const asUtc = (date: string) => Date.parse(date + 'T00:00:00Z');
function fixture(name: string): unknown {
  return JSON.parse(readFileSync(new URL(`../../testkit/golden/${name}.json`, import.meta.url), 'utf8'));
}

it('F-PLAT-06.AC2 Example 10 derives a 13-day budget before payday and floors the per-day display', () => {
  const ex10 = fixture('ex10') as {
    currency: string;
    today: string;
    nextIncome: string;
    horizonDays: number;
    spendable: number[];
    scheduledOutflows: number[];
    protectedEarmarks: number[];
    safetyBuffer: number;
    safe: number;
    wholeUnitsPerDay: number;
  };
  const days = (asUtc(ex10.nextIncome) - asUtc(ex10.today)) / dayMs;
  expect(days).toBe(ex10.horizonDays);
  const inputs = {
    days,
    currencyDigits: isoCurrency(ex10.currency)!.digits,
    spendable: ex10.spendable.map(minorUnits),
    scheduledOutflows: ex10.scheduledOutflows.map(minorUnits),
    protectedEarmarks: ex10.protectedEarmarks.map(minorUnits),
    safetyBuffer: minorUnits(ex10.safetyBuffer),
  };
  expect(calculateSafeToSpend(inputs)).toEqual({
    ok: true,
    value: { safe: ex10.safe, wholeUnitsPerDay: ex10.wholeUnitsPerDay },
  });
  expect(calculateSafeToSpend({ ...inputs, spendable: [] })).toEqual({
    ok: true,
    value: { safe: -2920000, wholeUnitsPerDay: 0 },
  });
});

it('F-PLAT-06.AC2 Example 11 reproduces both runway endpoints from the two spending windows', () => {
  const ex11 = fixture('ex11') as {
    today: string;
    spendable: number;
    windows: { days: number; outflow: number; runwayDays: number; runwayWeeks: number; throughDate: string }[];
  };
  for (const { days, outflow, runwayDays, runwayWeeks, throughDate } of ex11.windows) {
    const estimate = estimateRunway(minorUnits(ex11.spendable), { days, outflow: minorUnits(outflow) });
    expect(estimate).toEqual({ days: runwayDays, weeks: runwayWeeks });
    expect(new Date(asUtc(ex11.today) + estimate!.days * dayMs).toISOString().slice(0, 10)).toBe(throughDate);
  }
  for (const outflow of [0, -100]) {
    expect(estimateRunway(minorUnits(ex11.spendable), { days: 30, outflow: minorUnits(outflow) })).toBeNull();
  }
});
