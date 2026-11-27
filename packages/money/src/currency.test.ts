import { describe, expect, it } from 'vitest';

import { commodityCurrency, ISO_4217_MINOR_UNITS, ISO_4217_PUBLICATION, isoCurrency } from './index';

describe('currency registry', () => {
  it('F-PLAT-03.AC1 exposes every code in the pinned ISO list, including undefined minor units', () => {
    expect(ISO_4217_PUBLICATION).toBe('2026-09-17');
    expect(Object.keys(ISO_4217_MINOR_UNITS)).toHaveLength(178);
    expect(Object.values(ISO_4217_MINOR_UNITS).filter((digits) => digits === null)).toHaveLength(13);
    expect(ISO_4217_MINOR_UNITS).toMatchObject({ BDT: 2, JPY: 0, KWD: 3, CLF: 4, XAU: null, XXX: null });
    for (const [code, digits] of Object.entries(ISO_4217_MINOR_UNITS)) {
      const currency = digits === null ? undefined : { code, digits, kind: 'iso4217' };
      expect(isoCurrency(code)).toEqual(currency);
    }
    expect(isoCurrency('BGN')).toBeUndefined();
    expect(isoCurrency('constructor')).toBeUndefined();
  });

  it('F-PLAT-03.AC1 validates custom codes and precision from 0 through 8', () => {
    for (let digits = 0; digits <= 8; digits += 1) {
      expect(commodityCurrency('GOLDG', digits)).toEqual({ code: 'GOLDG', digits, kind: 'commodity' });
    }
    for (const digits of [-1, 1.5, 9, Infinity, NaN]) {
      expect(commodityCurrency('FUND123', digits)).toBeUndefined();
    }
    expect(commodityCurrency('XAU-g', 8)).toMatchObject({ code: 'XAU-g', digits: 8, kind: 'commodity' });
    for (const code of ['USD', 'XAU', 'ETH\n', 'eth', 'ETH--USD', 'ETH-', 'AB', 'FUND1234567']) {
      expect(commodityCurrency(code, 8)).toBeUndefined();
    }
  });
});
