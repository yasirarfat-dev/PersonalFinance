import { describe, expect, it } from 'vitest';
import fc from 'fast-check';

import { MAX_MINOR_UNITS, isMinorUnits, minorUnits } from './index';

describe('minor units (I6)', () => {
  it('accepts every safe integer', () => {
    fc.assert(
      fc.property(fc.integer({ min: -MAX_MINOR_UNITS, max: MAX_MINOR_UNITS }), (n) => {
        expect(minorUnits(n)).toBe(n);
      }),
    );
  });

  it('rejects fractions and values beyond the safe range', () => {
    expect(isMinorUnits(1.5)).toBe(false);
    expect(isMinorUnits(MAX_MINOR_UNITS + 1)).toBe(false);
    expect(() => minorUnits(Number.NaN)).toThrow(RangeError);
  });
});
